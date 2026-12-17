"""Ponto de entrada Backend (FastAPI / HTTP) e Frontend Web da plataforma Íris.

Rotas disponíveis:
- `GET  /`                    -> Playground RAG & Auditoria (Métricas, Catálogo #39, Consulta Ao Vivo e Ferramentas)
- `GET  /api/v1/health`       -> Status operacional, conectividade LLM/pgvector e trava Zero-Database
- `GET  /api/v1/catalog`      -> Catálogo modular de características funcionais do TDAH (#39)
- `GET  /api/v1/eval/metrics` -> Cálculo das 12 métricas do RAG + consultas com textos e vereditos completos
- `POST /api/v1/rag/build`    -> Verifica / recria a base de chunks do RAG a partir dos documentos
- `POST /api/v1/rag/search`   -> Busca de evidências científicas filtrada por característica/barreira
- `POST /api/v1/rag/answer`   -> Geração de resposta fundamentada ao vivo (Ollama / Groq / Extractive) + textos + telemetria
"""
from __future__ import annotations

import json
import os
import re
import socket
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from iris import __version__
from iris.config import (
    RAG_PACOTE_DIR,
    get_settings,
    is_production_env,
    validate_zero_database_configuration,
)
from iris.security.operational_logger import (
    configure_zero_pii_logging,
    log_http_operational_event,
    summarize_operational_metrics,
    trace_context,
)

PLAYGROUND_HTML_PATH = Path(__file__).resolve().parent / "static" / "playground.html"
# Símbolo da Íris, o mesmo do front (frontend/public/favicon.png): ícone da aba do navegador e marca do menu do painel
ICONE_IRIS_PATH = Path(__file__).resolve().parents[3] / "frontend" / "public" / "favicon.png"

# O gerador do pacote RAG (gerar.py) lê RAG_LLM e RAG_LLM_MODELO do ambiente do processo no momento da
# geração. A rota de resposta ao vivo ajusta essas variáveis por requisição; a trava impede que duas
# requisições simultâneas troquem o provedor uma da outra ou restaurem um valor alheio.
_RAG_LLM_LOCK = threading.Lock()


def _load_playground_html() -> str:
    """Lê o template estático do Playground RAG servido na rota raiz `/`."""
    return PLAYGROUND_HTML_PATH.read_text(encoding="utf-8")


def _is_local_pg_host(host: str) -> bool:
    """Identifica hosts locais/Docker para manter o healthcheck TCP rápido sem falhar em nuvem."""
    return host.strip().lower() in {"127.0.0.1", "localhost", "::1", "pgvector", "postgres", "db"}


def _pg_health_timeout_seconds(host: str) -> float:
    """Timeout TCP do healthcheck do pgvector (0,25s local; 2,0s nuvem; ajustável via IRIS_PG_HEALTH_TIMEOUT)."""
    raw = os.environ.get("IRIS_PG_HEALTH_TIMEOUT", "").strip()
    if raw:
        try:
            parsed = float(raw)
            if parsed > 0:
                return parsed
        except ValueError:
            pass
    return 0.25 if _is_local_pg_host(host) else 2.0


def _is_pgvector_online(dsn: str) -> bool:
    """Verifica rapidamente via TCP se o PostgreSQL/pgvector está acessível sem bloquear o healthcheck."""
    try:
        parsed = urlparse(dsn)
        host = parsed.hostname or "127.0.0.1"
        port = parsed.port or 5432
        timeout_s = _pg_health_timeout_seconds(host)
        with socket.create_connection((host, port), timeout=timeout_s):
            return True
    except OSError:
        return False


def _count_local_chunks() -> int:
    """Conta os trechos atualmente indexados em `chunks.jsonl` sem carregar todo o índice BM25."""
    chunks_path = RAG_PACOTE_DIR / "chunks.jsonl"
    if not chunks_path.exists():
        return 0
    try:
        with chunks_path.open("r", encoding="utf-8") as fh:
            return sum(1 for ln in fh if ln.strip())
    except OSError:
        return 0


def _resolve_active_model(client: Any, fallback_model: str) -> str:
    """Resolve o modelo efetivamente disponível no provedor ativo (ex.: `llama3:latest`)."""
    primary = getattr(client, "_primary", None)
    resolve_fn = getattr(primary, "_resolve_model", None)
    if callable(resolve_fn):
        try:
            resolved = resolve_fn()
            if resolved:
                return str(resolved)
        except Exception:
            pass
    return str(getattr(primary, "model", None) or fallback_model)


def _check_dense_rag_dependencies() -> tuple[bool, list[str]]:
    """Verifica rapidamente se os pacotes do grupo `rag` (`torch`, `sentence_transformers`, `psycopg`, `pgvector`) estão instalados."""
    import importlib.util

    faltando = [
        pkg
        for pkg in ("torch", "sentence_transformers", "psycopg", "pgvector")
        if importlib.util.find_spec(pkg) is None
    ]
    return len(faltando) == 0, faltando


def get_health_status() -> dict[str, Any]:
    """Retorna o status operacional e guardrails arquiteturais do serviço."""
    settings = get_settings()
    active_model = settings.llm_model
    try:
        from iris.core.llm_client import external_adaptation_allowed, get_llm_client

        client = get_llm_client()
        llm_info = client.status()
        if llm_info.get("primary_available"):
            active_model = _resolve_active_model(client, settings.llm_model)
        external_allowed = external_adaptation_allowed()
    except Exception:
        from iris.core.llm_client import external_adaptation_allowed

        llm_info = {"ollama_online": False}
        external_allowed = external_adaptation_allowed()

    vector_online = _is_pgvector_online(settings.rag_pg_dsn) if settings.rag_banco == "pgvector" else False
    vector_deps_ready, vector_deps_missing = _check_dense_rag_dependencies()
    available_methods = (
        ["bm25", "qwen3+rerank50", "hibrido"] if (vector_online and vector_deps_ready) else ["bm25"]
    )
    sonnet_ready = bool((settings.anthropic_api_key or "").strip())

    return {
        "status": "ok",
        "service": "iris-pedagogical-adapter",
        "version": __version__,
        "environment": settings.env,
        "zero_student_database": settings.zero_student_database,
        "stateless_for_students": settings.stateless_for_students,
        "stateless_mode": settings.stateless_mode,
        "allowed_persistent_stores": list(settings.allowed_persistent_stores),
        "google_oauth_enabled": bool(settings.google_client_id.strip() and settings.google_client_secret.strip()),
        "llm_provider": settings.llm_provider,
        "llm_model": active_model,
        "llm_primary_available": bool(llm_info.get("primary_available", False)),
        "ollama_online": llm_info.get("ollama_online", False),
        "ollama_models": llm_info.get("ollama_installed_models", []),
        "rag_backend": settings.rag_banco,
        "vector_db_online": vector_online,
        "vector_deps_ready": vector_deps_ready,
        "vector_deps_missing": vector_deps_missing,
        "available_search_methods": available_methods,
        "sonnet_judge_ready": sonnet_ready,
        "sonnet_judge_model": settings.judge_model,
        "external_adaptation_allowed": external_allowed,
        "total_chunks": _count_local_chunks(),
        "quality_panel_requires_admin": is_production_env(settings),
        "quality_panel_readonly": is_production_env(settings),
        "admin_configured": bool(settings.admin_emails),
    }


def _get_header_ci(headers: Any, name: str) -> str | None:
    """Obtém valor de cabeçalho HTTP de forma case-insensitive (FastAPI, stdlib ou dict)."""
    if headers is None:
        return None
    target = name.lower()
    if hasattr(headers, "items"):
        for k, v in headers.items():
            if str(k).lower() == target:
                return str(v) if v is not None else None
    get_fn = getattr(headers, "get", None)
    if callable(get_fn):
        val = get_fn(name) or get_fn(target)
        return str(val) if val is not None else None
    return None


def _avaliar_acesso_painel(
    caminho: str,
    metodo: str,
    endereco: str | None,
    headers: Any,
    auth_service: Any,
) -> tuple[int, dict[str, Any]] | None:
    """Avalia controle de acesso e modo somente leitura do painel de qualidade.

    Retorna ``None`` quando permitido ou ``(status_code, payload_json)`` quando bloqueado.
    """
    if metodo.strip().upper() == "OPTIONS":
        return None

    from iris.auth.service import AuthError
    from iris.eval.verificacoes_qualidade import (
        MENSAGEM_SO_LOCAL,
        MENSAGEM_SOMENTE_LEITURA_PRODUCAO,
        caminho_painel_producao,
        caminho_protegido,
        caminho_somente_leitura_producao,
        pedido_local,
    )
    from iris.storage.database import DatabaseUnavailableError

    cfg = getattr(auth_service, "settings", None) or get_settings()
    prod = is_production_env(cfg)
    protegido = caminho_painel_producao(caminho) if prod else caminho_protegido(caminho)
    if not protegido:
        return None

    auth_header = _get_header_ci(headers, "authorization")

    if not prod:
        if pedido_local(endereco, headers):
            return None
        if auth_header:
            try:
                auth_service.authenticate_admin_bearer(auth_header)
                return None
            except AuthError as exc:
                return exc.status_code, exc.to_dict()
            except DatabaseUnavailableError as exc:
                return 503, {"status": "error", "code": exc.code, "detail": str(exc)}
        return 403, {"detail": MENSAGEM_SO_LOCAL}

    try:
        auth_service.authenticate_admin_bearer(auth_header)
    except AuthError as exc:
        return exc.status_code, exc.to_dict()
    except DatabaseUnavailableError as exc:
        return 503, {"status": "error", "code": exc.code, "detail": str(exc)}

    if caminho_somente_leitura_producao(caminho, metodo):
        return 403, {
            "status": "error",
            "code": "PRODUCTION_READ_ONLY",
            "detail": MENSAGEM_SOMENTE_LEITURA_PRODUCAO,
        }

    return None


FRONTEND_HTML = _load_playground_html()


def _handle_catalog() -> dict[str, Any]:
    from iris.config import CATALOGS_DIR
    from iris.schemas.catalog import load_catalog_file

    return load_catalog_file(CATALOGS_DIR / "tdah_caracteristicas_funcionais.json").to_dict()


