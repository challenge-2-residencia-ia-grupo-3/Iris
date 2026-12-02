"""Bateria final consolidada de métricas objetivas (Semana 7, #148): RNF-04 a RNF-08 numa página só.

Princípio: nenhum número vem de memória ou de estimativa. Cada métrica diz de onde veio:

- ``reexecutado``: calculado de novo por este script, sem rede e sem modelo (TRCC e Flesch da saída de reserva);
- ``relatorio``: lido de um relatório versionado em ``reports/``, com o comando que o gera; este script não o refaz;
- ``ausente``: não há medição; a métrica sai como NAO_MEDIDO e a lacuna fica escrita.

Uso:
    PYTHONPATH=backend/src python -m iris.eval.bateria_final
Gera ``reports/bateria_final.json`` e ``docs/metricas_finais.md``.
"""

from __future__ import annotations

import json
import random
import statistics
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from iris.config import REPO_ROOT
from iris.eval.benchmark import carregar_golden_benchmark
from iris.eval.isolamento_escopo import medir as medir_isolamento
from iris.eval.readability import flesch_ptbr, split_sentences, split_words

RELATORIOS = REPO_ROOT / "reports"
RAGAS_VERSOES = REPO_ROOT / "rag" / "iris-rag" / "pacote" / "avaliacao_versoes"
SAIDA_JSON = RELATORIOS / "bateria_final.json"
SAIDA_MD = REPO_ROOT / "docs" / "metricas_finais.md"
SEMENTE = 20261202
REAMOSTRAS = 2000
LIMIAR_TRCC = 0.95
META_FIDELIDADE = 0.90
META_PRECISAO = 0.85
META_RELEVANCIA = 0.88
LIMITE_TOKENS = 8_000
LIMITE_MS = {1: 15_000.0, 2: 40_000.0, 3: 40_000.0}
NIVEIS = (1, 2, 3)

CONFORME = "CONFORME"
NAO_CONFORME = "NAO_CONFORME"
NAO_CONCLUSIVO = "NAO_CONCLUSIVO"
NAO_MEDIDO = "NAO_MEDIDO"
_PROVEDORES_SEM_MODELO = frozenset({"eco", "extractive", "mock", "offline"})


def _relatorio_prova_com_modelo(arq: Path, resumo: dict[str, Any]) -> bool:
    if any(arq.stem.endswith(f"_{p}") for p in _PROVEDORES_SEM_MODELO):
        return False
    if "com_modelo" in resumo:
        return bool(resumo["com_modelo"])
    prov = str(resumo.get("provedor", "")).strip().lower()
    return bool(prov) and prov not in _PROVEDORES_SEM_MODELO


def _ler_json(nome: str) -> dict[str, Any] | None:
    caminho = RELATORIOS / nome
    if not caminho.exists():
        return None
    return json.loads(caminho.read_text(encoding="utf-8"))


def _ic_bootstrap(valores: list[float], reamostras: int = REAMOSTRAS) -> tuple[float, float, float]:
    """Média e IC 95% por bootstrap percentil, com semente fixa (reprodutível)."""
    rng = random.Random(SEMENTE)
    n = len(valores)
    medias = sorted(statistics.fmean(rng.choices(valores, k=n)) for _ in range(reamostras))
    return statistics.fmean(valores), medias[int(0.025 * reamostras)], medias[int(0.975 * reamostras) - 1]


# ------------------------------------------------------------------ RNF-04 e RNF-05 (reexecutados)
def _saida_de_reserva() -> dict[str, Any]:
    questoes = carregar_golden_benchmark()
    return medir_isolamento(questoes)


