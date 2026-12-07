"""Bateria final (#148): vocabulário de situação, origem de cada número e leitura dos relatórios."""
from __future__ import annotations

import json

import pytest

from iris.eval import bateria_final as B


def test_ic_bootstrap_e_reprodutivel():
    v = [1.0, 2.0, 3.0, 4.0, 5.0]
    assert B._ic_bootstrap(v) == B._ic_bootstrap(v)
    m, lo, hi = B._ic_bootstrap(v)
    assert lo <= m <= hi


def test_sem_relatorio_de_prova_rnf07_e_08_nao_sao_medidos(tmp_path, monkeypatch):
    monkeypatch.setattr(B, "RELATORIOS", tmp_path)
    r07, r08 = B.rnf07_08()
    assert r07["status"] == r08["status"] == B.NAO_MEDIDO


def _resumo_prova(p95_ms: float, tokens: int) -> dict:
    nivel = {
        "latencia_p95_ms": p95_ms, "limite_ms": 40000.0,
        "rnf07_p95_dentro": p95_ms <= 40000.0, "tokens_max": tokens, "rnf08_max_dentro": tokens <= 8000,
        "por_agente": {"extrator": {"tokens_mediana": 1}},
    }
    return {"resumo": {"provedor": "ollama", "modelo": "m", "repeticoes_por_nivel": 2, "por_nivel": {"1": nivel}}}


def test_prova_real_fora_do_limite_e_nao_conforme(tmp_path, monkeypatch):
    monkeypatch.setattr(B, "RELATORIOS", tmp_path)
    (tmp_path / "prova_5_questoes_ollama.json").write_text(json.dumps(_resumo_prova(240000.0, 31000)))
    (tmp_path / "prova_5_questoes_eco.json").write_text(json.dumps(_resumo_prova(1.0, 1)))  # eco é ignorado
    r07, r08 = B.rnf07_08()
    assert r07["status"] == r08["status"] == B.NAO_CONFORME
    assert list(r07["medicoes"]) == ["prova_5_questoes_ollama.json"]


def test_prova_real_dentro_do_limite_e_conforme(tmp_path, monkeypatch):
    monkeypatch.setattr(B, "RELATORIOS", tmp_path)
    (tmp_path / "prova_5_questoes_anthropic.json").write_text(json.dumps(_resumo_prova(9000.0, 5000)))
    r07, r08 = B.rnf07_08()
    assert r07["status"] == r08["status"] == B.CONFORME


def test_rnf06_sem_relatorios_nao_inventa_numero(tmp_path, monkeypatch):
    monkeypatch.setattr(B, "RELATORIOS", tmp_path)
    monkeypatch.setattr(B, "RAGAS_VERSOES", tmp_path)
    r = B.rnf06()
    assert r["status"] == B.NAO_CONCLUSIVO
    assert r["blocos"]["answer_relevancy"]["status"] == B.NAO_MEDIDO


def test_bateria_completa_gera_pagina_com_origem_e_limitacoes():
    res = B.executar()
    assert [m["rnf"] for m in res["metricas"]] == ["RNF-04", "RNF-05", "RNF-06", "RNF-07", "RNF-08"]
    assert all(m["limitacoes"] and m["origem"] in ("reexecutado", "relatorio") for m in res["metricas"])
    md = B.markdown(res)
    assert "Answer Relevancy" in md and "18/11/2026" in md
    assert "Âncora de concordância humana" in md
    # nenhum percentual sem origem: toda seção traz o comando de reprodução
    assert md.count("**Como reproduzir:**") == 5


@pytest.mark.parametrize("n", [2, 3])
def test_flesch_reexecutado_cobre_so_questoes_alteradas(n):
    iso = B._saida_de_reserva()
    r = B.rnf05(iso)
    assert r["por_nivel"][n]["pares"] == sum(1 for x in iso["registros"] if x["nivel"] == n and x["adaptacao_aplicada"])