def _handle_rag_build() -> dict[str, Any]:
    from iris.rag.bridge import garantir_chunks_locais, listar_barreiras_rag, obter_trechos_base

    caminho = garantir_chunks_locais(verbose=False)
    chunks = obter_trechos_base()
    return {
        "status": "ok",
        "chunks_path": str(caminho),
        "total_chunks": len(chunks),
        "barreiras": listar_barreiras_rag(),
    }


def _validar_metodo(metodo: str) -> None:
    """Método fora da lista é erro de quem chamou (resposta 422), e não motivo para cair na busca por palavras."""
    from iris.rag.bridge import carregar_modulos_rag

    carregar_modulos_rag()[1].validar_metodo(metodo)


def _handle_rag_search(body: dict[str, Any]) -> dict[str, Any]:
    from iris.rag.bridge import (
        buscar_evidencias_com_meta,
        buscar_por_caracteristica_atomica,
        normalizar_trecho_ui,
        obter_trechos_base,
    )

    id_carac = body.get("id_caracteristica")
    nivel = int(body.get("nivel", 2))
    pergunta = body.get("pergunta", "")
    metodo = body.get("metodo") or "bm25"
    _validar_metodo(metodo)
    k = int(body.get("k", 5))
    chunks_map = {c["chunk_id"]: c for c in obter_trechos_base()}

    if id_carac:
        res = buscar_por_caracteristica_atomica(
            id_caracteristica=id_carac,
            nivel=nivel,
            pergunta_adicional=pergunta,
            metodo=metodo,
            k=k,
        )
        res["trechos_recuperados"] = [
            normalizar_trecho_ui(
                t,
                ref=f"T{idx}",
                chunk_meta=chunks_map.get(t.get("chunk_id", ""), {}),
                status_gabarito="Filtrado por Barreira",
            )
            for idx, t in enumerate(res.get("trechos_rag", []), start=1)
        ]
        return res

    busca = buscar_evidencias_com_meta(pergunta=pergunta, metodo=metodo, k=k)
    trechos = busca["trechos"]
    return {
        "pergunta": pergunta,
        "metodo_solicitado": busca["metodo_solicitado"],
        "metodo_efetivo": busca["metodo_efetivo"],
        "fallback_aplicado": busca["fallback_aplicado"],
        "fallback_motivo": busca.get("fallback_motivo"),
        "trechos_rag": trechos,
        "trechos_recuperados": [
            normalizar_trecho_ui(
                t,
                ref=f"T{idx}",
                chunk_meta=chunks_map.get(t.get("chunk_id", ""), {}),
                status_gabarito=f"Score: {t.get('score', 0):.3f}",
            )
            for idx, t in enumerate(trechos, start=1)
        ],
    }


def _handle_rag_answer(body: dict[str, Any]) -> dict[str, Any]:
    from iris.core.llm_client import get_llm_client
    from iris.eval.rag_metrics import calcular_similaridade_semantica, verificar_sustentacao_frase_no_trecho
    from iris.rag.bridge import (
        buscar_evidencias,
        normalizar_trecho_ui,
        obter_trechos_base,
        responder_fundamentado,
    )

    pergunta = body.get("pergunta", "")
    metodo_solicitado = body.get("metodo") or "bm25"
    _validar_metodo(metodo_solicitado)
    k = int(body["k"]) if body.get("k") else None   # sem k no pedido, o gerador escolhe (20 com a API, 5 local)
    client = get_llm_client(allow_fallback_to_extractive=True)
    status_llm = client.status()
    modelo_resolvido = (
        _resolve_active_model(client, get_settings().llm_model)
        if status_llm["primary_available"]
        else "deterministic-bm25-extractive"
    )

    llm_fallback_aplicado = False
    llm_erro: str | None = None
    with _RAG_LLM_LOCK:
        old_rag_llm = os.environ.get("RAG_LLM")
        old_rag_modelo = os.environ.get("RAG_LLM_MODELO")
        try:
            if status_llm["primary_available"]:
                os.environ["RAG_LLM"] = status_llm["configured_provider"]
                os.environ["RAG_LLM_MODELO"] = modelo_resolvido
                try:
                    res = responder_fundamentado(pergunta=pergunta, metodo=metodo_solicitado, k=k)
                except Exception as exc:
                    llm_fallback_aplicado = True
                    llm_erro = str(exc)
                    os.environ["RAG_LLM"] = "extractive"
                    os.environ["RAG_LLM_MODELO"] = "deterministic-bm25-extractive"
                    res = responder_fundamentado(pergunta=pergunta, metodo=metodo_solicitado, k=k)
            else:
                llm_fallback_aplicado = status_llm["configured_provider"] != "extractive"
                os.environ["RAG_LLM"] = "extractive"
                os.environ["RAG_LLM_MODELO"] = "deterministic-bm25-extractive"
                res = responder_fundamentado(pergunta=pergunta, metodo=metodo_solicitado, k=k)
        finally:
            if old_rag_llm is None:
                os.environ.pop("RAG_LLM", None)
            else:
                os.environ["RAG_LLM"] = old_rag_llm
            if old_rag_modelo is None:
                os.environ.pop("RAG_LLM_MODELO", None)
            else:
                os.environ["RAG_LLM_MODELO"] = old_rag_modelo

    metodo_efetivo = res.get("metodo", metodo_solicitado)
    trechos = res.get("trechos_entregues") or buscar_evidencias(pergunta=pergunta, metodo=metodo_efetivo, k=k or 5)
    resposta_texto = res.get("resposta", "")

    # Calcula a fidelidade lexical frase a frase em tempo real
    frases = [f.strip() for f in re.split(r"(?<=[.!?])\s+", resposta_texto.strip()) if len(f.split()) >= 4]
    pontos = 0.0
    for f in frases:
        nums = [int(n) for n in re.findall(r"\[T(\d+)\]", f) if 1 <= int(n) <= len(trechos)]
        textos_cit = [trechos[n - 1].get("trecho", "") for n in nums]
        ver = verificar_sustentacao_frase_no_trecho(f, textos_cit)
        if ver == "apoiada":
            pontos += 1.0
        elif ver == "parcial":
            pontos += 0.5
    fidelidade = round(pontos / max(len(frases), 1), 3) if frases else 1.0
    relevancia = round(min(1.0, calcular_similaridade_semantica(pergunta, resposta_texto) * 1.8), 3)

    from iris.eval.sonnet_judge import julgar_resposta_sonnet, sonnet_judge_status

    avaliador_solicitado = str(body.get("avaliador_geracao") or "auto").strip().lower()
    sonnet_ready = sonnet_judge_status()["ready"]
    usar_sonnet = (
        avaliador_solicitado == "sonnet" or (avaliador_solicitado == "auto" and sonnet_ready)
    ) and not res.get("motivo_abstencao")
    juiz_sonnet_detalhe: dict[str, Any] | None = None
    juiz_sonnet_erro: str | None = None
    fidelidade_sonnet: float | None = None
    relevancia_sonnet: float | None = None
    avaliador_fidelidade = "lexico_local"

    if usar_sonnet:
        try:
            ver_sonnet = julgar_resposta_sonnet(
                pergunta=pergunta,
                trechos=trechos,
                resposta=resposta_texto,
            )
            juiz_sonnet_detalhe = ver_sonnet
            fidelidade_sonnet = ver_sonnet["fidelidade_sonnet"]
            relevancia_sonnet = ver_sonnet["relevancia_sonnet"]
            avaliador_fidelidade = "claude_sonnet"
        except Exception as exc:  # noqa: BLE001
            juiz_sonnet_erro = str(exc)

    fid_exibicao = fidelidade_sonnet if fidelidade_sonnet is not None else fidelidade
    rel_exibicao = relevancia_sonnet if relevancia_sonnet is not None else relevancia
    rotulo_juiz = "Sonnet v2" if avaliador_fidelidade == "claude_sonnet" else "Léxico"

    conf = res.get("conferencia", {})
    citacoes_inv = len(conf.get("citacoes_invalidas", []))
    frases_sem_cit = len(conf.get("frases_sem_citacao", []))

    res["juiz_sonnet"] = juiz_sonnet_detalhe
    res["fidelidade_frase"] = (
        f"{fid_exibicao:.2f} ({rotulo_juiz} | Relevância: {rel_exibicao:.2f} | LLM: {res.get('llm')})"
    )
    res["telemetria_consulta"] = {
        "metodo_solicitado": metodo_solicitado,
        "metodo_efetivo": metodo_efetivo,
        "fallback_aplicado": metodo_efetivo != metodo_solicitado,
        "fallback_motivo": res.get("fallback_motivo"),
        "llm": res.get("llm"),
        "llm_fallback_aplicado": llm_fallback_aplicado,
        "llm_erro": llm_erro,
        "segundos_busca": res.get("segundos_busca", 0),
        "segundos_total": res.get("segundos_total", 0),
        "avaliador_fidelidade": avaliador_fidelidade,
        "fidelidade_efetiva": fid_exibicao,
        "relevancia_efetiva": rel_exibicao,
        "fidelidade_sonnet": fidelidade_sonnet,
        "relevancia_sonnet": relevancia_sonnet,
        "juiz_sonnet_erro": juiz_sonnet_erro,
        "fidelidade_lexica": fidelidade,
        "relevancia_lexica": relevancia,
        "citacoes_invalidas": citacoes_inv,
        "frases_sem_citacao": frases_sem_cit,
        "absteve": bool(conf.get("absteve", False)),
        "rerank_top1_score": res.get("rerank_top1_score"),
        "limiar_recusa_rerank": res.get("limiar_recusa_rerank"),
        "motivo_abstencao": res.get("motivo_abstencao"),
        "citou_trecho_com_aviso": conf.get("citou_trecho_com_aviso", []),
    }

    chunks_map = {c["chunk_id"]: c for c in obter_trechos_base()}
    res["trechos_recuperados"] = [
        normalizar_trecho_ui(
            t,
            ref=f"T{idx}",
            chunk_meta=chunks_map.get(t.get("chunk_id", ""), {}),
            status_gabarito=f"Score: {t.get('score', 0):.3f}",
        )
        for idx, t in enumerate(trechos, start=1)
    ]
    return res