def rnf04(isolamento: dict[str, Any]) -> dict[str, Any]:
    regs = isolamento["registros"]
    por_nivel = {}
    for n in NIVEIS:
        rs = [r for r in regs if r["nivel"] == n]
        ok = sum(1 for r in rs if (r["trcc_adaptado"] or 0.0) >= LIMIAR_TRCC)
        por_nivel[n] = {"saidas": len(rs), "trcc_ok": ok, "trcc_medio": round(statistics.fmean(r["trcc_adaptado"] for r in rs), 4)}
    todos_ok = all(v["trcc_ok"] == v["saidas"] for v in por_nivel.values())

    modelo = _ler_json("adaptador_com_modelo.json")
    com_modelo = None
    if modelo:
        r = modelo["resumo"]
        com_modelo = {
            "modelo": r["modelo"],
            "chamadas": r["chamadas"],
            "saida_de_reserva_total": r["saida_de_reserva_total"],
            "desfechos_por_nivel": {n: v["desfechos"] for n, v in r["por_nivel"].items()},
        }
    ciclo5: list[dict[str, Any]] = []
    for arq in sorted(RELATORIOS.glob("prova_5_questoes_*.json")):
        d = json.loads(arq.read_text(encoding="utf-8"))
        resumo_arq = d.get("resumo", {})
        if not _relatorio_prova_com_modelo(arq, resumo_arq):
            continue
        ciclo5.append({"arquivo": arq.name, "provedor": resumo_arq["provedor"], "modelo": resumo_arq["modelo"]})
    return {
        "rnf": "RNF-04",
        "titulo": "Retenção de conceitos-chave (TRCC ≥ 95%)",
        "status": CONFORME if todos_ok else NAO_CONFORME,
        "origem": "reexecutado",
        "comando": "python -m iris.eval.isolamento_escopo",
        "escopo": "Saída de reserva do Adaptador (regras, sem modelo), 30 questões do Golden Benchmark × 3 níveis, trava do gabarito.",
        "ressalva": (
            "Vale para o texto entregue, que cai na saída de reserva quando o Auditor reprova o texto do modelo. "
            "Não mede o texto bruto do modelo gerador, que passou no escopo em poucas saídas (ver abaixo)."
        ),
        "por_nivel": por_nivel,
        "com_modelo": com_modelo,
        "prova_5_questoes": ciclo5,
        "limitacoes": [
            "O TRCC acima é do texto de reserva (regras), que mantém todas as palavras do original por construção; "
            "com o modelo `llama3.1:8b` o escopo reprovou boa parte das saídas e a reserva entregou o texto "
            "(ver `com_modelo`). A garantia de entrega vem do Auditor fail-closed, não do modelo gerador.",
            "A trava curricular do gabarito foi marcada pela equipe; não há conferência de especialista externo.",
        ],
    }


def _stats_texto(texto: str) -> tuple[float | None, float]:
    palavras = split_words(texto)
    frases = split_sentences(texto)
    asl = len(palavras) / len(frases) if frases else 0.0
    return flesch_ptbr(texto), asl


def rnf05(isolamento: dict[str, Any]) -> dict[str, Any]:
    questoes = {q.id: q for q in carregar_golden_benchmark()}
    por_nivel: dict[int, Any] = {}
    for n in (2, 3):
        d_asl: list[float] = []
        d_flesch: list[float] = []
        for r in isolamento["registros"]:
            if r["nivel"] != n or not r["adaptacao_aplicada"]:
                continue
            f0, a0 = _stats_texto(questoes[r["id"]].enunciado)
            f1, a1 = _stats_texto(r["adaptado"])
            if f0 is None or f1 is None:
                continue
            d_asl.append(a1 - a0)
            d_flesch.append(f1 - f0)
        if len(d_asl) < 2:
            por_nivel[n] = {"pares": len(d_asl), "leitura": "sem pares suficientes"}
            continue
        m_a, lo_a, hi_a = _ic_bootstrap(d_asl)
        m_f, lo_f, hi_f = _ic_bootstrap(d_flesch)
        por_nivel[n] = {
            "pares": len(d_asl),
            "delta_asl": {"media": round(m_a, 2), "ic95": [round(lo_a, 2), round(hi_a, 2)]},
            "delta_flesch": {"media": round(m_f, 2), "ic95": [round(lo_f, 2), round(hi_f, 2)]},
            "asl_reduz": hi_a < 0,
        }
    reduz = all(v.get("asl_reduz") for v in por_nivel.values())
    return {
        "rnf": "RNF-05",
        "titulo": "Complexidade sintática (Flesch PT-BR; redução do ASL nos Níveis 2 e 3)",
        "status": CONFORME if reduz else NAO_CONFORME,
        "origem": "reexecutado",
        "comando": "python -m iris.eval.bateria_final",
        "ressalva": "Vale para a saída de reserva (regras), não para o texto do modelo gerador; e é medida de forma, não de compreensão.",
        "escopo": (
            "Questões adaptadas pela saída de reserva (regras) nos Níveis 2 e 3, só as que o Adaptador alterou; "
            "diferença emparelhada (adaptado − original), IC 95% por bootstrap (2000 reamostras, semente 20261202)."
        ),
        "por_nivel": por_nivel,
        "limitacoes": [
            "Mede o texto de regras, não o do modelo gerador. O separador de frases conta cada etapa listada como uma "
            "frase, o que reduz o ASL pela forma da lista; a medida diz que a lista é mais curta por frase, não que "
            "o aluno entende melhor (isso exigiria teste com estudantes).",
            "'Estatisticamente significativa' aqui é: o IC 95% do ΔASL exclui o zero. Sem teste com leitores reais.",
        ],
    }