def test_answer_relevancy_le_as_notas_por_pergunta(tmp_path, monkeypatch):
    monkeypatch.setattr(B, "RAGAS_VERSOES", tmp_path)
    notas = [0.5, 0.6, 0.7, 0.9, 0.95]
    (tmp_path / "ragas_novo20.jsonl").write_text(
        "\n".join(json.dumps({"id": f"Q{i}", "juiz": "j", "answer_relevancy": n}) for i, n in enumerate(notas))
    )
    c = B.answer_relevancy()["configuracoes"]["novo20"]
    assert c["perguntas"] == 5 and c["perguntas_na_meta"] == 2 and c["media"] == 0.73
    assert c["ic95"][0] <= c["media"] <= c["ic95"][1]


def test_answer_relevancy_abaixo_da_meta_deixa_de_ser_nao_medido(tmp_path, monkeypatch):
    monkeypatch.setattr(B, "RELATORIOS", tmp_path)
    monkeypatch.setattr(B, "RAGAS_VERSOES", tmp_path)
    (tmp_path / "ragas_novo.jsonl").write_text(
        "\n".join(json.dumps({"id": f"Q{i}", "answer_relevancy": 0.6 + i / 100}) for i in range(10))
    )
    r = B.rnf06()
    assert r["blocos"]["answer_relevancy"]["configuracoes"]["novo"]["ic95"][1] < B.META_RELEVANCIA
    assert "status" not in r["blocos"]["answer_relevancy"]


def test_answer_relevancy_do_repositorio_bate_com_o_relatorio_de_18_11():
    c = B.answer_relevancy()["configuracoes"]
    assert c["novo20"]["media"] == 0.678 and c["novo20"]["perguntas_na_meta"] == 5
    assert c["novo"]["perguntas_na_meta"] == 5 and c["antigo"]["perguntas_na_meta"] == 12


def test_prova_sem_modelo_extractive_e_com_modelo_false_sao_ignorados(tmp_path, monkeypatch):
    monkeypatch.setattr(B, "RELATORIOS", tmp_path)
    (tmp_path / "prova_5_questoes_extractive.json").write_text(json.dumps(_resumo_prova(1.0, 1)))
    custom = _resumo_prova(1.0, 1)
    custom["resumo"]["com_modelo"] = False
    (tmp_path / "prova_5_questoes_custom.json").write_text(json.dumps(custom))
    r07, r08 = B.rnf07_08()
    assert r07["status"] == r08["status"] == B.NAO_MEDIDO


def test_rnf04_preserva_multiplos_relatorios_de_prova(tmp_path, monkeypatch):
    monkeypatch.setattr(B, "RELATORIOS", tmp_path)
    for nome, prov in (
        ("prova_5_questoes_ollama.json", "ollama"),
        ("prova_5_questoes_anthropic.json", "anthropic"),
        ("prova_5_questoes_extractive.json", "extractive"),
    ):
        d = _resumo_prova(10000.0, 5000)
        d["resumo"]["provedor"] = prov
        (tmp_path / nome).write_text(json.dumps(d))
    res = B.rnf04(B._saida_de_reserva())
    assert [x["arquivo"] for x in res["prova_5_questoes"]] == [
        "prova_5_questoes_anthropic.json",
        "prova_5_questoes_ollama.json",
    ]


def test_rnf07_08_limitation_adapta_quando_ha_api_externa(tmp_path, monkeypatch):
    monkeypatch.setattr(B, "RELATORIOS", tmp_path)
    d = _resumo_prova(9000.0, 5000)
    d["resumo"]["provedor"] = "anthropic"
    d["resumo"]["com_modelo"] = True
    (tmp_path / "prova_5_questoes_anthropic.json").write_text(json.dumps(d))
    r07, r08 = B.rnf07_08()
    assert all("apenas modelo local" not in x for x in r07["limitacoes"])
    assert all("apenas modelo local" not in x for x in r08["limitacoes"])