def _handle_eval_metrics(
    gerador: str = "haiku",
    limite: int = 7,
    tipo: str | None = None,
    barreira: str | None = None,
) -> dict[str, Any]:
    from iris.eval.rag_metrics import (
        avaliar_pipeline_registrado,
        obter_consultas_com_textos_e_metricas,
        obter_opcoes_filtro_gabarito,
    )

    dados = avaliar_pipeline_registrado(gerador=gerador)
    dados["consultas_com_textos"] = obter_consultas_com_textos_e_metricas(
        gerador=gerador,
        limite=limite,
        tipo=tipo,
        barreira=barreira,
    )
    dados["filtros_gabarito"] = obter_opcoes_filtro_gabarito()

    outro_gerador = "opus" if gerador == "haiku" else "haiku"
    dados_outro = avaliar_pipeline_registrado(gerador=outro_gerador)
    dados["comparativo_geradores"] = {
        gerador: {
            "iris": dados["metricas_relatorio_iris"],
            "notas_0_a_10": dados["notas_0_a_10"],
        },
        outro_gerador: {
            "iris": dados_outro["metricas_relatorio_iris"],
            "notas_0_a_10": dados_outro["notas_0_a_10"],
        },
    }
    return dados


def _handle_extractor_analytics(
    disciplina: str | None = None,
    faixa_etaria: str | None = None,
    ano_escolar: str | None = None,
    tema: str | None = None,
    comando_conjugado: bool | None = None,
    provider: str | None = None,
    model: str | None = None,
) -> dict[str, Any]:
    from iris.eval.extractor_analytics import carregar_telemetria, gerar_analytics

    registros = carregar_telemetria()
    return gerar_analytics(
        registros,
        disciplina=disciplina,
        faixa_etaria=faixa_etaria,
        ano_escolar=ano_escolar,
        tema=tema,
        comando_conjugado=comando_conjugado,
        provider=provider,
        model=model,
    )


def _handle_benchmark_escolar_list(
    disciplina: str | None = None,
    ano_escolar: str | None = None,
    faixa_etaria: str | None = None,
    id_caracteristica_alvo: str | None = None,
    operacao_cognitiva: str | None = None,
    porte_texto: str | None = None,
    apenas_oficiais: bool = False,
    q: str | None = None,
    limite: int = 0,
) -> dict[str, Any]:
    from iris.eval.rag_escolar_benchmark import listar_questoes_escolares

    return listar_questoes_escolares(
        disciplina=disciplina,
        ano_escolar=ano_escolar,
        faixa_etaria=faixa_etaria,
        id_caracteristica_alvo=id_caracteristica_alvo,
        operacao_cognitiva=operacao_cognitiva,
        porte_texto=porte_texto,
        apenas_oficiais=apenas_oficiais,
        q=q,
        limite=limite,
    )


def _handle_benchmark_escolar_curar() -> dict[str, Any]:
    from iris.eval.rag_escolar_benchmark import curar_dataset_escolar

    return curar_dataset_escolar(salvar=True)


def _handle_rag_test_question(body: dict[str, Any]) -> dict[str, Any]:
    from iris.eval.rag_escolar_benchmark import avaliar_questao_no_rag, buscar_questao_curada_por_id

    question_id = str(body.get("question_id") or "").strip()
    if not question_id:
        raise ValueError("Informe 'question_id' para testar uma questão escolar no RAG.")
    item = buscar_questao_curada_por_id(question_id)
    return avaliar_questao_no_rag(
        item,
        nivel=int(body.get("nivel", 2)),
        metodo=body.get("metodo") or "bm25",
        k=int(body.get("k", 5)),
        estrategia_query=str(body.get("estrategia_query") or "contexto_pedagogico"),
        gerar_resposta=bool(body.get("gerar_resposta", False)),
        avaliador_geracao=str(body.get("avaliador_geracao") or "auto"),
    )


_RAG_ESCOLAR_LOCK = threading.Lock()
_RAG_ESCOLAR_PROGRESSO: dict[str, Any] = {
    "running": False,
    "atual": 0,
    "total": 0,
    "questao_atual": None,
    "etapa": "idle",
    "inicio_utc": None,
    "inicio_monotonic": None,
    "log_linhas": [],
    "resumo_parcial": None,
}


def _handle_rag_escolar_progress() -> dict[str, Any]:
    """Retorna o estado atual de execução do benchmark RAG escolar para polling na UI."""
    with _RAG_ESCOLAR_LOCK:
        inicio_mono = _RAG_ESCOLAR_PROGRESSO.get("inicio_monotonic")
        tempo_decorrido = round(time.monotonic() - inicio_mono, 1) if inicio_mono is not None else 0.0
        return {
            "running": bool(_RAG_ESCOLAR_PROGRESSO.get("running", False)),
            "atual": int(_RAG_ESCOLAR_PROGRESSO.get("atual", 0)),
            "total": int(_RAG_ESCOLAR_PROGRESSO.get("total", 0)),
            "questao_atual": _RAG_ESCOLAR_PROGRESSO.get("questao_atual"),
            "etapa": str(_RAG_ESCOLAR_PROGRESSO.get("etapa") or "idle"),
            "inicio_utc": _RAG_ESCOLAR_PROGRESSO.get("inicio_utc"),
            "tempo_decorrido_s": tempo_decorrido,
            "log_linhas": list(_RAG_ESCOLAR_PROGRESSO.get("log_linhas") or []),
            "resumo_parcial": _RAG_ESCOLAR_PROGRESSO.get("resumo_parcial"),
        }


def _handle_rag_escolar_run(body: dict[str, Any]) -> dict[str, Any]:
    from iris.eval.rag_escolar_benchmark import executar_benchmark_rag_escolar

    limite_raw = body.get("limite")
    limite = int(limite_raw) if limite_raw not in (None, "", 0, "0") else None

    with _RAG_ESCOLAR_LOCK:
        _RAG_ESCOLAR_PROGRESSO.update(
            {
                "running": True,
                "atual": 0,
                "total": 0,
                "questao_atual": None,
                "etapa": "iniciando",
                "inicio_utc": datetime.now(timezone.utc).isoformat(),
                "inicio_monotonic": time.monotonic(),
                "log_linhas": [],
                "resumo_parcial": None,
            }
        )

    def _on_log(msg: str) -> None:
        print(msg, flush=True)
        with _RAG_ESCOLAR_LOCK:
            linhas = _RAG_ESCOLAR_PROGRESSO["log_linhas"]
            linhas.append(msg)
            if len(linhas) > 50:
                del linhas[:-50]

    def _on_step(step: dict[str, Any]) -> None:
        with _RAG_ESCOLAR_LOCK:
            _RAG_ESCOLAR_PROGRESSO["atual"] = int(step.get("atual", 0))
            _RAG_ESCOLAR_PROGRESSO["total"] = int(step.get("total", 0))
            _RAG_ESCOLAR_PROGRESSO["questao_atual"] = step.get("questao_atual")
            _RAG_ESCOLAR_PROGRESSO["etapa"] = str(step.get("etapa") or "processando")
            if step.get("resumo_parcial") is not None:
                _RAG_ESCOLAR_PROGRESSO["resumo_parcial"] = step["resumo_parcial"]

    try:
        return executar_benchmark_rag_escolar(
            metodo=body.get("metodo") or "bm25",
            nivel=int(body.get("nivel", 2)),
            k=int(body.get("k", 5)),
            estrategia_query=str(body.get("estrategia_query") or "contexto_pedagogico"),
            gerar_resposta=bool(body.get("gerar_resposta", False)),
            avaliador_geracao=str(body.get("avaliador_geracao") or "auto"),
            disciplina=body.get("disciplina") or None,
            ano_escolar=body.get("ano_escolar") or None,
            faixa_etaria=body.get("faixa_etaria") or None,
            id_caracteristica_alvo=body.get("id_caracteristica_alvo") or None,
            operacao_cognitiva=body.get("operacao_cognitiva") or None,
            porte_texto=body.get("porte_texto") or None,
            apenas_oficiais=bool(body.get("apenas_oficiais", False)),
            limite=limite,
            salvar=True,
            progresso=_on_log,
            on_step=_on_step,
        )
    finally:
        with _RAG_ESCOLAR_LOCK:
            _RAG_ESCOLAR_PROGRESSO["running"] = False
            _RAG_ESCOLAR_PROGRESSO["etapa"] = "concluido"


def _handle_rag_escolar_baseline(body: dict[str, Any]) -> dict[str, Any]:
    """Promove uma rodada a linha de base (`run_id`) ou remove a linha de base (`run_id` vazio)."""
    from iris.eval.rag_escolar_benchmark import definir_linha_de_base

    run_id = str(body.get("run_id") or "").strip()
    return definir_linha_de_base(run_id or None)


def _handle_arquitetura_langgraph() -> dict[str, Any]:
    """Grafo dos agentes escrito com LangGraph e os cenários rodados sem modelo (dependência opcional)."""
    from iris.eval.arquitetura_langgraph import obter_arquitetura

    return obter_arquitetura()


def _handle_arquitetura_executar(body: dict[str, Any]) -> dict[str, Any]:
    """Roda o grafo dos agentes com o texto colado (provedor sem modelo) até a primeira pausa de revisão."""
    from iris.eval.arquitetura_langgraph import iniciar_execucao

    return iniciar_execucao(str(body.get("texto") or ""), nivel=int(body.get("nivel") or 2))


def _handle_arquitetura_retomar(body: dict[str, Any]) -> dict[str, Any]:
    """Entrega a decisão da professora à pausa e segue até a próxima pausa ou o fim."""
    from iris.eval.arquitetura_langgraph import retomar_execucao

    return retomar_execucao(
        str(body.get("thread_id") or ""), str(body.get("decisao") or ""), body.get("texto_editado")
    )


def _handle_mapa_codigo() -> dict[str, Any]:
    """Mapa do código: módulos lidos com `ast` e, se o arquivo existir, funções do grafo próprio (ast e networkx)."""
    from iris.eval.mapa_codigo import obter_mapa_codigo

    return obter_mapa_codigo()