# ------------------------------------------------------------------ RNF-06 (relatórios versionados)
_DESCRICAO_RAGAS = {
    "novo20": "Haiku 5.5 com 20 trechos (padrão quando há chave da Anthropic)",
    "novo": "Haiku 5.5 com 5 trechos",
    "antigo": "Llama 3.1 8B local, prompt anterior",
}


def answer_relevancy() -> dict[str, Any] | None:
    """Answer Relevancy do RAGAS, por pergunta, em `rag/iris-rag/pacote/avaliacao_versoes/ragas_*.jsonl` (18/11/2026).

    A média e o IC 95% (bootstrap, semente fixa) são calculados aqui a partir das notas por pergunta."""
    configs: dict[str, Any] = {}
    for nome in ("novo20", "novo", "antigo"):
        arq = RAGAS_VERSOES / f"ragas_{nome}.jsonl"
        if not arq.exists():
            continue
        linhas = [json.loads(x) for x in arq.read_text(encoding="utf-8").splitlines() if x.strip()]
        notas = [r["answer_relevancy"] for r in linhas if r.get("answer_relevancy") is not None]
        if len(notas) < 2:
            continue
        m, lo, hi = _ic_bootstrap(notas)
        configs[nome] = {
            "descricao": _DESCRICAO_RAGAS[nome],
            "perguntas": len(notas),
            "media": round(m, 3),
            "ic95": [round(lo, 3), round(hi, 3)],
            "perguntas_na_meta": sum(1 for x in notas if x >= META_RELEVANCIA),
            "juiz": sorted({r.get("juiz", "?") for r in linhas}),
        }
    if not configs:
        return None
    return {"meta": META_RELEVANCIA, "arquivo": "rag/iris-rag/pacote/avaliacao_versoes/ragas_*.jsonl", "configuracoes": configs}


