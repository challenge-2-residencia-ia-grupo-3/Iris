"""Benchmark de latência (RNF-07) e orçamento de tokens (RNF-08) numa prova-padrão de 5 questões (#150).

Executa a cadeia completa (Extrator → Estrategista → Adaptador ↔ Auditor) sobre uma prova inteira
(`data/benchmarks/prova_padrao_5_questoes_v1.txt`: 5 questões, ~150 palavras) nos Níveis 1, 2 e 3,
várias vezes, pelo mesmo orquestrador que a API usa. Registra:

- latência da prova inteira (p50, p95, máx.) contra o limite do RNF-07 (15 s no Nível 1; 40 s nos Níveis 2 e 3);
- tokens por agente e acumulados no ciclo da prova, contra o RNF-08 (8.000 tokens), **incluindo o juiz do Auditor**
  (o `total_tokens` do orquestrador não conta o juiz; aqui ele é contado por um invólucro do cliente);
- de onde vêm os tokens (`reportado` pelo provedor ou `estimado` por palavras) e quantas chamadas cada agente fez.

Uso:
    PYTHONPATH=backend/src python -m iris.eval.prova_5_questoes --provider eco --repeticoes 20
    PYTHONPATH=backend/src python -m iris.eval.prova_5_questoes --provider ollama --repeticoes 5 --aquecimento 1
    IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true PYTHONPATH=backend/src python -m iris.eval.prova_5_questoes --provider anthropic --repeticoes 5

Os provedores `eco` e `extractive` não chamam modelo algum: medem só o custo do encanamento (decomposição, RAG, travas,
Auditor). O veredito de conformidade só vale para provedores reais, e o relatório diz isso no próprio texto.
"""

from __future__ import annotations

import argparse
import json
import os
import platform
import statistics
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

from iris.agents.orchestrator import MultiAgentMaterialRequest, MultiAgentOrchestrator
from iris.config import REPO_ROOT
from iris.core.llm_client import (
    PROVEDORES_EXTERNOS,
    ExternalLLMDisabledError,
    LLMResponse,
    external_adaptation_allowed,
    get_llm_client,
)
from iris.eval.multiagentes_ciclo import _percentil, _ProvedorEcoCiclo
from iris.schemas.adaptation import LIMITE_LATENCIA_MS

PROVA_PADRAO = REPO_ROOT / "data" / "benchmarks" / "prova_padrao_5_questoes_v1.txt"
RELATORIOS_PADRAO = REPO_ROOT / "reports"
NOME_BASE = "prova_5_questoes"
NIVEIS_PADRAO = (1, 2, 3)
LIMITE_TOKENS = (
    8_000  # RNF-08: por ciclo de 5 questões, somando toda a cadeia de agentes
)
AGENTES = ("extrator", "estrategista", "adaptador", "auditor")
PROVEDORES_SEM_MODELO = ("eco", "extractive")

# Marcas dos prompts de sistema de cada agente; chamada sem nenhuma delas é o juiz do Auditor.
_MARCAS_AGENTE = (
    ("Agente Extrator Curricular", "extrator"),
    ("Agente Estrategista Psicopedagógico", "estrategista"),
    ("Agente Adaptador Pedagógico", "adaptador"),
)


def _estimar_tokens(texto: str) -> int:
    return len((texto or "").split())


class ContadorDeChamadas:
    """Acumula, por agente, chamadas, tokens e tempo de modelo. Uma instância por execução da prova."""

    def __init__(self) -> None:
        self.zerar()

    def zerar(self) -> None:
        self.por_agente: dict[str, dict[str, Any]] = {
            a: {
                "chamadas": 0,
                "prompt_tokens": 0,
                "completion_tokens": 0,
                "ms_modelo": 0.0,
                "estimados": 0,
            }
            for a in AGENTES
        }

    def registrar(
        self, agente: str, prompt: str, system: str, resp: Any, ms: float
    ) -> None:
        reg = self.por_agente[agente]
        reg["chamadas"] += 1
        reg["ms_modelo"] += ms
        texto = getattr(resp, "text", resp if isinstance(resp, str) else "") or ""
        p = int(getattr(resp, "prompt_tokens", 0) or 0)
        c = int(getattr(resp, "completion_tokens", 0) or 0)
        if p == 0 and c == 0:
            p, c = _estimar_tokens(system + " " + prompt), _estimar_tokens(texto)
            reg["estimados"] += 1
        reg["prompt_tokens"] += p
        reg["completion_tokens"] += c

    def tokens(self, agente: str) -> int:
        r = self.por_agente[agente]
        return r["prompt_tokens"] + r["completion_tokens"]

    def total_tokens(self) -> int:
        return sum(self.tokens(a) for a in AGENTES)