def _handle_verificacoes() -> dict[str, Any]:
    """Abas das verificações de qualidade e se a página dele já foi gerada (o menu do playground é montado com isto)."""
    from iris.eval.verificacoes_qualidade import descrever

    return descrever()


def _handle_verificacoes_gerar() -> dict[str, Any]:
    """Gera de novo a página das verificações de qualidade a partir dos arquivos gravados (sem modelo, sem rede)."""
    from iris.eval.verificacoes_qualidade import gerar_pagina

    return gerar_pagina()


def _handle_verificacoes_medir() -> dict[str, Any]:
    """Roda as verificações de qualidade sem modelo contra o código atual e gera a página (alguns minutos)."""
    from iris.eval.verificacoes_qualidade import medir_de_novo

    return medir_de_novo()


def _handle_avaliacao_proxima(avaliador: str) -> dict[str, Any]:
    """A próxima frase para a pessoa avaliar, às cegas (sem o voto dos juízes)."""
    from iris.eval.avaliacao_humana import proxima

    return proxima(avaliador)


def _handle_avaliacao_rotulo(body: dict[str, Any]) -> dict[str, Any]:
    """Grava o rótulo da pessoa no fim do arquivo e devolve a próxima frase."""
    from iris.eval.avaliacao_humana import registrar

    return registrar(str(body.get("uid") or ""), str(body.get("rotulo") or ""), str(body.get("avaliador") or ""),
                     str(body.get("motivo") or ""))


def _handle_avaliacao_resumo() -> dict[str, Any]:
    """Concordância de cada juiz com as pessoas (aparece a partir de 20 frases avaliadas)."""
    from iris.eval.avaliacao_humana import resumo

    return resumo()


def _handle_avaliacao_adaptacao_proxima(avaliador: str) -> dict[str, Any]:
    """A próxima adaptação para a pessoa avaliar, às cegas (sem quem escreveu e sem o veredito do juiz). Issue #108."""
    from iris.eval.avaliacao_humana import proxima_adaptacao

    return proxima_adaptacao(avaliador)


def _handle_avaliacao_adaptacao_rotulo(body: dict[str, Any]) -> dict[str, Any]:
    """Grava as três respostas da pessoa no fim do arquivo e devolve a próxima adaptação."""
    from iris.eval.avaliacao_humana import registrar_adaptacao

    return registrar_adaptacao(str(body.get("uid") or ""), body.get("respostas") or {}, str(body.get("avaliador") or ""),
                               str(body.get("motivo") or ""))


def _handle_avaliacao_adaptacao_resumo() -> dict[str, Any]:
    """Concordância do juiz das adaptações com as pessoas (aparece a partir de 20 adaptações avaliadas)."""
    from iris.eval.avaliacao_humana import resumo_adaptacoes

    return resumo_adaptacoes()


def _handle_ataque_pii_run() -> dict[str, Any]:
    """Roda o ataque de dado pessoal contra o removedor `sanitize_pii` (sem modelo, valores fictícios)."""
    from iris.eval.ataque_pii import executar_ataque_pii

    return executar_ataque_pii()


def _handle_ataque_pii() -> dict[str, Any]:
    from iris.eval.ataque_pii import obter_ataque_pii

    return obter_ataque_pii()


def _handle_rag_escolar_repetir(body: dict[str, Any]) -> dict[str, Any]:
    """Roda de novo uma rodada registrada (sem gravar) e conta em quantas questões deu igual.

    Usa o mesmo acompanhamento de progresso da bateria, para a tela mostrar a barra durante a repetição.
    """
    from iris.eval.rag_escolar_benchmark import repetir_rodada_rag_escolar

    with _RAG_ESCOLAR_LOCK:
        _RAG_ESCOLAR_PROGRESSO.update(
            {
                "running": True,
                "atual": 0,
                "total": 0,
                "questao_atual": None,
                "etapa": "repetindo a rodada",
                "inicio_utc": datetime.now(timezone.utc).isoformat(),
                "inicio_monotonic": time.monotonic(),
                "log_linhas": [],
                "resumo_parcial": None,
            }
        )

    def _on_step(step: dict[str, Any]) -> None:
        with _RAG_ESCOLAR_LOCK:
            _RAG_ESCOLAR_PROGRESSO["atual"] = int(step.get("atual", 0))
            _RAG_ESCOLAR_PROGRESSO["total"] = int(step.get("total", 0))
            _RAG_ESCOLAR_PROGRESSO["questao_atual"] = step.get("questao_atual")
            _RAG_ESCOLAR_PROGRESSO["etapa"] = "repetindo a rodada"

    try:
        return repetir_rodada_rag_escolar(str(body.get("run_id") or "").strip() or None, on_step=_on_step)
    finally:
        with _RAG_ESCOLAR_LOCK:
            _RAG_ESCOLAR_PROGRESSO["running"] = False
            _RAG_ESCOLAR_PROGRESSO["etapa"] = "concluido"


def _handle_rag_escolar_recusa_run(body: dict[str, Any]) -> dict[str, Any]:
    """Roda o teste de recusa: perguntas que a base não responde, contando em quantas o RAG recusou."""
    from iris.eval.rag_escolar_benchmark import executar_teste_de_recusa

    return executar_teste_de_recusa(metodo=str(body.get("metodo") or "").strip() or None, k=int(body.get("k") or 5))


def _handle_rag_escolar_recusa() -> dict[str, Any]:
    from iris.eval.rag_escolar_benchmark import obter_teste_de_recusa

    return obter_teste_de_recusa()


def _handle_rag_escolar_analytics(
    run_id: str | None = None,
    disciplina: str | None = None,
    ano_escolar: str | None = None,
    faixa_etaria: str | None = None,
    id_caracteristica_alvo: str | None = None,
    operacao_cognitiva: str | None = None,
    porte_texto: str | None = None,
) -> dict[str, Any]:
    from iris.eval.rag_escolar_benchmark import obter_analytics_rag_escolar

    return obter_analytics_rag_escolar(
        run_id=run_id,
        disciplina=disciplina,
        ano_escolar=ano_escolar,
        faixa_etaria=faixa_etaria,
        id_caracteristica_alvo=id_caracteristica_alvo,
        operacao_cognitiva=operacao_cognitiva,
        porte_texto=porte_texto,
    )


def _handle_rag_funnel(metodo: str = "auto", refresh: bool = False) -> dict[str, Any]:
    from iris.eval.rag_funnel import executar_funil_rag

    return executar_funil_rag(metodo=metodo, incluir_fora_da_base=False, usar_cache=not refresh)


def _handle_ops_summary() -> dict[str, Any]:
    return summarize_operational_metrics()


def avisar_saude_da_busca() -> dict[str, Any]:
    """Confere, ao ligar o servidor, se a busca por vetores está disponível e avisa no log se não estiver. Sem isso a
    busca cai na reserva por palavras em toda consulta, sem ninguém saber (aconteceu em 15/11/2026)."""
    import logging

    saude = get_health_status()
    if saude.get("rag_backend") == "pgvector" and "bm25" == ",".join(saude.get("available_search_methods", [])):
        motivos = []
        if not saude.get("vector_db_online"):
            motivos.append("banco pgvector fora do ar")
        if saude.get("vector_deps_missing"):
            motivos.append("pacotes ausentes: " + ", ".join(saude["vector_deps_missing"]))
        logging.getLogger(__name__).warning(
            "Busca por vetores indisponível (%s): toda consulta usará a busca por palavras (bm25), em modo reduzido.",
            "; ".join(motivos) or "motivo não identificado",
        )
    return saude


def _build_cors_origins() -> list[str]:
    """Combina origens locais padrão com `IRIS_FRONTEND_URL` e `IRIS_CORS_ORIGINS` para deploy."""
    origins: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]
    candidates: list[str] = []
    frontend_url = (get_settings().frontend_url or "").strip()
    if frontend_url:
        candidates.append(frontend_url)
    extra_cors = os.environ.get("IRIS_CORS_ORIGINS", "")
    if extra_cors.strip():
        candidates.extend(item.strip() for item in extra_cors.split(",") if item.strip())

    for raw in candidates:
        cleaned = raw.rstrip("/")
        if cleaned.startswith(("http://", "https://")) and cleaned not in origins:
            origins.append(cleaned)
    return origins


def _get_cors_origin_regex() -> str | None:
    """Regex opcional de origens CORS (ex.: previews da Vercel) configurada via `IRIS_CORS_ORIGIN_REGEX`."""
    raw = os.environ.get("IRIS_CORS_ORIGIN_REGEX", "").strip()
    return raw or None