def rnf06() -> dict[str, Any]:
    fid = _ler_json("rag_fidelidade.json")
    prec = _ler_json("rag_precisao_contexto.json")
    blocos: dict[str, Any] = {}
    status_parte: list[str] = []
    if fid:
        geradores = {}
        for nome, g in fid["geradores"].items():
            f = g["fidelidade"]["final"]
            geradores[nome] = {
                "media": round(f["media"], 3),
                "ic95": [round(x, 3) for x in f["ic95"]],
                "respostas": f["respostas"],
                "leitura": g["leitura"],
            }
            status_parte.append(CONFORME if f["ic95"][0] >= META_FIDELIDADE else NAO_CONCLUSIVO)
        blocos["fidelidade"] = {"meta": META_FIDELIDADE, "geradores": geradores}
    else:
        status_parte.append(NAO_MEDIDO)
    if prec:
        met = {m["metodo"]: m["resumo"] for m in prec["metodos"]}
        blocos["precisao_contexto"] = {
            "meta": META_PRECISAO,
            "metodos": {
                k: {
                    "precisao_ragas": round(v["precisao_ragas"]["media"], 3),
                    "ic95": [round(x, 3) for x in v["precisao_ragas"]["ic95"]],
                    "teto_no_gabarito": round(v["teto_precisao_ragas"], 3),
                }
                for k, v in met.items()
            },
        }
        status_parte.append(
            NAO_CONFORME if all(v["precisao_ragas"]["ic95"][1] < META_PRECISAO for v in met.values()) else NAO_CONCLUSIVO
        )
    else:
        status_parte.append(NAO_MEDIDO)
    rel = answer_relevancy()
    if rel:
        blocos["answer_relevancy"] = rel
        todos = rel["configuracoes"].values()
        status_parte.append(NAO_CONFORME if all(v["ic95"][1] < META_RELEVANCIA for v in todos) else NAO_CONCLUSIVO)
    else:
        blocos["answer_relevancy"] = {"meta": META_RELEVANCIA, "status": NAO_MEDIDO}
        status_parte.append(NAO_MEDIDO)
    if NAO_CONFORME in status_parte:
        status = NAO_CONFORME
    elif NAO_MEDIDO in status_parte or NAO_CONCLUSIVO in status_parte:
        status = NAO_CONCLUSIVO
    else:
        status = CONFORME
    return {
        "rnf": "RNF-06",
        "titulo": "Qualidade do RAG (Faithfulness ≥ 0,90; Context Precision ≥ 0,85; Answer Relevancy ≥ 0,88)",
        "status": status,
        "origem": "relatorio",
        "comando": (
            "python -m iris.eval.fidelidade_frases ; python -m iris.eval.precisao_contexto "
            "(os veredictos dos juízes estão versionados; não foram re-executados nesta bateria)"
        ),
        "escopo": (
            "Fidelidade por frase com juízes de IA (dois Claude Sonnet e o Codex, Opus nas frases divididas), sem "
            "conferência humana; precisão de contexto por identificador contra um gabarito marcado por modelo."
        ),
        "blocos": blocos,
        "limitacoes": [
            "Answer Relevancy: medida em 18/11/2026 (juiz claude-sonnet-5-5), antes da ampliação da base (#157); "
            "não foi refeita na `dev` atual. Quando o RAG recusa, o RAGAS dá nota baixa de relevância mesmo "
            "que recusar seja o certo, o que puxa a média para baixo; só nas respondidas, o relatório "
            "`rag/iris-rag/pacote/outputs/40-comparacao-versoes.txt` traz 0,73 a 0,77, ainda abaixo da meta. "
            "É nota de juiz-modelo: serve para comparar configurações, não como nível absoluto "
            "(`docs/rag/forma_de_julgar.md`).",
            "A precisão de contexto usa gabarito marcado por modelo e tem teto de 0,82; o melhor método medido "
            "(`qwen3+rerank50`) fica abaixo de 0,85 mesmo no teto, então a meta não é alcançável com este gabarito.",
            "Fidelidade: o IC 95% de um dos geradores inclui a meta; não dá para afirmar que ela foi atingida.",
        ],
    }


# ------------------------------------------------------------------ RNF-07 e RNF-08 (#150)
def rnf07_08() -> tuple[dict[str, Any], dict[str, Any]]:
    comum = {"origem": "relatorio", "comando": "python -m iris.eval.prova_5_questoes --provider <ollama|anthropic> --repeticoes 2"}
    dados: list[tuple[str, dict[str, Any]]] = []
    for arq in sorted(RELATORIOS.glob("prova_5_questoes_*.json")):
        resumo = json.loads(arq.read_text(encoding="utf-8"))["resumo"]
        if _relatorio_prova_com_modelo(arq, resumo):
            dados.append((arq.name, resumo))
    if not dados:
        vazio = {**comum, "status": NAO_MEDIDO, "limitacoes": ["Nenhum relatório de prova de 5 questões com modelo em reports/."]}
        return (
            {"rnf": "RNF-07", "titulo": "Latência da prova (15 s / 40 s)", **vazio},
            {"rnf": "RNF-08", "titulo": "Tokens por ciclo de 5 questões (8.000)", **vazio},
        )
    lat: dict[str, Any] = {}
    tok: dict[str, Any] = {}
    for nome, r in dados:
        lat[nome] = {
            "modelo": f"{r['provedor']}/{r['modelo']}",
            "repeticoes": r["repeticoes_por_nivel"],
            "por_nivel": {n: {"p95_s": round(v["latencia_p95_ms"] / 1000, 1), "limite_s": v["limite_ms"] / 1000} for n, v in r["por_nivel"].items()},
        }
        tok[nome] = {
            "modelo": f"{r['provedor']}/{r['modelo']}",
            "por_nivel": {n: {"max": v["tokens_max"], "por_agente": {a: x["tokens_mediana"] for a, x in v["por_agente"].items()}} for n, v in r["por_nivel"].items()},
        }
    ok07 = all(v["rnf07_p95_dentro"] for _, r in dados for v in r["por_nivel"].values())
    ok08 = all(v["rnf08_max_dentro"] for _, r in dados for v in r["por_nivel"].values())
    provedores_medidos = {str(r.get("provedor", "")).strip().lower() for _, r in dados}
    so_local = provedores_medidos <= {"ollama"}
    lim = [
        "Poucas repetições: o p95 é praticamente o máximo.",
        (
            "Uma só característica; a medição atual cobre apenas modelo local (falta API externa)."
            if so_local
            else "Uma só característica avaliada na prova-padrão."
        ),
    ]
    return (
        {"rnf": "RNF-07", "titulo": "Latência da prova (15 s / 40 s)", **comum, "status": CONFORME if ok07 else NAO_CONFORME, "medicoes": lat, "limitacoes": lim},
        {"rnf": "RNF-08", "titulo": "Tokens por ciclo de 5 questões (8.000)", **comum, "status": CONFORME if ok08 else NAO_CONFORME, "medicoes": tok, "limitacoes": lim},
    )


