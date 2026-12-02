"""Medição da #111: o juiz acusa "intrusão" de uma característica irmã numa adaptação correta?

As características de `GRUPOS_FORMA_PARECIDA` produzem, no nível 2, adaptações de forma parecida. Esta medição
responde, com um juiz real, quantas adaptações CORRETAS (a característica pedida foi a aplicada) recebem acusação
de aplicar uma das irmãs. Antes da decisão da #111 eram 14 de 30 (Haiku, 18/11).

Procedimento (rodar nos dois estados do catálogo para comparar):
  1. `git checkout dev`            -> baseline (catálogo antigo);
  2. `git checkout <branch da PR>` -> catálogo com marca visível própria por característica.
  Cada rodada: 10 questões do Golden Benchmark x 3 características x nível 2 = 30 adaptações; o Adaptador escreve
  com o modelo, o Auditor julga com a checagem de intrusão ligada entre as irmãs (`agrupar_forma_parecida=False`).

    uv run python -m iris.eval.irmas_intrusao --provider-adaptador groq --provider-auditor anthropic \\
        --model-auditor claude-haiku-5-5 --saida reports/irmas_intrusao_novo.json

Só se a contagem cair de forma clara em relação ao baseline faz sentido tirar a característica de
`GRUPOS_FORMA_PARECIDA` (ou desligar o agrupamento). Com 30 adaptações isto é um termômetro, não uma prova.
"""

from __future__ import annotations

import argparse
import json
import sys
from collections.abc import Callable, Sequence
from pathlib import Path
from typing import Any

from iris.agents.auditor import GRUPOS_FORMA_PARECIDA, AgenteAuditor, caracteristicas_nao_selecionadas
from iris.eval.benchmark import GoldenQuestion, carregar_golden_benchmark

CARACTERISTICAS = (
    "sobrecarga_memoria_trabalho_comandos_multiplos",
    "organizacao_sequencial_expressao_escrita",
    "bloqueio_iniciacao_tarefas_abertas",
)
TODAS_IRMAS: tuple[str, ...] = (
    *CARACTERISTICAS,
    *sorted(GRUPOS_FORMA_PARECIDA[0] - set(CARACTERISTICAS)),
)
NIVEL = 2
BASELINE_ACUSACOES = 14  # #111: Haiku, 18/11, 30 adaptações corretas
BASELINE_TOTAL = 30

Adaptar = Callable[[GoldenQuestion, str], str]


def medir_irmas(
    questoes: Sequence[GoldenQuestion],
    adaptar: Adaptar,
    auditor: AgenteAuditor,
    caracteristicas: Sequence[str] = CARACTERISTICAS,
) -> dict[str, Any]:
    """Para cada questão x característica: adapta, audita com as irmãs na checagem e conta acusações a irmãs."""
    registros: list[dict[str, Any]] = []
    for q in questoes:
        trava = list(q.trava_curricular or [])
        for cid in caracteristicas:
            texto = adaptar(q, cid)
            nao_sel = caracteristicas_nao_selecionadas([cid], agrupar_forma_parecida=False)
            r = auditor.auditar(q.enunciado, texto, trava, nao_sel)
            irmas = sorted(set(r.intrusoes) & (set(caracteristicas) - {cid}))
            fallback_original = texto.strip() == q.enunciado.strip()
            registros.append(
                {
                    "questao": q.id,
                    "caracteristica": cid,
                    "juiz_valido": r.juiz_valido,
                    "fallback_original": fallback_original,
                    "acusou_irma": bool(irmas),
                    "irmas_acusadas": irmas,
                    "outras_acusacoes": sorted(set(r.intrusoes) - set(irmas)),
                    "adaptada": texto,
                }
            )
    validos = [r for r in registros if r["juiz_valido"]]
    por_caracteristica = {
        cid: {
            "adaptacoes": sum(r["caracteristica"] == cid for r in validos),
            "acusou_irma": sum(r["caracteristica"] == cid and r["acusou_irma"] for r in validos),
            "fallbacks_original": sum(r["caracteristica"] == cid and r["fallback_original"] for r in registros),
        }
        for cid in caracteristicas
    }
    return {
        "adaptacoes": len(registros),
        "juiz_invalido": len(registros) - len(validos),
        "fallbacks_original": sum(r["fallback_original"] for r in registros),
        "acusou_irma": sum(r["acusou_irma"] for r in validos),
        "por_caracteristica": por_caracteristica,
        "baseline": {"acusou_irma": BASELINE_ACUSACOES, "adaptacoes": BASELINE_TOTAL},
        "registros": registros,
    }


def main(argv: Sequence[str] | None = None) -> None:
    from iris.agents.adapter_agent import AdapterAgent
    from iris.core.llm_client import get_llm_client
    from iris.schemas.adaptation import AdaptationRequest
    from iris.schemas.curriculum import CurriculumInvariants

    ap = argparse.ArgumentParser(description="Conta acusações de intrusão entre características irmãs (#111).")
    ap.add_argument("--provider-adaptador", default=None)
    ap.add_argument("--model-adaptador", default=None)
    ap.add_argument("--provider-auditor", default=None)
    ap.add_argument("--model-auditor", default=None)
    ap.add_argument("--questoes", type=int, default=10, help="primeiras N questões do Golden Benchmark")
    ap.add_argument(
        "--todas-irmas",
        action="store_true",
        help="inclui todas as 4 características de GRUPOS_FORMA_PARECIDA (inclui retenção de dados intermediários)",
    )
    ap.add_argument("--saida", default=None, help="grava o relatório completo em JSON")
    args = ap.parse_args(argv)

    questoes = [q for q in carregar_golden_benchmark() if q.trava_curricular][: args.questoes]
    agente = AdapterAgent(
        llm_client=get_llm_client(provider=args.provider_adaptador, model=args.model_adaptador, agente="adaptador"),
        comandos_por_regra=False,  # a medição é do modelo escrevendo a partir do catálogo, não da regra
    )
    auditor = AgenteAuditor(
        get_llm_client(provider=args.provider_auditor, model=args.model_auditor, agente="auditor")
    )

    def adaptar(q: GoldenQuestion, cid: str) -> str:
        pedido = AdaptationRequest(
            enunciado=q.enunciado,
            id_caracteristica=cid,
            nivel=NIVEL,
            invariantes=CurriculumInvariants(
                conceitos_obrigatorios=list(q.trava_curricular or []),
                verbo_comando_bncc="identificar",
                operacao_cognitiva="Medição de intrusão entre características irmãs (#111).",
            ),
            question_id=q.id,
        )
        print(f"{q.id} / {cid}", file=sys.stderr, flush=True)
        return agente.adapt(pedido).texto_adaptado

    caracteristicas = TODAS_IRMAS if args.todas_irmas else CARACTERISTICAS
    rel = medir_irmas(questoes, adaptar, auditor, caracteristicas=caracteristicas)
    resumo = {k: v for k, v in rel.items() if k != "registros"}
    print(json.dumps(resumo, ensure_ascii=False, indent=2))
    if args.saida:
        Path(args.saida).parent.mkdir(parents=True, exist_ok=True)
        Path(args.saida).write_text(json.dumps(rel, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