class ClienteContador:
    """Invólucro que repassa tudo ao cliente real e conta cada chamada por agente (pelo prompt de sistema)."""

    def __init__(self, cliente: Any, contador: ContadorDeChamadas) -> None:
        self._cliente = cliente
        self.contador = contador

    def __getattr__(
        self, nome: str
    ) -> Any:  # provider_name, model, status(), _primary...
        return getattr(self._cliente, nome)

    def generate(
        self,
        prompt: str,
        temperature: float = 0.0,
        max_tokens: int = 1500,
        system_prompt: Optional[str] = None,
        json_mode: bool = False,
    ) -> LLMResponse:
        sistema = system_prompt or ""
        agente = next(
            (nome for marca, nome in _MARCAS_AGENTE if marca in sistema), "auditor"
        )
        t0 = time.perf_counter()
        resp = self._cliente.generate(
            prompt=prompt,
            temperature=temperature,
            max_tokens=max_tokens,
            system_prompt=system_prompt,
            json_mode=json_mode,
        )
        ms = (time.perf_counter() - t0) * 1000
        self.contador.registrar(agente, prompt, sistema, resp, ms)
        print(f"    chamada {agente}: {ms / 1000:.1f} s", file=sys.stderr, flush=True)
        return resp


class JuizContador:
    """Juiz do Auditor que passa pelo mesmo contador; falha fechado (texto vazio) se o provedor errar."""

    def __init__(self, cliente: ClienteContador) -> None:
        self._cliente = cliente

    def generate(
        self, prompt: str, temperature: float = 0.0, max_tokens: int = 900
    ) -> Any:
        try:
            return self._cliente.generate(
                prompt=prompt, temperature=temperature, max_tokens=max_tokens
            )
        except Exception:  # noqa: BLE001
            return ""


def _criar_cliente(provider: str, model: Optional[str]) -> Any:
    prov = provider.strip().lower()
    if prov == "eco":
        return _ProvedorEcoCiclo()
    if prov in PROVEDORES_EXTERNOS and not external_adaptation_allowed():
        raise ExternalLLMDisabledError(
            f"Envio para provedor de IA externo ({prov!r}) está desativado pela política de privacidade "
            "(IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=false). Use 'ollama', 'extractive' ou habilite a variável "
            "explicitamente apenas para provas sintéticas sem PII."
        )
    return get_llm_client(provider=prov, model=model)


def contar_palavras(texto: str) -> int:
    return len(texto.split())


def executar_uma(
    texto: str,
    nivel: int,
    cliente: Any,
    titulo: str = "Prova padrão (5 questões)",
    max_tentativas: int = 3,
) -> dict[str, Any]:
    """Uma passagem completa da prova num nível, medindo tempo de parede e tokens por agente."""
    contador = ContadorDeChamadas()
    contado = ClienteContador(cliente, contador)
    orquestrador = MultiAgentOrchestrator(
        llm_client=contado, juiz_client=JuizContador(contado)
    )
    req = MultiAgentMaterialRequest(
        text=texto, titulo=titulo, nivel=nivel, max_tentativas=max_tentativas
    )
    t0 = time.perf_counter()
    resp = orquestrador.run(req)
    parede_ms = round((time.perf_counter() - t0) * 1000, 2)
    return {
        "nivel": nivel,
        "parede_ms": parede_ms,
        "orquestrador_ms": resp.total_ms,
        "total_questoes": resp.total_questoes,
        "aprovadas_auditor": resp.aprovadas_auditor,
        "requerem_revisao_humana": resp.requerem_revisao_humana,
        "tentativas_por_questao": [len(q.tentativas) for q in resp.questoes_trace],
        "tokens_orquestrador_sem_juiz": resp.total_tokens,
        "tokens_total_cadeia": contador.total_tokens(),
        "por_agente": {
            a: {
                **contador.por_agente[a],
                "tokens": contador.tokens(a),
                "ms_modelo": round(contador.por_agente[a]["ms_modelo"], 2),
            }
            for a in AGENTES
        },
    }