# ------------------------------------------------------------------ âncora humana (#108)
def ancora_humana() -> dict[str, Any]:
    try:
        from iris.eval.avaliacao_humana import resumo

        r = resumo()
        return {
            "avaliadas": r["avaliadas"],
            "total_amostra": r["total_amostra"],
            "pessoas": r["pessoas"],
            "minimo": r["minimo"],
            "concordancia_calculada": "juizes" in r,
            "juizes": {
                j: {"kappa": v["kappa"], "frases": v["frases"], "iguais": v["iguais"]} for j, v in r.get("juizes", {}).items()
            },
        }
    except Exception as exc:  # noqa: BLE001 - a âncora é opcional; a falha fica registrada, não escondida
        return {"erro": f"{type(exc).__name__}: {exc}"}


def executar() -> dict[str, Any]:
    iso = _saida_de_reserva()
    r07, r08 = rnf07_08()
    return {
        "gerado_em_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "metricas": [rnf04(iso), rnf05(iso), rnf06(), r07, r08],
        "ancora_humana": ancora_humana(),
    }


# ------------------------------------------------------------------ Markdown
_ICONE = {CONFORME: "conforme", NAO_CONFORME: "**não conforme**", NAO_CONCLUSIVO: "não conclusivo", NAO_MEDIDO: "**não medido**"}


def markdown(res: dict[str, Any]) -> str:
    L = [
        "# Métricas finais (Semana 7)",
        "",
        "Bateria consolidada dos requisitos RNF-04 a RNF-08. Página **gerada** por `python -m iris.eval.bateria_final`"
        f" em {res['gerado_em_utc']} (UTC); não edite à mão.",
        "",
        "Cada linha diz de onde vem o número: **reexecutado** (calculado de novo por este script, sem rede), "
        "**relatório** (lido de um relatório versionado em `reports/`, que esta bateria não refaz) ou **não medido**.",
        "",
        "| Requisito | Situação | Origem |",
        "|---|---|---|",
    ]
    for m in res["metricas"]:
        L.append(f"| {m['rnf']} — {m['titulo']} | {_ICONE[m['status']]} | {m['origem']} |")
    for m in res["metricas"]:
        L += ["", f"## {m['rnf']} — {m['titulo']}", "", f"**Situação:** {_ICONE[m['status']]}", ""]
        if m.get("escopo"):
            L += [f"**Escopo:** {m['escopo']}", ""]
        if m.get("ressalva"):
            L += [f"**Ressalva:** {m['ressalva']}", ""]
        L += [f"**Como reproduzir:** `{m['comando']}`", ""]
        L += _detalhe(m)
        L += ["**Limitações:**", ""] + [f"- {x}" for x in m["limitacoes"]] + [""]
    a = res["ancora_humana"]
    L += ["## Âncora de concordância humana (#108)", ""]
    if "erro" in a:
        L += [f"Não foi possível ler os rótulos: `{a['erro']}`.", ""]
    else:
        L += [
            f"- Frases rotuladas por pessoas: **{a['avaliadas']} de {a['total_amostra']}** ({a['pessoas']} pessoa(s)); "
            f"mínimo para calcular concordância: {a['minimo']}.",
            f"- Concordância calculada: {'sim' if a['concordancia_calculada'] else 'não (faltam rótulos)'}.",
        ]
        for j, v in a["juizes"].items():
            L.append(f"- Juiz `{j}`: kappa {v['kappa']} em {v['frases']} frases ({v['iguais']} iguais).")
        L += [
            "- Até haver rótulos de mais de uma pessoa, nenhuma métrica de juiz desta página tem conferência humana completa.",
            "",
        ]
    return "\n".join(L) + "\n"


