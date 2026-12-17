# AGENTS.md — Guia Operacional e Arquitetura do Repositório Íris

Este arquivo orienta agentes de código (Antigravity, Claude Code, Codex, Cursor, etc.) e contribuidores que trabalham na plataforma **Íris** (*Challenge 2 — Residência em IA — Grupo 3 / UnB • Lab Livre • Eldorado • Softex • MCTI*).

---

## 1. Guardrails Inegociáveis do Produto

Todo código, migração, prompt, rota ou documentação alterado neste repositório **deve** respeitar:

1. **Zero-Database de Estudantes (RNF-01 / ADR-01 / ADR-10):**
   - Nunca criar tabelas, modelos ORM (`sqlalchemy`, `sqlmodel`, `sqlite3`, etc.) ou colunas para armazenar cadastro, nome, CPF, laudo ou perfil identificável de alunos.
   - Os únicos armazenamentos persistentes permitidos no backend são:
     - `public.iris_trechos`: corpus científico curado do RAG (somente leitura na API);
     - `docente.*`: autenticação docente opcional e histórico sanitizado de atividades (`backend/src/iris/storage/`), sempre validado pelo `privacy_gate.py`.
   - Sem cookies de sessão HTTP no servidor (`SessionMiddleware` proibido); tokens docentes ficam em `sessionStorage` no navegador.
2. **Privacy by Default em LLMs Externos (ADR-11 / `#106`):**
   - `IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM` é `false` por padrão no código.
   - Nenhuma chamada de agente envia enunciados a provedores externos (`anthropic`, `groq`) sem opt-in explícito e sanitização prévia de PII (`sanitize_pii`).
3. **Intervenção Cirúrgica + Travas Curriculares + Anti-Efeito Muleta:**
   - Adaptar exclusivamente as características funcionais marcadas pelo docente (SSOT em `rag/catalogs/tdah_caracteristicas_funcionais.json`), nos níveis 1, 2 ou 3, preservando `TRCC >= 95%` e sem entregar a resposta ao estudante.
4. **Orquestração Sequencial em Produção (ADR-12 / `#116`):**
   - O `MultiAgentOrchestrator` em produção é sequencial (Extrator → Estrategista RAG → Adaptador ↔ Auditor com `max_retries = 2`). O protótipo LangGraph permanece isolado no grupo opcional `grafo`.
5. **Dependências Determinísticas com `uv` (RNF-11 / ADR-07):**
   - Gerenciar pacotes Python exclusivamente via `pyproject.toml` + `uv.lock` (`uv lock --check` é obrigatório no CI).

---

## 2. Arquitetura de Deploy em Produção (Nuvem)

A aplicação publicada opera em arquitetura desacoplada de custo zero de infraestrutura, com deploy contínuo disparado a partir da branch **`main`**:

```mermaid
flowchart LR
    User["Navegador Docente<br/>(HTTPS / WCAG 2.1 AA)"] --> Vercel["Frontend Next.js 14<br/>Vercel (Hobby)<br/>iris-two-tan.vercel.app"]
    Vercel -->|"REST JSON /api/v1/*<br/>(CORS restrito)"| Render["Backend FastAPI<br/>Render Free (Python 3 + uv, 512 MB)<br/>iris-95ee.onrender.com"]
    Render -->|"HTTPS Messages API<br/>(opt-in ADR-11)"| Claude["Anthropic API (Claude)<br/>claude-haiku-5-5 (effort: low)"]
    Render -->|"PostgreSQL IPv4 Session Pooler<br/>porta 5432 + sslmode=require"| Supabase[("Supabase PostgreSQL 17 + pgvector<br/>sa-east-1 (São Paulo)<br/>public.iris_trechos + docente.*")]
    Render -.->|"RAG leve em memória (512 MB)<br/>chunks.jsonl"| BM25["Índice BM25 Local"]
```

### Topologia e Configurações por Camada

| Camada | Provedor / Plano | Origem / Build | Papel e Restrições Operacionais |
| :--- | :--- | :--- | :--- |
| **Frontend** | **Vercel (Hobby)** | Branch `main` • `Root Directory: frontend` • Framework `nextjs` | Interface web docente (Etapas 1–5 e `/historico`). Variável de build/runtime: `NEXT_PUBLIC_API_BASE_URL=https://iris-95ee.onrender.com`. PRs para `dev` geram URLs de *preview* isoladas sem afetar a `main`. |
| **Backend** | **Render (Free — Python 3 + `uv`)** | Branch `main` • Build: `pip install uv && uv sync --frozen --no-group docs --no-group dev --no-group voz && PYTHONPATH=backend/src:rag/iris-rag/pacote .venv/bin/python -c "from iris.rag.bridge import garantir_chunks_locais; garantir_chunks_locais(verbose=False)" && PYTHONPATH=backend/src:rag/iris-rag/pacote .venv/bin/python -c "from iris.eval.verificacoes_qualidade import gerar_pagina; r = gerar_pagina(); assert r['ok'], r"` • Start: `PYTHONPATH=backend/src:rag/iris-rag/pacote .venv/bin/uvicorn iris.main:app --app-dir backend/src --host 0.0.0.0 --port $PORT` | FastAPI + Uvicorn na porta dinâmica `$PORT`, sem Poetry (evitar build default do Render) e gerando `chunks.jsonl` + `bancada.html` no build. Healthcheck: `GET /api/v1/health`. Hiberna após 15 min inativo (~40 s cold start). *(Painel de Qualidade em produção exige `IRIS_ADMIN_EMAILS` via JWT e roda em modo somente leitura. Sem binário `tesseract-ocr` nem `faster-whisper` no modo Python 3; para OCR/voz, usar `Language: Docker` com `./backend/Dockerfile`.)* |
| **RAG em Produção (512 MB)** | **BM25 em memória** (no Render Free) | `RAG_BANCO=bm25` • `RAG_METODO=bm25` | Nos 512 MB de RAM do Render Free não há memória para carregar `PyTorch` + `Qwen3-Embedding-0.6B` + `mminilm` (~2–3 GB). Em Docker local (`make up` com `INSTALL_RAG=true`) ou nuvem com >= 4 GB RAM (Cloud Run / Oracle Cloud / VPS), usa `RAG_BANCO=pgvector` e `RAG_METODO=qwen3+rerank50`. |
| **Banco de Dados** | **Supabase (Free — `sa-east-1`)** | PostgreSQL 17 + `pgvector` (`extensions`) | Armazena `public.iris_trechos` (1.881 chunks + `vec_mpnet` 768d + `vec_qwen3` 1024d, ~50 MB) e `docente.*` (auth + histórico sanitizado). **RLS habilitado em todas as tabelas** sem policies públicas (bloqueia Data API REST). |
| **LLM** | **Anthropic API (Claude)** | `IRIS_LLM_PROVIDER=anthropic` • `RAG_LLM=anthropic` | Padrão calibrado: `claude-haiku-5-5` com `IRIS_ANTHROPIC_ESFORCO=low` e `RAG_ANTHROPIC_ESFORCO=low` (fallback automático `claude-sonnet-5-5`), exigindo `IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true` e `ANTHROPIC_API_KEY`. |
| **Documentação** | **GitHub Pages (MkDocs Material)** | `.github/workflows/deploy-docs.yml` | Portal estático compilado a partir de `docs/` e `mkdocs.yml`. |