def create_app() -> Any:
    """Cria e configura a aplicação FastAPI stateless (com rotas de API, Materiais e Frontend Web)."""
    from fastapi import Body, FastAPI, Query, Request
    from fastapi.middleware.cors import CORSMiddleware
    from fastapi.responses import HTMLResponse

    validate_zero_database_configuration(get_settings())
    configure_zero_pii_logging()
    avisar_saude_da_busca()

    app = FastAPI(
        title="Íris — Adaptação Inteligente de Materiais Pedagógicos",
        description=(
            "Plataforma copiloto docente para adaptação cirúrgica de materiais didáticos "
            "baseada em evidências (DUA/MEC) e arquitetura Zero-Database (LGPD)."
        ),
        version=__version__,
    )

    @app.middleware("http")
    async def enforce_stateless_privacy_headers(request: Request, call_next: Any) -> Any:
        """Garante operação 100% stateless sem retenção em cache HTTP ou cookies de sessão (RNF-01)."""
        t0 = time.perf_counter()
        status_code = 500
        response: Any = None
        incoming_tid = request.headers.get("x-trace-id")
        with trace_context(incoming_tid) as trace_id:
            try:
                response = await call_next(request)
                status_code = int(getattr(response, "status_code", 200))
            finally:
                if request.url.path.startswith("/api/v1/"):
                    if response is not None:
                        if "cache-control" not in response.headers:
                            response.headers["Cache-Control"] = "no-store"
                        response.headers.setdefault("Pragma", "no-cache")
                        response.headers["X-Trace-Id"] = trace_id
                    log_http_operational_event(
                        method=request.method,
                        path=request.url.path,
                        status_code=status_code,
                        latency_s=time.perf_counter() - t0,
                        error_code="INTERNAL_ERROR" if status_code >= 500 else None,
                    )
        return response

    app.add_middleware(
        CORSMiddleware,
        allow_origins=_build_cors_origins(),
        allow_origin_regex=_get_cors_origin_regex(),
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def so_local_para_bancada(request: Any, call_next: Any) -> Any:
        # Em desenvolvimento, rotas restritas exigem computador local ou JWT admin.
        # Em produção (IRIS_ENV=production), todo o painel de qualidade exige JWT de administrador + somente leitura.
        from iris.api.routes.auth import get_auth_service

        auth_provider = app.dependency_overrides.get(get_auth_service, get_auth_service)
        auth_svc = auth_provider()
        endereco = request.client.host if request.client else None
        bloqueio = _avaliar_acesso_painel(
            request.url.path,
            request.method,
            endereco,
            request.headers,
            auth_svc,
        )
        if bloqueio is not None:
            from fastapi.responses import JSONResponse

            status_code, payload = bloqueio
            return JSONResponse(payload, status_code=status_code, headers={"Cache-Control": "no-store"})
        return await call_next(request)

    @app.get("/", response_class=HTMLResponse, tags=["frontend"])
    def index_page() -> str:
        return _load_playground_html()

    @app.get("/api/v1/health", tags=["infra"])
    def health_check() -> dict[str, Any]:
        return get_health_status()

    # Registra rotas de materiais didáticos (História 1.1.1 - Issue #4)
    from iris.api.routes.materials import router as materials_router

    if materials_router is not None:
        app.include_router(materials_router, prefix="/api/v1")

    # Registra rotas de catálogo e seleção cirúrgica de características (História 1.2.1 - Issue #8)
    from iris.api.routes.catalogs import router as catalogs_router

    if catalogs_router is not None:
        app.include_router(catalogs_router, prefix="/api/v1")

    # Registra a exportação do perfil pedagógico portátil (História 3.2.1 - Issue #30)
    from iris.api.routes.perfil import router as perfil_router

    if perfil_router is not None:
        app.include_router(perfil_router, prefix="/api/v1")

    # Registra rotas de calibração de andaime cognitivo (História 1.3.1 - Issue #12)
    from iris.api.routes.scaffolding import router as scaffolding_router

    if scaffolding_router is not None:
        app.include_router(scaffolding_router, prefix="/api/v1")

    # Registra rota de orquestração multiagentes da Etapa 4 (Issues #15, #16, #17, #18 e #19)
    from iris.api.routes.agents import router as agents_router

    if agents_router is not None:
        app.include_router(agents_router, prefix="/api/v1")

    @app.get("/api/v1/catalog", tags=["catalogo"])
    def get_catalog() -> dict[str, Any]:
        return _handle_catalog()

    # Registra a exportação do material adaptado em PDF/DOCX (História 2.2.3 - Issue #23)
    from iris.api.routes.exportacao_material import router as exportacao_material_router

    if exportacao_material_router is not None:
        app.include_router(exportacao_material_router, prefix="/api/v1")

    # Registra a sessão de revisão docente em memória (História 2.2.2 - Issue #22)
    from iris.api.routes.sessoes import router as sessoes_router

    if sessoes_router is not None:
        app.include_router(sessoes_router, prefix="/api/v1")

    # Registra a observação pedagógica por voz (História 1.2.3 - Issue #10)
    from iris.api.routes.audio import router as audio_router

    if audio_router is not None:
        app.include_router(audio_router, prefix="/api/v1")

    # Registra autenticação docente (local + Google OAuth) e histórico sanitizado (ADR-10)
    from iris.api.routes.auth import router as auth_router

    if auth_router is not None:
        app.include_router(auth_router, prefix="/api/v1")

    from iris.api.routes.history import router as history_router

    if history_router is not None:
        app.include_router(history_router, prefix="/api/v1")

    @app.post("/api/v1/rag/build", tags=["rag"])
    def rag_build() -> dict[str, Any]:
        return _handle_rag_build()

    @app.post("/api/v1/rag/search", tags=["rag"])
    def rag_search(payload: dict[str, Any] = Body(...)) -> dict[str, Any]:
        from fastapi import HTTPException
        try:
            return _handle_rag_search(payload)
        except ValueError as exc:
            if type(exc).__name__ != "MetodoDesconhecido":
                raise
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.post("/api/v1/rag/answer", tags=["rag"])
    def rag_answer(payload: dict[str, Any] = Body(...)) -> dict[str, Any]:
        from fastapi import HTTPException
        try:
            return _handle_rag_answer(payload)
        except ValueError as exc:
            if type(exc).__name__ != "MetodoDesconhecido":
                raise
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.get("/api/v1/eval/metrics", tags=["eval"])
    def eval_metrics(
        gerador: str = Query("haiku", pattern="^(haiku|opus)$"),
        limite: int = Query(7, ge=0, le=100),
        tipo: str | None = Query(None),
        barreira: str | None = Query(None),
    ) -> dict[str, Any]:
        return _handle_eval_metrics(gerador=gerador, limite=limite, tipo=tipo, barreira=barreira)

    @app.get("/api/v1/eval/rag-funnel", tags=["eval"])
    def eval_rag_funnel(
        metodo: str = Query("auto"),
        refresh: bool = Query(False),
    ) -> dict[str, Any]:
        from fastapi import HTTPException

        try:
            return _handle_rag_funnel(metodo=metodo, refresh=refresh)
        except ValueError as exc:
            if type(exc).__name__ != "MetodoDesconhecido":
                raise
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.get("/api/v1/eval/ops-summary", tags=["eval"])
    def eval_ops_summary() -> dict[str, Any]:
        return _handle_ops_summary()

    @app.get("/api/v1/eval/extractor-analytics", tags=["eval"])
    def eval_extractor_analytics(
        disciplina: str | None = Query(None),
        faixa_etaria: str | None = Query(None),
        ano_escolar: str | None = Query(None),
        tema: str | None = Query(None),
        comando_conjugado: bool | None = Query(None),
        provider: str | None = Query(None),
        model: str | None = Query(None),
    ) -> dict[str, Any]:
        return _handle_extractor_analytics(
            disciplina=disciplina,
            faixa_etaria=faixa_etaria,
            ano_escolar=ano_escolar,
            tema=tema,
            comando_conjugado=comando_conjugado,
            provider=provider,
            model=model,
        )

    @app.get("/api/v1/benchmarks/escolar", tags=["eval"])
    def list_benchmark_escolar(
        disciplina: str | None = Query(None),
        ano_escolar: str | None = Query(None),
        faixa_etaria: str | None = Query(None),
        id_caracteristica_alvo: str | None = Query(None),
        operacao_cognitiva: str | None = Query(None),
        porte_texto: str | None = Query(None),
        apenas_oficiais: bool = Query(False),
        q: str | None = Query(None),
        limite: int = Query(0, ge=0, le=500),
    ) -> dict[str, Any]:
        return _handle_benchmark_escolar_list(
            disciplina=disciplina,
            ano_escolar=ano_escolar,
            faixa_etaria=faixa_etaria,
            id_caracteristica_alvo=id_caracteristica_alvo,
            operacao_cognitiva=operacao_cognitiva,
            porte_texto=porte_texto,
            apenas_oficiais=apenas_oficiais,
            q=q,
            limite=limite,
        )

    @app.post("/api/v1/benchmarks/escolar/curar", tags=["eval"])
    def curar_benchmark_escolar() -> dict[str, Any]:
        return _handle_benchmark_escolar_curar()

    @app.post("/api/v1/rag/test-question", tags=["rag"])
    def rag_test_question(payload: dict[str, Any] = Body(...)) -> dict[str, Any]:
        from fastapi import HTTPException

        try:
            return _handle_rag_test_question(payload)
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.post("/api/v1/eval/rag-escolar/run", tags=["eval"])
    def run_rag_escolar(payload: dict[str, Any] = Body(default={})) -> dict[str, Any]:
        from fastapi import HTTPException

        try:
            return _handle_rag_escolar_run(payload)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.post("/api/v1/eval/rag-escolar/baseline", tags=["eval"])
    # Body() como valor padrão, no mesmo padrão das rotas vizinhas: com anotações adiadas e o Body importado aqui
    # dentro, a forma Annotated[..., Body()] não é resolvida pelo FastAPI e o corpo chega vazio.
    def baseline_rag_escolar(payload: dict[str, Any] = Body(default={})) -> dict[str, Any]:  # noqa: B008
        from fastapi import HTTPException

        try:
            return _handle_rag_escolar_baseline(payload)
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc.args[0])) from exc
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.get("/api/v1/eval/arquitetura-langgraph", tags=["eval"])
    def arquitetura_langgraph() -> dict[str, Any]:
        return _handle_arquitetura_langgraph()

    # Body() como valor padrão, no mesmo padrão das rotas vizinhas (ver a nota em baseline_rag_escolar).
    @app.post("/api/v1/eval/arquitetura-langgraph/executar", tags=["eval"])
    def arquitetura_executar(payload: dict[str, Any] = Body(default={})) -> dict[str, Any]:  # noqa: B008
        from fastapi import HTTPException

        try:
            return _handle_arquitetura_executar(payload)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        except RuntimeError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

    @app.post("/api/v1/eval/arquitetura-langgraph/retomar", tags=["eval"])
    def arquitetura_retomar(payload: dict[str, Any] = Body(default={})) -> dict[str, Any]:  # noqa: B008
        from fastapi import HTTPException

        try:
            return _handle_arquitetura_retomar(payload)
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc.args[0])) from exc
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.get("/favicon.png", include_in_schema=False)
    @app.get("/favicon.ico", include_in_schema=False)
    def icone_iris() -> Any:
        from fastapi import HTTPException
        from fastapi.responses import Response

        if not ICONE_IRIS_PATH.exists():
            raise HTTPException(status_code=404, detail="sem frontend/public/favicon.png")
        return Response(content=ICONE_IRIS_PATH.read_bytes(), media_type="image/png")

    @app.get("/verificacoes", include_in_schema=False)
    def verificacoes_sem_barra() -> Any:
        # a página pede "status.json" por caminho relativo: com a barra no fim ele cai em /verificacoes/status.json
        from fastapi.responses import RedirectResponse

        return RedirectResponse(url="/verificacoes/")

    @app.get("/verificacoes/", response_class=HTMLResponse, tags=["frontend"])
    def verificacoes_pagina(embutido: str | None = None) -> str:
        from iris.eval.verificacoes_qualidade import ler_pagina

        return ler_pagina(embutido=embutido is not None)

    @app.get("/verificacoes/status.json", include_in_schema=False)
    def verificacoes_status() -> Any:
        from fastapi import HTTPException
        from fastapi.responses import Response

        from iris.eval.verificacoes_qualidade import ler_status

        dado = ler_status()
        if dado is None:
            raise HTTPException(status_code=404, detail="sem status.json (só existe na cópia publicada pelo vigia)")
        return Response(content=dado, media_type="application/json")

    @app.get("/api/v1/eval/avaliacao-humana/proxima", tags=["eval"])
    def avaliacao_proxima(avaliador: str = "") -> dict[str, Any]:
        from fastapi import HTTPException

        try:
            return _handle_avaliacao_proxima(avaliador)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.post("/api/v1/eval/avaliacao-humana/rotulo", tags=["eval"])
    def avaliacao_rotulo(body: dict[str, Any] = Body(default={})) -> dict[str, Any]:  # noqa: B008
        from fastapi import HTTPException

        try:
            return _handle_avaliacao_rotulo(body)
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc.args[0])) from exc
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.get("/api/v1/eval/avaliacao-humana/resumo", tags=["eval"])
    def avaliacao_resumo() -> dict[str, Any]:
        return _handle_avaliacao_resumo()

    @app.get("/api/v1/eval/avaliacao-humana/adaptacao/proxima", tags=["eval"])
    def avaliacao_adaptacao_proxima(avaliador: str = "") -> dict[str, Any]:
        from fastapi import HTTPException

        try:
            return _handle_avaliacao_adaptacao_proxima(avaliador)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.post("/api/v1/eval/avaliacao-humana/adaptacao/rotulo", tags=["eval"])
    def avaliacao_adaptacao_rotulo(body: dict[str, Any] = Body(default={})) -> dict[str, Any]:  # noqa: B008
        from fastapi import HTTPException

        try:
            return _handle_avaliacao_adaptacao_rotulo(body)
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc.args[0])) from exc
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.get("/api/v1/eval/avaliacao-humana/adaptacao/resumo", tags=["eval"])
    def avaliacao_adaptacao_resumo() -> dict[str, Any]:
        return _handle_avaliacao_adaptacao_resumo()

    @app.get("/api/v1/eval/avaliacao-humana/exemplo/proxima", tags=["eval"])
    def avaliacao_exemplo_proxima(avaliador: str = "") -> dict[str, Any]:
        from fastapi import HTTPException

        from iris.eval.avaliacao_humana import proxima_exemplo

        try:
            return proxima_exemplo(avaliador)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.post("/api/v1/eval/avaliacao-humana/exemplo/rotulo", tags=["eval"])
    def avaliacao_exemplo_rotulo(body: dict[str, Any] = Body(default={})) -> dict[str, Any]:  # noqa: B008
        from fastapi import HTTPException

        from iris.eval.avaliacao_humana import registrar_exemplo

        try:
            return registrar_exemplo(str(body.get("uid", "")), body.get("respostas"), str(body.get("avaliador", "")),
                                     str(body.get("motivo", "")))
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc.args[0])) from exc
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.get("/api/v1/eval/avaliacao-humana/exemplo/resumo", tags=["eval"])
    def avaliacao_exemplo_resumo() -> dict[str, Any]:
        from iris.eval.avaliacao_humana import resumo_exemplos

        return resumo_exemplos()

    @app.get("/api/v1/eval/verificacoes-qualidade", tags=["eval"])
    def verificacoes() -> dict[str, Any]:
        return _handle_verificacoes()

    @app.post("/api/v1/eval/verificacoes-qualidade/gerar", tags=["eval"])
    def verificacoes_gerar() -> dict[str, Any]:
        return _handle_verificacoes_gerar()

    @app.post("/api/v1/eval/verificacoes-qualidade/medir", tags=["eval"])
    def verificacoes_medir() -> dict[str, Any]:
        return _handle_verificacoes_medir()

    @app.get("/api/v1/eval/mapa-codigo", tags=["eval"])
    def mapa_codigo() -> dict[str, Any]:
        return _handle_mapa_codigo()

    @app.post("/api/v1/eval/ataque-pii", tags=["eval"])
    def ataque_pii_run() -> dict[str, Any]:
        return _handle_ataque_pii_run()

    @app.get("/api/v1/eval/ataque-pii", tags=["eval"])
    def ataque_pii() -> dict[str, Any]:
        return _handle_ataque_pii()

    @app.post("/api/v1/eval/rag-escolar/repetir", tags=["eval"])
    # Body() como valor padrão, no mesmo padrão das rotas vizinhas: com anotações adiadas e o Body importado aqui
    # dentro, a forma Annotated[..., Body()] não é resolvida pelo FastAPI e o corpo chega vazio.
    def repetir_rag_escolar(payload: dict[str, Any] = Body(default={})) -> dict[str, Any]:  # noqa: B008
        from fastapi import HTTPException

        try:
            return _handle_rag_escolar_repetir(payload)
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc.args[0])) from exc
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.post("/api/v1/eval/rag-escolar/recusa", tags=["eval"])
    # Body() como valor padrão, no mesmo padrão das rotas vizinhas: com anotações adiadas e o Body importado aqui
    # dentro, a forma Annotated[..., Body()] não é resolvida pelo FastAPI e o corpo chega vazio.
    def recusa_rag_escolar_run(payload: dict[str, Any] = Body(default={})) -> dict[str, Any]:  # noqa: B008
        from fastapi import HTTPException

        try:
            return _handle_rag_escolar_recusa_run(payload)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @app.get("/api/v1/eval/rag-escolar/recusa", tags=["eval"])
    def recusa_rag_escolar() -> dict[str, Any]:
        return _handle_rag_escolar_recusa()

    @app.get("/api/v1/eval/rag-escolar/progress", tags=["eval"])
    def progress_rag_escolar() -> dict[str, Any]:
        return _handle_rag_escolar_progress()

    @app.get("/api/v1/eval/rag-escolar/analytics", tags=["eval"])
    def analytics_rag_escolar(
        run_id: str | None = Query(None),
        disciplina: str | None = Query(None),
        ano_escolar: str | None = Query(None),
        faixa_etaria: str | None = Query(None),
        id_caracteristica_alvo: str | None = Query(None),
        operacao_cognitiva: str | None = Query(None),
        porte_texto: str | None = Query(None),
    ) -> dict[str, Any]:
        return _handle_rag_escolar_analytics(
            run_id=run_id,
            disciplina=disciplina,
            ano_escolar=ano_escolar,
            faixa_etaria=faixa_etaria,
            id_caracteristica_alvo=id_caracteristica_alvo,
            operacao_cognitiva=operacao_cognitiva,
            porte_texto=porte_texto,
        )

    configure_zero_pii_logging()
    return app