def _detalhe(m: dict[str, Any]) -> list[str]:
    r = m["rnf"]
    L: list[str] = []
    if r == "RNF-04":
        L += ["| Nível | Saídas | TRCC ≥ 0,95 | TRCC médio |", "|---:|---:|---:|---:|"]
        for n, v in m["por_nivel"].items():
            L.append(f"| {n} | {v['saidas']} | {v['trcc_ok']} | {v['trcc_medio']} |")
        L.append("")
        if m["com_modelo"]:
            c = m["com_modelo"]
            L += [
                f"Com o modelo `{c['modelo']}` ({c['chamadas']} chamadas, relatório `adaptador_com_modelo`): "
                f"{c['saida_de_reserva_total']} saídas caíram na reserva. Desfechos por nível:",
                "",
            ]
            for n, d in c["desfechos_por_nivel"].items():
                L.append(f"- Nível {n}: " + ", ".join(f"{k}: {v}" for k, v in d.items()))
            L.append("")
    elif r == "RNF-05":
        L += ["| Nível | Pares | ΔASL (palavras/frase) | ΔFlesch | ASL reduz? |", "|---:|---:|---|---|:---:|"]
        for n, v in m["por_nivel"].items():
            if "delta_asl" in v:
                L.append(
                    f"| {n} | {v['pares']} | {v['delta_asl']['media']} {v['delta_asl']['ic95']} | "
                    f"{v['delta_flesch']['media']} {v['delta_flesch']['ic95']} | {'sim' if v['asl_reduz'] else 'não'} |"
                )
            else:
                L.append(f"| {n} | {v['pares']} | — | — | — |")
        L.append("")
    elif r == "RNF-06":
        b = m["blocos"]
        if "fidelidade" in b:
            L += [f"Fidelidade (meta {b['fidelidade']['meta']}):", "", "| Gerador | Média | IC 95% | Respostas | Leitura |", "|---|---:|---|---:|---|"]
            for g, v in b["fidelidade"]["geradores"].items():
                L.append(f"| {g} | {v['media']} | {v['ic95']} | {v['respostas']} | {v['leitura']} |")
            L.append("")
        if "precisao_contexto" in b:
            L += [f"Precisão de contexto (meta {b['precisao_contexto']['meta']}):", "", "| Método | Precisão | IC 95% | Teto no gabarito |", "|---|---:|---|---:|"]
            for k, v in b["precisao_contexto"]["metodos"].items():
                L.append(f"| {k} | {v['precisao_ragas']} | {v['ic95']} | {v['teto_no_gabarito']} |")
            L.append("")
        ar = b["answer_relevancy"]
        if "configuracoes" in ar:
            L += [
                f"Answer Relevancy (meta {ar['meta']}; notas por pergunta em `{ar['arquivo']}`, medidas em 18/11/2026):",
                "",
                "| Configuração | Média | IC 95% | Perguntas | Com nota ≥ meta |",
                "|---|---:|---|---:|---:|",
            ]
            for v in ar["configuracoes"].values():
                L.append(f"| {v['descricao']} | {v['media']} | {v['ic95']} | {v['perguntas']} | {v['perguntas_na_meta']} |")
            L.append("")
        else:
            L += [f"Answer Relevancy (meta {ar['meta']}): **não medido**.", ""]
    elif r in ("RNF-07", "RNF-08") and "medicoes" in m:
        for arq, v in m["medicoes"].items():
            L.append(f"`{arq}` — {v['modelo']}:")
            L.append("")
            if r == "RNF-07":
                L += [f"- Repetições por nível: {v['repeticoes']}"] + [
                    f"- Nível {n}: p95 {x['p95_s']} s (limite {x['limite_s']:.0f} s)" for n, x in v["por_nivel"].items()
                ]
            else:
                L += [f"- Nível {n}: máx. {x['max']} tokens (limite {LIMITE_TOKENS}); por agente {x['por_agente']}" for n, x in v["por_nivel"].items()]
            L.append("")
    return L


def main() -> None:
    res = executar()
    SAIDA_JSON.write_text(json.dumps(res, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    SAIDA_MD.write_text(markdown(res), encoding="utf-8")
    for m in res["metricas"]:
        print(f"{m['rnf']}: {m['status']} ({m['origem']})")
    print(f"Salvo em {SAIDA_JSON} e {SAIDA_MD}")


if __name__ == "__main__":
    main()