### Regras Críticas de Infraestrutura (Armadilhas Já Resolvidas)

- **Supabase IPv4 vs. IPv6:** sempre usar a URI do **Session Pooler (porta 5432)** com `?sslmode=require` em `RAG_PG_DSN` e `IRIS_APP_PG_DSN`. A conexão direta (`db.<ref>.supabase.co`) é IPv6-only e o Transaction Pooler (porta 6543) não preserva `SET hnsw.ef_search`.
- **CORS de Produção:** `backend/src/iris/main.py` combina `IRIS_FRONTEND_URL`, `IRIS_CORS_ORIGINS` (lista separada por vírgulas) e `IRIS_CORS_ORIGIN_REGEX` (para URLs de preview da Vercel). Nunca abrir wildcard `*` com credenciais.
- **Healthcheck TCP do `pgvector`:** `_is_pgvector_online()` usa timeout de `0.25s` para hosts locais e `2.0s` para bancos remotos (configurável via `IRIS_PG_HEALTH_TIMEOUT`).
- **Dockerfiles (`backend/Dockerfile` e `deploy/huggingface/Dockerfile`):** executam com usuário non-root **UID/GID 1000**, `HF_HOME=/app/.cache/huggingface`, porta dinâmica `${PORT:-${IRIS_PORT:-8000}}` e suporte a `INSTALL_TORCH_CPU=true` para evitar download de ~3,5 GB de pacotes CUDA em servidores CPU-only.
- **Hugging Face Spaces:** Docker Spaces passou a exigir plano PRO no Hugging Face; os arquivos em `deploy/huggingface/` e `.github/workflows/deploy-hf-space.yml` permanecem como opção pronta caso haja conta PRO ou migração futura.

> Guia operacional passo a passo completo em [`docs/deploy_nuvem.md`](docs/deploy_nuvem.md).

---

## 3. Estrutura do Repositório

- `backend/src/iris/`: API FastAPI (`main.py`, `config.py`, `api/routes/`), agentes (`agents/`), LLM (`core/llm_client.py`), voz local (`audio/`), parsers/OCR (`parsers/`), exportação PDF/DOCX (`exportacao/`), segurança PII (`security/`), autenticação (`auth/`), persistência docente (`storage/`) e métricas (`eval/`).
- `backend/tests/`: suíte `pytest` + integração real PostgreSQL (`backend/tests/integration/test_postgres_real.py`).
- `frontend/`: Next.js 14 (App Router), TypeScript, Tailwind CSS, Vitest + Testing Library + `axe-core` (`frontend/tests/`), E2E Playwright (`frontend/e2e/`).
- `rag/`: catálogo modular SSOT (`rag/catalogs/tdah_caracteristicas_funcionais.json`), corpus científico e pacote RAG (`rag/iris-rag/pacote/banco_pg.py`, `consultar.py`, `gerar.py`, `embeddings.py`).
- `docs/` e `mkdocs.yml`: documentação oficial MkDocs Material.
- `.agents/skills/`: skills especializadas do projeto (`challenge2-cbl-pedagogical-adapter`, `po-ia-educacional`, `revisor-pr`, `atribuidor-issues`, `frontend-design`, `impeccable`).

---

## 4. Fluxo Git e Comandos de Verificação Obrigatórios

- **Branches:** todo trabalho novo parte de `dev` via Pull Request para `dev`. Promoção para produção ocorre **exclusivamente** por PR `dev` → `main` (validado por `.github/workflows/enforce-pr-source.yml`), disparando deploy automático no Render e na Vercel.
- **Checklist antes de abrir PR:**
  ```bash
  # Backend: trava do uv, compilação, auditoria Zero-Database e testes
  uv lock --check
  uv run --frozen python -m compileall -q backend/src/iris
  uv run --frozen python scripts/audit_zero_database.py
  PYTHONPATH=backend/src uv run --frozen pytest backend/tests

  # Frontend: tipos, testes unitários/WCAG e build de produção
  cd frontend && npx tsc --noEmit && npm test && npm run build

  # Documentação (quando alterar docs/ ou mkdocs.yml)
  uv run --frozen mkdocs build --strict
  ```