def _resumo_nivel(
    nivel: int, medicoes: list[dict[str, Any]], com_modelo: bool
) -> dict[str, Any]:
    tempos = [m["parede_ms"] for m in medicoes]
    tokens = [m["tokens_total_cadeia"] for m in medicoes]
    limite_ms = LIMITE_LATENCIA_MS[nivel]
    p95 = round(_percentil(tempos, 0.95), 2)
    por_agente = {
        a: {
            "tokens_mediana": round(
                statistics.median(m["por_agente"][a]["tokens"] for m in medicoes), 1
            ),
            "chamadas_mediana": statistics.median(
                m["por_agente"][a]["chamadas"] for m in medicoes
            ),
        }
        for a in AGENTES
    }
    estimados = sum(m["por_agente"][a]["estimados"] for m in medicoes for a in AGENTES)
    return {
        "nivel": nivel,
        "repeticoes": len(medicoes),
        "limite_ms": limite_ms,
        "latencia_p50_ms": round(_percentil(tempos, 0.5), 2),
        "latencia_p95_ms": p95,
        "latencia_max_ms": round(max(tempos), 2),
        "rnf07_p95_dentro": p95 <= limite_ms,
        "rnf07_max_dentro": max(tempos) <= limite_ms,
        "tokens_p50": round(_percentil(tokens, 0.5), 1),
        "tokens_p95": round(_percentil(tokens, 0.95), 1),
        "tokens_max": max(tokens),
        "limite_tokens": LIMITE_TOKENS,
        "rnf08_max_dentro": max(tokens) <= LIMITE_TOKENS,
        "por_agente": por_agente,
        "chamadas_modelo_mediana": statistics.median(
            sum(m["por_agente"][a]["chamadas"] for a in AGENTES) for m in medicoes
        ),
        "tokens_estimados_por_palavras": estimados > 0,
        "aprovadas_auditor_min": min(m["aprovadas_auditor"] for m in medicoes),
        "revisao_humana_max": max(m["requerem_revisao_humana"] for m in medicoes),
        "tokens_orquestrador_sem_juiz_mediana": statistics.median(
            m["tokens_orquestrador_sem_juiz"] for m in medicoes
        ),
        "conclusivo": com_modelo,
    }


def sensibilidade_k(
    texto: str,
    cliente: Any,
    nivel: int = 2,
    ks: tuple[int, ...] = (5, 3, 2, 1),
    caracteristica: str = "sobrecarga_memoria_trabalho_comandos_multiplos",
) -> list[dict[str, Any]]:
    """Quanto pesa o Estrategista conforme o nº de trechos do RAG (`k`, padrão 5). Só a etapa 2, nas 5 questões.

    É a principal alavanca de tokens: o prompt dele carrega os trechos recuperados. Mexer em `k` muda a evidência
    que sustenta cada intervenção; por isso aqui só se mede o custo, e a qualidade (fidelidade, citações) precisa
    ser reconferida com `iris.eval.rag_fidelidade` antes de trocar o padrão.
    """
    from iris.agents.strategist_agent import StrategistAgent
    from iris.parsers.structural_decomposer import decompose_material
    from iris.schemas.strategy import StrategyRequest

    questoes = decompose_material(texto).questions
    saida: list[dict[str, Any]] = []
    for k in ks:
        contador = ContadorDeChamadas()
        agente = StrategistAgent(llm_client=ClienteContador(cliente, contador))
        for q in questoes:
            agente.strategize(
                StrategyRequest(
                    caracteristicas=[caracteristica],
                    nivel=nivel,
                    enunciado=q.statement,
                    metodo="bm25",
                    k=k,
                    question_id=q.id,
                )
            )
        saida.append({"k": k, "tokens_estrategista": contador.tokens("estrategista")})
    return saida


