---
title: Iris — Backend Pedagógico
emoji: 🌈
colorFrom: indigo
colorTo: teal
sdk: docker
app_port: 7860
pinned: false
---

# Íris — Backend API (FastAPI + RAG + Voz Local)

Backend stateless (Zero-Database de estudantes / LGPD) da **Plataforma Íris** para adaptação cirúrgica de materiais pedagógicos baseada em evidências (DUA/MEC).

## Endpoints principais

- `GET /api/v1/health` — status operacional, conectividade LLM/`pgvector` e guardrails Zero-Database.
- `GET /api/v1/catalogs/characteristics` — catálogo modular de características funcionais (TDAH).
- `POST /api/v1/agents/adapt` — pipeline multiagentes (Extrator, Estrategista RAG, Adaptador e Auditor).

## Variáveis e Secrets obrigatórios no Space

Configure em **Settings → Variables and secrets**:

### Secrets
- `ANTHROPIC_API_KEY`: chave de API da Anthropic (Claude) usada pelos agentes, gerador RAG e juiz de auditoria.
- `RAG_PG_DSN`: URI PostgreSQL **Session Pooler (IPv4, porta 5432)** do Supabase com `?sslmode=require`.
- `IRIS_APP_PG_DSN`: mesma URI Session Pooler do Supabase (schema `docente.*`).
- `IRIS_JWT_SECRET`: segredo aleatório forte (mínimo 32 caracteres) para autenticação docente opcional.

### Variables
- `IRIS_ENV=production`
- `IRIS_LLM_PROVIDER=anthropic`
- `RAG_LLM=anthropic`
- `IRIS_LLM_MODEL=claude-haiku-5-5`
- `RAG_LLM_MODELO=claude-haiku-5-5`
- `IRIS_ANTHROPIC_ESFORCO=low`
- `RAG_ANTHROPIC_ESFORCO=low`
- `IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true`
- `RAG_BANCO=pgvector`
- `RAG_METODO=qwen3+rerank50`
- `RAG_RERANKER=mminilm`
- `IRIS_STT_MODEL=small`
- `IRIS_FRONTEND_URL=https://<seu-app>.vercel.app`
- `IRIS_CORS_ORIGINS=https://<seu-app>.vercel.app`