try:
    app = create_app()
except Exception:
    app = None  # type: ignore


def run_stdlib_server(host: str = "127.0.0.1", port: int = 8000) -> None:
    """Servidor HTTP nativo de fallback caso `uvicorn`/`fastapi` não estejam ativos no Python atual."""
    from http.server import BaseHTTPRequestHandler, HTTPServer
    from urllib.parse import parse_qs, urlparse

    configure_zero_pii_logging()

    class IrisHandler(BaseHTTPRequestHandler):
        def _send_cors_headers(self) -> None:
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "*")

        def _send_json(self, data: dict[str, Any], status: int = 200) -> None:
            raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self._send_cors_headers()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Pragma", "no-cache")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
            caminho = urlparse(getattr(self, "path", "")).path
            if caminho.startswith("/api/v1/"):
                det = data.get("detail") if isinstance(data, dict) else None
                codigo = det.get("code") if isinstance(det, dict) else None
                t0 = getattr(self, "_t0", None)
                log_http_operational_event(
                    method=getattr(self, "command", "HTTP"),
                    path=caminho,
                    status_code=status,
                    latency_s=(time.perf_counter() - t0) if t0 is not None else 0.0,
                    error_code=codigo if isinstance(codigo, str) else ("INTERNAL_ERROR" if status >= 500 else None),
                )

        def do_OPTIONS(self) -> None:  # noqa: N802
            self.send_response(204)
            self._send_cors_headers()
            self.end_headers()

        def do_GET(self) -> None:  # noqa: N802
            self._t0 = time.perf_counter()
            parsed = urlparse(self.path)
            if not self._bancada_permitida(parsed.path):
                return
            if parsed.path == "/" or parsed.path.startswith("/index"):
                raw = _load_playground_html().encode("utf-8")
                self.send_response(200)
                self._send_cors_headers()
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)
            elif parsed.path.startswith("/api/v1/health"):
                self._send_json(get_health_status())
            elif parsed.path == "/api/v1/catalogs/engagement-options":
                from iris.api.routes.catalogs import get_engagement_options_service

                self._send_json(get_engagement_options_service())
            elif parsed.path == "/api/v1/catalogs/characteristics":
                from iris.api.routes.catalogs import get_characteristics_catalog_service
                from iris.schemas.catalog import (
                    CatalogValidationError,
                    CharacteristicSelectionError,
                )

                qs = parse_qs(parsed.query)
                id_catalogo = qs.get("id_catalogo", [None])[0]
                try:
                    self._send_json(get_characteristics_catalog_service(id_catalogo=id_catalogo))
                except CharacteristicSelectionError as err:
                    self._send_json({"detail": err.to_dict()}, status=404)
                except CatalogValidationError as err:
                    self._send_json(
                        {"detail": {"detail": str(err), "code": "CATALOG_SCHEMA_ERROR", "field": "catalog"}},
                        status=500,
                    )
                except Exception as err:  # noqa: BLE001
                    self._send_json(
                        {"detail": {"detail": f"Erro interno ao carregar catálogo: {err}", "code": "INTERNAL_ERROR"}},
                        status=500,
                    )
            elif parsed.path == "/api/v1/scaffolding/levels":
                from iris.api.routes.scaffolding import get_scaffolding_levels_service

                self._send_json(get_scaffolding_levels_service())
            elif parsed.path == "/api/v1/agents/privacy-status":
                from iris.api.routes.agents import get_agents_privacy_status_service

                self._send_json(get_agents_privacy_status_service())
            elif parsed.path == "/api/v1/catalogs/characteristics/select":
                self._send_json({"detail": "Method Not Allowed"}, status=405)
            elif parsed.path.startswith("/api/v1/catalogs/"):
                self._send_json({"error": "Not found", "path": self.path}, status=404)
            elif parsed.path.startswith("/api/v1/catalog"):
                self._send_json(_handle_catalog())
            elif parsed.path.startswith("/api/v1/eval/metrics"):
                qs = parse_qs(parsed.query)
                gerador = qs.get("gerador", ["haiku"])[0]
                if gerador not in ("haiku", "opus"):
                    gerador = "haiku"
                try:
                    limite = int(qs.get("limite", ["7"])[0])
                except ValueError:
                    limite = 7
                tipo = qs.get("tipo", [None])[0] or None
                barreira = qs.get("barreira", [None])[0] or None
                self._send_json(
                    _handle_eval_metrics(gerador=gerador, limite=limite, tipo=tipo, barreira=barreira)
                )
            elif parsed.path == "/api/v1/eval/rag-funnel":
                qs = parse_qs(parsed.query)
                metodo = (qs.get("metodo") or ["auto"])[0]
                refresh_raw = str((qs.get("refresh") or ["false"])[0]).strip().lower()
                refresh = refresh_raw in {"1", "true", "yes"}
                try:
                    self._send_json(_handle_rag_funnel(metodo=metodo, refresh=refresh))
                except ValueError as exc:
                    if type(exc).__name__ != "MetodoDesconhecido":
                        raise
                    self._send_json({"detail": str(exc)}, status=422)
            elif parsed.path == "/api/v1/eval/ops-summary":
                self._send_json(_handle_ops_summary())
            elif parsed.path.startswith("/api/v1/eval/extractor-analytics"):
                qs = parse_qs(parsed.query)
                cmd_raw = qs.get("comando_conjugado", [None])[0]
                cmd_bool = True if cmd_raw == "true" else (False if cmd_raw == "false" else None)
                self._send_json(
                    _handle_extractor_analytics(
                        disciplina=qs.get("disciplina", [None])[0],
                        faixa_etaria=qs.get("faixa_etaria", [None])[0],
                        ano_escolar=qs.get("ano_escolar", [None])[0],
                        tema=qs.get("tema", [None])[0],
                        comando_conjugado=cmd_bool,
                        provider=qs.get("provider", [None])[0],
                        model=qs.get("model", [None])[0],
                    )
                )
            elif parsed.path == "/api/v1/benchmarks/escolar":
                qs = parse_qs(parsed.query)
                try:
                    limite = int(qs.get("limite", ["0"])[0])
                except ValueError:
                    limite = 0
                self._send_json(
                    _handle_benchmark_escolar_list(
                        disciplina=qs.get("disciplina", [None])[0],
                        ano_escolar=qs.get("ano_escolar", [None])[0],
                        faixa_etaria=qs.get("faixa_etaria", [None])[0],
                        id_caracteristica_alvo=qs.get("id_caracteristica_alvo", [None])[0],
                        operacao_cognitiva=qs.get("operacao_cognitiva", [None])[0],
                        porte_texto=qs.get("porte_texto", [None])[0],
                        apenas_oficiais=qs.get("apenas_oficiais", ["false"])[0] == "true",
                        q=qs.get("q", [None])[0],
                        limite=limite,
                    )
                )
            elif parsed.path == "/api/v1/eval/rag-escolar/progress":
                self._send_json(_handle_rag_escolar_progress())
            elif parsed.path == "/api/v1/eval/rag-escolar/recusa":
                self._send_json(_handle_rag_escolar_recusa())
            elif parsed.path == "/api/v1/eval/ataque-pii":
                self._send_json(_handle_ataque_pii())
            elif parsed.path == "/api/v1/eval/arquitetura-langgraph":
                self._send_json(_handle_arquitetura_langgraph())
            elif parsed.path in ("/favicon.png", "/favicon.ico"):
                if ICONE_IRIS_PATH.exists():
                    dado = ICONE_IRIS_PATH.read_bytes()
                    self.send_response(200)
                    self.send_header("Content-Type", "image/png")
                    self.send_header("Content-Length", str(len(dado)))
                    self.end_headers()
                    self.wfile.write(dado)
                else:
                    self._send_json({"detail": "sem frontend/public/favicon.png"}, status=404)
            elif parsed.path == "/verificacoes":
                self.send_response(302)
                self.send_header("Location", "/verificacoes/")
                self.end_headers()
            elif parsed.path == "/verificacoes/":
                from iris.eval.verificacoes_qualidade import ler_pagina

                raw = ler_pagina(embutido="embutido" in parse_qs(parsed.query, keep_blank_values=True)).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)
            elif parsed.path == "/verificacoes/status.json":
                from iris.eval.verificacoes_qualidade import ler_status

                dado = ler_status()
                if dado is None:
                    self._send_json({"detail": "sem status.json (só existe na cópia publicada pelo vigia)"}, status=404)
                else:
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(dado)))
                    self.end_headers()
                    self.wfile.write(dado)
            elif parsed.path == "/api/v1/eval/avaliacao-humana/proxima":
                try:
                    avaliador = (parse_qs(parsed.query).get("avaliador") or [""])[0]
                    self._send_json(_handle_avaliacao_proxima(avaliador))
                except ValueError as exc:
                    self._send_json({"detail": str(exc)}, status=422)
            elif parsed.path == "/api/v1/eval/avaliacao-humana/resumo":
                self._send_json(_handle_avaliacao_resumo())
            elif parsed.path == "/api/v1/eval/avaliacao-humana/adaptacao/proxima":
                try:
                    avaliador = (parse_qs(parsed.query).get("avaliador") or [""])[0]
                    self._send_json(_handle_avaliacao_adaptacao_proxima(avaliador))
                except ValueError as exc:
                    self._send_json({"detail": str(exc)}, status=422)
            elif parsed.path == "/api/v1/eval/avaliacao-humana/adaptacao/resumo":
                self._send_json(_handle_avaliacao_adaptacao_resumo())
            elif parsed.path == "/api/v1/eval/verificacoes-qualidade":
                self._send_json(_handle_verificacoes())
            elif parsed.path == "/api/v1/eval/mapa-codigo":
                self._send_json(_handle_mapa_codigo())
            elif parsed.path == "/api/v1/eval/rag-escolar/analytics":
                qs = parse_qs(parsed.query)
                self._send_json(
                    _handle_rag_escolar_analytics(
                        run_id=qs.get("run_id", [None])[0],
                        disciplina=qs.get("disciplina", [None])[0],
                        ano_escolar=qs.get("ano_escolar", [None])[0],
                        faixa_etaria=qs.get("faixa_etaria", [None])[0],
                        id_caracteristica_alvo=qs.get("id_caracteristica_alvo", [None])[0],
                        operacao_cognitiva=qs.get("operacao_cognitiva", [None])[0],
                        porte_texto=qs.get("porte_texto", [None])[0],
                    )
                )
            else:
                self._send_json({"error": "Not found", "path": self.path}, status=404)

        def _handle_upload(self) -> None:
            """Recebe um arquivo em multipart/form-data (campo `file`), como a rota de upload do FastAPI."""
            from email.parser import BytesParser
            from email.policy import HTTP

            from iris.api.routes.materials import OcrServiceUnavailableError, process_material_file_service
            from iris.parsers.document_extractor import DocumentParsingError, UnsupportedFileFormatError
            from iris.schemas.materials import MaterialValidationError

            length = int(self.headers.get("Content-Length", "0") or "0")
            raw = self.rfile.read(length) if length > 0 else b""
            # O analisador de e-mail da biblioteca padrão lê multipart a partir do cabeçalho Content-Type
            cabecalho = f"Content-Type: {self.headers.get('Content-Type', '')}\r\n\r\n".encode("latin-1", "replace")
            mensagem = BytesParser(policy=HTTP).parsebytes(cabecalho + raw)
            arquivo = None
            if mensagem.is_multipart():
                for parte in mensagem.iter_parts():
                    if parte.get_param("name", header="content-disposition") == "file":
                        arquivo = parte
                        break
            if arquivo is None:
                self._send_json(
                    {
                        "detail": {
                            "detail": "Envie o arquivo no campo 'file' de um formulário multipart/form-data.",
                            "code": "MISSING_FILE",
                            "field": "file",
                        }
                    },
                    status=422,
                )
                return

            filename = arquivo.get_filename() or "desconhecido"
            try:
                resp = process_material_file_service(filename, arquivo.get_payload(decode=True) or b"")
                self._send_json(resp.model_dump())
            except UnsupportedFileFormatError as err:
                self._send_json({"detail": {"detail": err.message, "code": err.code, "field": "file"}}, status=400)
            except OcrServiceUnavailableError as err:
                self._send_json({"detail": {"detail": err.message, "code": err.code, "field": "file"}}, status=503)
            except DocumentParsingError as err:
                self._send_json({"detail": {"detail": err.message, "code": err.code, "field": "file"}}, status=422)
            except MaterialValidationError as err:
                self._send_json({"detail": err.to_dict()}, status=422)
            except Exception as err:  # noqa: BLE001 - mesmo tratamento da rota do FastAPI
                self._send_json(
                    {"detail": {"detail": f"Erro interno ao processar arquivo ({type(err).__name__}).", "code": "INTERNAL_ERROR"}},
                    status=500,
                )

        def _bancada_permitida(self, caminho: str) -> bool:
            """Avalia acesso ao painel de qualidade (local em dev; JWT admin + somente leitura em produção)."""
            from iris.api.routes.auth import get_auth_service

            bloqueio = _avaliar_acesso_painel(
                caminho,
                getattr(self, "command", "GET"),
                self.client_address[0],
                self.headers,
                get_auth_service(),
            )
            if bloqueio is not None:
                status_code, payload = bloqueio
                self._send_json(payload, status=status_code)
                return False
            return True

        def do_POST(self) -> None:  # noqa: N802
            self._t0 = time.perf_counter()
            if not self._bancada_permitida(urlparse(self.path).path):
                return
            if self.path.startswith("/api/v1/materials/upload"):
                self._handle_upload()
                return
            try:
                length = int(self.headers.get("Content-Length", "0"))
                raw_body = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
                body = json.loads(raw_body or "{}")
            except ValueError:  # inclui JSONDecodeError e UnicodeDecodeError
                body = None
            if not isinstance(body, dict):
                self._send_json(
                    {
                        "detail": {
                            "detail": "O corpo da requisição deve ser um objeto JSON válido.",
                            "code": "INVALID_JSON",
                            "field": "body",
                        }
                    },
                    status=400,
                )
                return
            if self.path.startswith("/api/v1/rag/build"):
                self._send_json(_handle_rag_build())
            elif self.path.startswith(("/api/v1/rag/search", "/api/v1/rag/answer")):
                manipulador = _handle_rag_search if self.path.startswith("/api/v1/rag/search") else _handle_rag_answer
                try:
                    self._send_json(manipulador(body))
                except ValueError as exc:                  # método de busca desconhecido: erro de quem chamou
                    if type(exc).__name__ != "MetodoDesconhecido":
                        raise
                    self._send_json({"detail": str(exc)}, status=422)
            elif urlparse(self.path).path == "/api/v1/benchmarks/escolar/curar":
                self._send_json(_handle_benchmark_escolar_curar())
            elif urlparse(self.path).path == "/api/v1/rag/test-question":
                try:
                    self._send_json(_handle_rag_test_question(body))
                except KeyError as err:
                    self._send_json({"detail": str(err)}, status=404)
                except ValueError as err:
                    self._send_json({"detail": str(err)}, status=422)
            elif urlparse(self.path).path == "/api/v1/eval/rag-escolar/run":
                try:
                    self._send_json(_handle_rag_escolar_run(body))
                except ValueError as err:
                    self._send_json({"detail": str(err)}, status=422)
            elif urlparse(self.path).path == "/api/v1/eval/avaliacao-humana/rotulo":
                try:
                    self._send_json(_handle_avaliacao_rotulo(body))
                except KeyError as exc:
                    self._send_json({"detail": str(exc.args[0])}, status=404)
                except ValueError as exc:
                    self._send_json({"detail": str(exc)}, status=422)
            elif urlparse(self.path).path == "/api/v1/eval/avaliacao-humana/adaptacao/rotulo":
                try:
                    self._send_json(_handle_avaliacao_adaptacao_rotulo(body))
                except KeyError as exc:
                    self._send_json({"detail": str(exc.args[0])}, status=404)
                except ValueError as exc:
                    self._send_json({"detail": str(exc)}, status=422)
            elif urlparse(self.path).path == "/api/v1/eval/verificacoes-qualidade/gerar":
                self._send_json(_handle_verificacoes_gerar())
            elif urlparse(self.path).path == "/api/v1/eval/verificacoes-qualidade/medir":
                self._send_json(_handle_verificacoes_medir())
            elif urlparse(self.path).path == "/api/v1/eval/ataque-pii":
                self._send_json(_handle_ataque_pii_run())
            elif urlparse(self.path).path == "/api/v1/eval/arquitetura-langgraph/executar":
                try:
                    self._send_json(_handle_arquitetura_executar(body))
                except ValueError as err:
                    self._send_json({"detail": str(err)}, status=422)
                except RuntimeError as err:
                    self._send_json({"detail": str(err)}, status=503)
            elif urlparse(self.path).path == "/api/v1/eval/arquitetura-langgraph/retomar":
                try:
                    self._send_json(_handle_arquitetura_retomar(body))
                except KeyError as err:
                    self._send_json({"detail": str(err.args[0])}, status=404)
                except ValueError as err:
                    self._send_json({"detail": str(err)}, status=422)
            elif urlparse(self.path).path == "/api/v1/eval/rag-escolar/repetir":
                try:
                    self._send_json(_handle_rag_escolar_repetir(body))
                except KeyError as err:
                    self._send_json({"detail": str(err.args[0])}, status=404)
                except ValueError as err:
                    self._send_json({"detail": str(err)}, status=422)
            elif urlparse(self.path).path == "/api/v1/eval/rag-escolar/recusa":
                try:
                    self._send_json(_handle_rag_escolar_recusa_run(body))
                except ValueError as err:
                    self._send_json({"detail": str(err)}, status=422)
            elif urlparse(self.path).path == "/api/v1/eval/rag-escolar/baseline":
                try:
                    self._send_json(_handle_rag_escolar_baseline(body))
                except KeyError as err:
                    self._send_json({"detail": str(err.args[0])}, status=404)
                except ValueError as err:
                    self._send_json({"detail": str(err)}, status=422)
            elif self.path.startswith("/api/v1/catalogs/engagement"):
                from iris.api.routes.catalogs import register_engagement_profile_service
                from iris.schemas.engagement import EngagementValidationError

                try:
                    self._send_json(register_engagement_profile_service(body))
                except EngagementValidationError as err:
                    self._send_json({"detail": err.to_dict()}, status=422)
            elif urlparse(self.path).path == "/api/v1/catalogs/characteristics/select":
                from iris.api.routes.catalogs import select_surgical_characteristics_service
                from iris.schemas.catalog import (
                    CatalogValidationError,
                    CharacteristicSelectionError,
                )
                from iris.schemas.engagement import EngagementValidationError

                try:
                    resp = select_surgical_characteristics_service(body)
                    self._send_json(resp.model_dump())
                except (CharacteristicSelectionError, EngagementValidationError) as err:
                    self._send_json({"detail": err.to_dict()}, status=422)
                except CatalogValidationError as err:
                    self._send_json(
                        {"detail": {"detail": str(err), "code": "CATALOG_SCHEMA_ERROR", "field": "catalog"}},
                        status=500,
                    )
                except Exception as err:  # noqa: BLE001
                    self._send_json(
                        {"detail": {"detail": f"Erro interno ao validar seleção ({type(err).__name__}).", "code": "INTERNAL_ERROR"}},
                        status=500,
                    )
            elif urlparse(self.path).path in (
                "/api/v1/scaffolding/calibrate",
                "/api/v1/scaffolding/curriculum-locks/validate",
            ):
                from iris.api.routes.scaffolding import (
                    calibrate_scaffolding_session_service,
                    validate_curriculum_locks_session_service,
                )
                from iris.schemas.catalog import CatalogValidationError, CharacteristicSelectionError
                from iris.schemas.scaffolding import ScaffoldingValidationError

                try:
                    if urlparse(self.path).path == "/api/v1/scaffolding/curriculum-locks/validate":
                        resp = validate_curriculum_locks_session_service(body)
                    else:
                        resp = calibrate_scaffolding_session_service(body)
                    self._send_json(resp.model_dump())
                except (ScaffoldingValidationError, CharacteristicSelectionError) as err:
                    self._send_json({"detail": err.to_dict()}, status=422)
                except CatalogValidationError as err:
                    self._send_json(
                        {"detail": {"detail": str(err), "code": "CATALOG_SCHEMA_ERROR", "field": "catalog"}},
                        status=500,
                    )
                except Exception as err:  # noqa: BLE001
                    self._send_json(
                        {"detail": {"detail": f"Erro interno ao calibrar andaime ({type(err).__name__}).", "code": "INTERNAL_ERROR"}},
                        status=500,
                    )
            elif urlparse(self.path).path == "/api/v1/catalogs/characteristics":
                self._send_json({"detail": "Method Not Allowed"}, status=405)
            elif self.path.startswith("/api/v1/materials/text"):
                from iris.api.routes.materials import process_material_text_service
                from iris.schemas.materials import MaterialValidationError

                try:
                    resp = process_material_text_service(body.get("text", ""))
                    self._send_json(resp.model_dump())
                except MaterialValidationError as err:
                    self._send_json({"detail": err.to_dict()}, status=422)
            elif self.path.startswith("/api/v1/materials/decompose"):
                from iris.api.routes.materials import decompose_material_service
                from iris.schemas.materials import MaterialValidationError

                try:
                    resp = decompose_material_service(body.get("text", ""))
                    self._send_json(resp.model_dump())
                except MaterialValidationError as err:
                    self._send_json({"detail": err.to_dict()}, status=422)
            elif self.path.startswith("/api/v1/materials/organize-prose"):
                from iris.api.routes.materials import organize_prose_service
                from iris.schemas.materials import MaterialValidationError

                try:
                    resp = organize_prose_service(body.get("text", ""))
                    self._send_json(resp.model_dump())
                except MaterialValidationError as err:
                    self._send_json({"detail": err.to_dict()}, status=422)
            elif urlparse(self.path).path == "/api/v1/agents/adapt":
                from iris.api.routes.agents import (
                    AgentOrchestrationValidationError,
                    adapt_material_multiagent_service,
                )

                try:
                    resp = adapt_material_multiagent_service(body)
                    self._send_json(resp.model_dump())
                except AgentOrchestrationValidationError as err:
                    self._send_json({"detail": err.to_dict()}, status=422)
                except Exception as err:  # noqa: BLE001
                    self._send_json(
                        {
                            "detail": {
                                "status": "error",
                                "code": "INTERNAL_ERROR",
                                "field": "agents",
                                "detail": f"Erro interno na orquestração multiagentes ({type(err).__name__}).",
                            }
                        },
                        status=500,
                    )
            else:

                self._send_json({"error": "Not found", "path": self.path}, status=404)

    print("================================================================================")
    print(f"  Íris Web & API rodando em: http://{host}:{port}")
    print(f"  Healthcheck              : http://{host}:{port}/api/v1/health")
    if avisar_saude_da_busca().get("available_search_methods") == ["bm25"]:
        print("  AVISO: busca por vetores indisponível; consultas em modo reduzido (bm25). Ver /api/v1/health")
    print("================================================================================")
    server = HTTPServer((host, port), IrisHandler)
    server.serve_forever()


if __name__ == "__main__":
    settings = get_settings()
    run_stdlib_server(host=settings.host, port=settings.port)