def ambiente(nota: Optional[str] = None) -> dict[str, Any]:
    """Onde a medição rodou. O tempo de um modelo local muda muito com a máquina e o modo de energia, então
    dois relatórios só se comparam sabendo isso. O modo de energia o sistema não informa de forma confiável:
    quem roda o anota em `--ambiente`."""
    return {
        "sistema": platform.platform(),
        "maquina": platform.machine(),
        "processador": platform.processor() or "desconhecido",
        "nucleos": os.cpu_count(),
        "python": platform.python_version(),
        "nota_do_executor": nota,
    }


def medir(
    provider: str = "eco",
    model: Optional[str] = None,
    niveis: tuple[int, ...] = NIVEIS_PADRAO,
    repeticoes: int = 5,
    aquecimento: int = 0,
    caminho_prova: Path = PROVA_PADRAO,
    cliente: Optional[Any] = None,
    sensibilidade: Optional[bool] = None,
    nota_ambiente: Optional[str] = None,
) -> dict[str, Any]:
    if repeticoes < 1:
        raise ValueError("repeticoes deve ser >= 1")
    texto = Path(caminho_prova).read_text(encoding="utf-8")
    cli = cliente if cliente is not None else _criar_cliente(provider, model)
    nome = str(getattr(cli, "provider_name", provider)).lower()
    com_modelo = nome not in PROVEDORES_SEM_MODELO and nome not in ("mock", "offline")
    modelo = str(
        getattr(getattr(cli, "_primary", cli), "model", model or "desconhecido")
    )

    # Aquecimento (carga do modelo no Ollama, conexões) fica fora das estatísticas.
    for _ in range(max(0, aquecimento)):
        executar_uma(texto, niveis[0], cli)

    medicoes: list[dict[str, Any]] = []
    for nivel in niveis:
        for i in range(repeticoes):
            print(
                f"[nível {nivel}] repetição {i + 1}/{repeticoes} ...",
                file=sys.stderr,
                flush=True,
            )
            medicoes.append(executar_uma(texto, nivel, cli))
            print(
                f"[nível {nivel}] repetição {i + 1}/{repeticoes}: {medicoes[-1]['parede_ms'] / 1000:.1f} s, "
                f"{medicoes[-1]['tokens_total_cadeia']} tokens",
                file=sys.stderr,
                flush=True,
            )

    por_nivel = {
        n: _resumo_nivel(n, [m for m in medicoes if m["nivel"] == n], com_modelo)
        for n in niveis
    }
    # Sempre os mesmos 5 itens: falha cedo se a prova-padrão deixar de ter 5 questões.
    questoes = {m["total_questoes"] for m in medicoes}
    palavras = contar_palavras(texto)
    resumo = {
        "gerado_em_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "prova": str(Path(caminho_prova).name),
        "questoes_por_prova": sorted(questoes),
        "palavras_da_prova": palavras,
        "dentro_do_escopo_do_rnf07": questoes <= {1, 2, 3, 4, 5} and palavras <= 1500,
        "provedor": nome,
        "modelo": modelo,
        "ambiente": ambiente(nota_ambiente),
        "repeticoes_por_nivel": repeticoes,
        "aquecimento": aquecimento,
        "com_modelo": com_modelo,
        "por_nivel": por_nivel,
        "sensibilidade_k_estrategista": (
            sensibilidade_k(texto, cli)
            if (sensibilidade if sensibilidade is not None else not com_modelo)
            else []
        ),
        "veredito_rnf07": _veredito(por_nivel, "rnf07_p95_dentro", com_modelo),
        "veredito_rnf08": _veredito(por_nivel, "rnf08_max_dentro", com_modelo),
    }
    return {"resumo": resumo, "medicoes": medicoes}


