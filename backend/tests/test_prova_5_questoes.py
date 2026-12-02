"""Benchmark da prova de 5 questões (#150): contagem por agente, veredito e fixture versionada."""
from __future__ import annotations

import json

import pytest

from iris.eval import prova_5_questoes as P
from iris.parsers.structural_decomposer import decompose_material


def test_prova_padrao_tem_5_questoes_e_cabe_no_escopo_do_rnf07():
    texto = P.PROVA_PADRAO.read_text(encoding="utf-8")
    assert len(decompose_material(texto).questions) == 5
    assert P.contar_palavras(texto) <= 1500


def test_contador_separa_agentes_pelo_prompt_de_sistema():
    class Falso:
        provider_name = "falso"

        def generate(self, prompt, temperature=0.0, max_tokens=10, system_prompt=None, json_mode=False):
            return P.LLMResponse(text="ok", provider="falso", model="f", prompt_tokens=10, completion_tokens=2)

    c = P.ContadorDeChamadas()
    cli = P.ClienteContador(Falso(), c)
    cli.generate("x", system_prompt="Você é o Agente Extrator Curricular da plataforma")
    cli.generate("x", system_prompt="Você é o Agente Estrategista Psicopedagógico da plataforma")
    cli.generate("x", system_prompt="Você é o Agente Adaptador Pedagógico da plataforma")
    P.JuizContador(cli).generate("Você é um auditor pedagógico.")
    assert [c.por_agente[a]["chamadas"] for a in P.AGENTES] == [1, 1, 1, 1]
    assert c.total_tokens() == 4 * 12
    assert cli.provider_name == "falso"  # repassa atributos


def test_tokens_sem_uso_reportado_sao_estimados_por_palavras():
    c = P.ContadorDeChamadas()
    c.registrar("auditor", "um dois tres", "", P.LLMResponse(text="a b", provider="p", model="m"), 1.0)
    assert c.tokens("auditor") == 5
    assert c.por_agente["auditor"]["estimados"] == 1


def test_juiz_falha_fechado_se_o_provedor_errar():
    class Quebrado:
        def generate(self, **_):
            raise RuntimeError("rede")

    assert P.JuizContador(Quebrado()).generate("p") == ""


def test_medicao_eco_cobre_niveis_e_nao_e_conclusiva(tmp_path):
    r = P.medir(provider="eco", repeticoes=2)
    resumo = r["resumo"]
    assert sorted(resumo["por_nivel"]) == [1, 2, 3]
    assert resumo["questoes_por_prova"] == [5]
    assert resumo["dentro_do_escopo_do_rnf07"] is True
    assert resumo["com_modelo"] is False
    assert resumo["veredito_rnf07"].startswith("NAO_CONCLUSIVO")
    assert resumo["veredito_rnf08"].startswith("NAO_CONCLUSIVO")
    n2 = resumo["por_nivel"][2]
    assert n2["limite_ms"] == 40_000.0 and n2["repeticoes"] == 2
    # o juiz entra na conta: o total da cadeia supera o que o orquestrador informa
    assert n2["por_agente"]["auditor"]["tokens_mediana"] > 0
    assert all(m["tokens_total_cadeia"] > m["tokens_orquestrador_sem_juiz"] for m in r["medicoes"])
    assert [i["k"] for i in resumo["sensibilidade_k_estrategista"]] == [5, 3, 2, 1]
    tokens = [i["tokens_estrategista"] for i in resumo["sensibilidade_k_estrategista"]]
    assert tokens == sorted(tokens, reverse=True)

    j, m = P.salvar(r, tmp_path)
    assert json.loads(j.read_text(encoding="utf-8"))["resumo"]["provedor"] == "eco"
    assert "NAO_CONCLUSIVO" in m.read_text(encoding="utf-8")


def test_veredito_com_modelo_usa_p95_e_maximo():
    ok = {1: {"rnf07_p95_dentro": True, "rnf08_max_dentro": True}}
    ruim = {1: {"rnf07_p95_dentro": True, "rnf08_max_dentro": False}}
    assert P._veredito(ok, "rnf08_max_dentro", True) == "CONFORME"
    assert P._veredito(ruim, "rnf08_max_dentro", True) == "NAO_CONFORME"
    assert P._veredito(ruim, "rnf08_max_dentro", False).startswith("NAO_CONCLUSIVO")


def test_provedor_com_modelo_e_lento_acima_do_limite_reprova():
    """Cliente falso que gasta tempo e tokens: o veredito tem de refletir o limite do nível."""

    class Lento:
        provider_name = "lento"
        model = "m"

        def generate(self, prompt, temperature=0.0, max_tokens=10, system_prompt=None, json_mode=False):
            return P.LLMResponse(text="{}", provider="lento", model="m", prompt_tokens=3000, completion_tokens=100)

    r = P.medir(provider="lento", repeticoes=1, niveis=(1,), cliente=Lento())
    assert r["resumo"]["com_modelo"] is True
    assert r["resumo"]["veredito_rnf08"] == "NAO_CONFORME"
    assert r["resumo"]["por_nivel"][1]["tokens_max"] > P.LIMITE_TOKENS


def test_repeticoes_invalidas():
    with pytest.raises(ValueError):
        P.medir(provider="eco", repeticoes=0)


def test_relatorio_registra_o_ambiente_e_a_nota_do_executor(tmp_path):
    r = P.medir(provider="eco", repeticoes=1, niveis=(1,), nota_ambiente="Apple M5 Pro, energia normal")
    amb = r["resumo"]["ambiente"]
    assert amb["nota_do_executor"] == "Apple M5 Pro, energia normal"
    assert amb["python"] and amb["nucleos"]
    assert "Apple M5 Pro, energia normal" in P.markdown(r["resumo"])


def test_relatorios_padrao_e_absoluto_na_raiz_do_repo():
    assert P.RELATORIOS_PADRAO.is_absolute()
    assert P.RELATORIOS_PADRAO == P.REPO_ROOT / "reports"


def test_criar_cliente_externo_respeita_adr11(monkeypatch):
    monkeypatch.setenv("IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM", "false")
    with pytest.raises(P.ExternalLLMDisabledError):
        P._criar_cliente("anthropic", None)
    with pytest.raises(P.ExternalLLMDisabledError):
        P._criar_cliente("groq", None)
