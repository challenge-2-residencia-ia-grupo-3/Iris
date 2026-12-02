"""Relatório de concordância juiz × pessoas (issue #108), gerado a partir das respostas das pessoas.

Critério de aceite da #108: a concordância de cada juiz com as pessoas é calculada e **publicada**. Este módulo lê o
que as pessoas já responderam na tela "Juízes x pessoas" (``avaliacao_humana``) e escreve ``docs/rag/
concordancia_juiz_pessoa.md``. Não inventa nada: com poucas respostas, o relatório diz quantas faltam e **não** mostra
concordância (abaixo de ``MINIMO_PARA_CONCORDANCIA`` itens o kappa vira sorteio).

    uv run python -m iris.eval.relatorio_concordancia            # reescreve docs/rag/concordancia_juiz_pessoa.md
    uv run python -m iris.eval.relatorio_concordancia --saida -  # imprime na tela
"""

from __future__ import annotations

import argparse
import sys
from collections.abc import Sequence
from datetime import datetime
from pathlib import Path
from typing import Any

from iris.eval import avaliacao_humana as ah

DESTINO_PADRAO = Path(__file__).resolve().parents[4] / "docs" / "rag" / "concordancia_juiz_pessoa.md"

AVISO = (
    "> **Como ler.** Este relatório só mostra concordância quando há itens suficientes rotulados por pessoas que não "
     "viram o veredito do juiz. Enquanto isso não acontece, **nenhum nível absoluto de qualidade medido por juiz deve "
     "ser citado** em relatório: o mesmo juiz deu 84 de 114 respostas úteis em lotes de 6 e 96 de 114 uma por vez "
     "(ver [Forma de julgar](forma_de_julgar.md))."
)


def _num(v: Any, casas: int = 2) -> str:
    return "—" if v is None else (f"{v:.{casas}f}" if isinstance(v, float) else str(v))


def _pct(parte: int, total: int) -> str:
    return "—" if not total else f"{100 * parte / total:.0f}%"


def _cabecalho(titulo: str, r: dict[str, Any]) -> list[str]:
    return [
        f"## {titulo}",
        "",
        (f"- Itens da amostra: **{r['total_amostra']}**; avaliados por pessoas: **{r['avaliadas']}**; "
         f"pessoas que avaliaram: **{r['pessoas']}**."),
    ]


def _frases(r: dict[str, Any]) -> list[str]:
    out = _cabecalho("Frases das respostas do RAG (fidelidade)", r)
    if "faltam" in r:
        return [*out, f"- Concordância **ainda não calculada**: faltam {r['faltam']} frases para o mínimo de {r['minimo']}.", ""]
    out += [
        f"- Frases sem como avaliar por falta de texto (licença): {r['fora_da_fila']['frases']}.",
        "",
        "| Juiz | Frases | Iguais | Concordância | Kappa | Erro caro (juiz aprovou o que a pessoa reprovou) |",
        "|---|---:|---:|---:|---:|---:|",
    ]
    for j in r["juizes"].values():
        e = j["erro_caro"]
        out.append(
            f"| {j['nome']} | {j['frases']} | {j['iguais']} | {_pct(j['iguais'], j['frases'])} | {_num(j['kappa'])} | "
            f"{e['juiz_aprovou']} de {e['pessoa_reprovou']} |"
        )
    return [*out, ""]


def _adaptacoes(r: dict[str, Any]) -> list[str]:
    out = _cabecalho("Adaptações do Agente Adaptador", r)
    out.append(f"- Itens julgados por duas pessoas ou mais: **{r['duas_pessoas_ou_mais']}**.")
    if "faltam" in r:
        return [*out, f"- Concordância **ainda não calculada**: faltam {r['faltam']} itens para o mínimo de {r['minimo']}.", ""]
    nomes = {"boa": "adaptação boa (as 3 perguntas certas)", "aplicou": "aplicou o andaime", "fora": "ficou fora do escopo",
             "conteudo": "preservou o conteúdo"}
    out += ["", "| Pergunta | Itens | Iguais | Concordância | Kappa |", "|---|---:|---:|---:|---:|"]
    for campo, m in r["medidas"].items():
        out.append(f"| {nomes.get(campo, campo)} | {m['itens']} | {m['iguais']} | {_pct(m['iguais'], m['itens'])} | {_num(m['kappa'])} |")
    e = r["erro_caro"]
    return [*out, "", f"Erro caro: o juiz aprovou {e['juiz_aprovou']} de {e['pessoa_reprovou']} adaptações que a pessoa reprovou.", ""]


def _exemplos(r: dict[str, Any]) -> list[str]:
    out = [
        "## Banco de exemplos do Adaptador (nível 2)",
        "",
        f"- Exemplos: **{r['total']}**; com pelo menos uma avaliação: **{r['avaliados']}**; pessoas: **{r['pessoas']}**.",
        f"- Viram \"ouro\" com {r['aprovacoes_para_ouro']} aprovações e nenhuma reprovação: **{r['ouro']}**; reprovados: **{r['reprovados']}**.",
        "",
    ]
    return out


def gerar(agora: datetime | None = None) -> str:
    """Texto Markdown do relatório, com os números de agora (lidos dos arquivos de respostas das pessoas)."""
    agora = agora or datetime.now()
    linhas = [
        "# Concordância juiz × pessoas",
        "",
        f"_Gerado em {agora:%d/%m/%Y %H:%M} por `python -m iris.eval.relatorio_concordancia`. Não edite à mão._",
        "",
        AVISO,
        "",
        *_frases(ah.resumo()),
        *_adaptacoes(ah.resumo_adaptacoes()),
        *_exemplos(ah.resumo_exemplos()),
        ("Os números vêm de `rag/iris-rag/bancada/calibracao/rotulos-humanos-*.jsonl` (arquivos que só crescem; "
         "versione-os junto com este relatório)."),
        "",
    ]
    return "\n".join(linhas)


def main(argv: Sequence[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description="Gera o relatório de concordância juiz x pessoas (#108).")
    ap.add_argument("--saida", default=str(DESTINO_PADRAO), help="arquivo .md, ou - para imprimir")
    args = ap.parse_args(argv)
    texto = gerar()
    if args.saida == "-":
        sys.stdout.write(texto)
        return
    destino = Path(args.saida)
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(texto, encoding="utf-8")
    print(f"Relatório gravado em {destino}")


if __name__ == "__main__":
    main()