def _veredito(
    por_nivel: dict[int, dict[str, Any]], chave: str, com_modelo: bool
) -> str:
    if not com_modelo:
        return "NAO_CONCLUSIVO (provedor sem modelo: mede só o encanamento)"
    return "CONFORME" if all(v[chave] for v in por_nivel.values()) else "NAO_CONFORME"


def _s(ms: float) -> str:
    return f"{ms / 1000:.2f} s"


def markdown(resumo: dict[str, Any]) -> str:
    L = [
        "# Prova de 5 questões — latência (RNF-07) e tokens (RNF-08)",
        "",
        f"- **Gerado em (UTC):** {resumo['gerado_em_utc']}",
        f"- **Provedor / modelo:** `{resumo['provedor']}` / `{resumo['modelo']}`",
        (
            f"- **Prova:** `{resumo['prova']}` — {resumo['questoes_por_prova']} questões, "
            f"{resumo['palavras_da_prova']} palavras (dentro do escopo do RNF-07: "
            f"{'sim' if resumo['dentro_do_escopo_do_rnf07'] else 'não'})"
        ),
        (
            f"- **Ambiente:** {resumo['ambiente']['sistema']} ({resumo['ambiente']['maquina']}, "
            f"{resumo['ambiente']['nucleos']} núcleos, Python {resumo['ambiente']['python']})"
            + (f"; nota: {resumo['ambiente']['nota_do_executor']}" if resumo["ambiente"]["nota_do_executor"] else "")
        ),
        f"- **Repetições por nível:** {resumo['repeticoes_por_nivel']} (aquecimento descartado: {resumo['aquecimento']})",
        f"- **Veredito RNF-07 (p95 ≤ limite):** {resumo['veredito_rnf07']}",
        f"- **Veredito RNF-08 (máx. ≤ {LIMITE_TOKENS} tokens):** {resumo['veredito_rnf08']}",
        "",
    ]
    if not resumo["com_modelo"]:
        L += [
            (
                "> **Atenção — execução sem modelo.** Este provedor não chama LLM: o tempo é só o do "
                'encanamento (decomposição, RAG, travas, Auditor) e os "tokens" são contagem de palavras. '
                "**Não prova** o RNF-07 nem o RNF-08. Mas o tamanho dos prompts é real: se a contagem em "
                "palavras já passa de 8.000, a contagem em tokens do modelo (maior que a de palavras em "
                "português) também passa. A medição conclusiva é a com Ollama ou API (comando no fim)."
            ),
            "",
        ]
    L += [
        "## Latência da prova inteira (RNF-07)",
        "",
        "| Nível | Limite | p50 | p95 | Máx. | p95 ≤ limite | Máx. ≤ limite |",
        "|---:|---:|---:|---:|---:|:---:|:---:|",
    ]
    for n, v in resumo["por_nivel"].items():
        L.append(
            f"| {n} | {_s(v['limite_ms'])} | {_s(v['latencia_p50_ms'])} | {_s(v['latencia_p95_ms'])} | "
            f"{_s(v['latencia_max_ms'])} | {'sim' if v['rnf07_p95_dentro'] else 'não'} | "
            f"{'sim' if v['rnf07_max_dentro'] else 'não'} |"
        )
    L += [
        "",
        "## Tokens por ciclo de 5 questões (RNF-08)",
        "",
        "| Nível | p50 | p95 | Máx. | Limite | Máx. ≤ limite | Chamadas ao modelo (mediana) | Tokens |",
        "|---:|---:|---:|---:|---:|:---:|---:|---|",
    ]
    for n, v in resumo["por_nivel"].items():
        L.append(
            f"| {n} | {v['tokens_p50']:.0f} | {v['tokens_p95']:.0f} | {v['tokens_max']} | {v['limite_tokens']} | "
            f"{'sim' if v['rnf08_max_dentro'] else 'não'} | {v['chamadas_modelo_mediana']:.0f} | "
            f"{'estimados por palavras' if v['tokens_estimados_por_palavras'] else 'reportados pelo provedor'} |"
        )
    L += [
        "",
        "### Tokens por agente (mediana por prova)",
        "",
        "| Nível | Extrator | Estrategista | Adaptador | Auditor (juiz) |",
        "|---:|---:|---:|---:|---:|",
    ]
    for n, v in resumo["por_nivel"].items():
        pa = v["por_agente"]
        L.append(
            f"| {n} | "
            + " | ".join(f"{pa[a]['tokens_mediana']:.0f}" for a in AGENTES)
            + " |"
        )
    if resumo["sensibilidade_k_estrategista"]:
        n2 = resumo["por_nivel"].get(2) or next(iter(resumo["por_nivel"].values()))
        base_sem_estrat = (
            n2["tokens_p50"] - n2["por_agente"]["estrategista"]["tokens_mediana"]
        )
        L += [
            "",
            "### Alavanca: trechos do RAG no Estrategista (`k`, padrão 5; Nível 2)",
            "",
            "| k | Tokens do Estrategista (5 questões) | Total projetado do ciclo |",
            "|---:|---:|---:|",
        ]
        for item in resumo["sensibilidade_k_estrategista"]:
            total = base_sem_estrat + item["tokens_estrategista"]
            L.append(f"| {item['k']} | {item['tokens_estrategista']} | {total:.0f} |")
    L += [
        "",
        "## Como ler",
        "",
        "- A latência é o tempo de parede da prova inteira (do texto bruto ao payload da Etapa 5), pelo orquestrador da API.",
        (
            "- Os tokens somam **todas** as chamadas ao modelo, inclusive as do juiz do Auditor e as de cada nova "
            "tentativa. O `total_tokens` do orquestrador não conta o juiz; a mediana dele aparece no JSON "
            "(`tokens_orquestrador_sem_juiz_mediana`) para conferência."
        ),
        (
            "- O veredito usa o p95 (RNF-07) e o máximo (RNF-08). Com poucas repetições o p95 é quase o máximo; "
            "o número de repetições está no topo do relatório."
        ),
        "",
        "## Reproduzir",
        "",
        "```bash",
        "PYTHONPATH=backend/src python -m iris.eval.prova_5_questoes --provider ollama --repeticoes 5 --aquecimento 1",
        "IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true PYTHONPATH=backend/src python -m iris.eval.prova_5_questoes --provider anthropic --repeticoes 5",
        "```",
        "",
    ]
    return "\n".join(L)


