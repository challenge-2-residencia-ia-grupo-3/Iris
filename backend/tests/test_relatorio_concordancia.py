"""Relatório de concordância juiz × pessoas (#108): não inventa número e diz quanto falta."""

from datetime import datetime
from unittest import mock

from iris.eval import relatorio_concordancia as rc

AGORA = datetime(2026, 12, 2, 9, 0)
EXEMPLOS = {"total": 168, "avaliados": 3, "pessoas": 2, "aprovacoes_para_ouro": 2, "ouro": 1, "reprovados": 0,
            "ids_ouro": [], "por_caracteristica": {}}


def _gerar(frases, adaptacoes):
    with (
        mock.patch.object(rc.ah, "resumo", return_value=frases),
        mock.patch.object(rc.ah, "resumo_adaptacoes", return_value=adaptacoes),
        mock.patch.object(rc.ah, "resumo_exemplos", return_value=EXEMPLOS),
    ):
        return rc.gerar(AGORA)


FRASES_POUCAS = {"avaliadas": 0, "pessoas": 0, "total_amostra": 86, "minimo": 20, "faltam": 20,
                 "fora_da_fila": {"frases": 18, "motivo": ""}}
ADAPT_POUCAS = {"avaliadas": 4, "pessoas": 1, "total_amostra": 50, "minimo": 20, "faltam": 16, "duas_pessoas_ou_mais": 0}


def test_com_poucas_respostas_diz_quanto_falta_e_nao_mostra_concordancia():
    t = _gerar(FRASES_POUCAS, ADAPT_POUCAS)
    assert "faltam 20 frases" in t and "faltam 16 itens" in t
    assert "| Juiz |" not in t and "Kappa" not in t
    assert "02/12/2026 09:00" in t and "nenhum nível absoluto" in t


def test_com_respostas_suficientes_mostra_tabelas_com_kappa_e_erro_caro():
    frases = {**FRASES_POUCAS, "avaliadas": 30, "pessoas": 2}
    del frases["faltam"]
    frases["juizes"] = {
        "X": {"nome": "Codex", "frases": 30, "iguais": 24, "kappa": 0.55,
              "erro_caro": {"pessoa_reprovou": 10, "juiz_aprovou": 4}, "matriz": {}},
        "A": {"nome": "Sonnet A", "frases": 28, "iguais": 21, "kappa": None,
              "erro_caro": {"pessoa_reprovou": 9, "juiz_aprovou": 2}, "matriz": {}},
    }
    adapt = {**ADAPT_POUCAS, "avaliadas": 25, "pessoas": 3, "duas_pessoas_ou_mais": 12,
             "medidas": {"boa": {"itens": 25, "iguais": 20, "kappa": 0.4, "matriz": {}}},
             "erro_caro": {"pessoa_reprovou": 8, "juiz_aprovou": 3}}
    del adapt["faltam"]
    t = _gerar(frases, adapt)
    assert "| Codex | 30 | 24 | 80% | 0.55 | 4 de 10 |" in t
    assert "| Sonnet A | 28 | 21 | 75% | — | 2 de 9 |" in t  # kappa indefinido aparece como traço, não como 0
    assert "adaptação boa (as 3 perguntas certas) | 25 | 20 | 80% | 0.40" in t
    assert "3 de 8 adaptações que a pessoa reprovou" in t
    assert "ainda não calculada" not in t


def test_main_grava_o_arquivo(tmp_path):
    destino = tmp_path / "rel.md"
    with (
        mock.patch.object(rc.ah, "resumo", return_value=FRASES_POUCAS),
        mock.patch.object(rc.ah, "resumo_adaptacoes", return_value=ADAPT_POUCAS),
        mock.patch.object(rc.ah, "resumo_exemplos", return_value=EXEMPLOS),
    ):
        rc.main(["--saida", str(destino)])
    assert destino.read_text(encoding="utf-8").startswith("# Concordância juiz × pessoas")