def salvar(resultado: dict[str, Any], pasta: Path) -> tuple[Path, Path]:
    pasta.mkdir(parents=True, exist_ok=True)
    prov = resultado["resumo"]["provedor"]
    j = pasta / f"{NOME_BASE}_{prov}.json"
    m = pasta / f"{NOME_BASE}_{prov}.md"
    j.write_text(
        json.dumps(resultado, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    m.write_text(markdown(resultado["resumo"]), encoding="utf-8")
    return j, m


def main(argv: Optional[list[str]] = None) -> None:
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument(
        "--provider", default="eco", help="eco | extractive | ollama | anthropic | groq"
    )
    ap.add_argument("--model", default=None)
    ap.add_argument(
        "--niveis", type=int, nargs="+", default=list(NIVEIS_PADRAO), choices=(1, 2, 3)
    )
    ap.add_argument("--repeticoes", type=int, default=5)
    ap.add_argument("--aquecimento", type=int, default=0)
    ap.add_argument("--ambiente", default=None, help='nota livre, ex.: "Apple M5 Pro, energia normal"')
    ap.add_argument("--prova", type=Path, default=PROVA_PADRAO)
    ap.add_argument(
        "--sensibilidade-k",
        action="store_true",
        default=None,
        help="mede o Estrategista com k=5,3,2,1 (com modelo real são 20 chamadas a mais; sem modelo é automático)",
    )
    ap.add_argument("--saida", type=Path, default=RELATORIOS_PADRAO)
    a = ap.parse_args(argv)
    r = medir(
        a.provider,
        a.model,
        tuple(a.niveis),
        a.repeticoes,
        a.aquecimento,
        a.prova,
        None,
        a.sensibilidade_k,
    )
    j, m = salvar(r, a.saida)
    print(markdown(r["resumo"]))
    print(f"\nSalvo em {j} e {m}")


if __name__ == "__main__":
    main()
