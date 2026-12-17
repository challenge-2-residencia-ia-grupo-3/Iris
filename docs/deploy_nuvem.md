# Deploy em Nuvem (Arquitetura de Produção)

Este guia documenta a arquitetura oficial de publicação em nuvem da plataforma **Íris** com infraestrutura gratuita (**Vercel + Render Free (Python 3 + `uv`) + Supabase + Anthropic Claude**), mantendo conformidade estrita com *Privacy by Design* / Zero-Database de estudantes (`RNF-01`, `ADR-01`, `ADR-10` e `ADR-11`).

---

## 1. Arquitetura de Produção Atual

```mermaid
flowchart LR
    Docente["Navegador Docente<br/>(WCAG 2.1 AA)"] --> Vercel["Frontend Next.js 14<br/>Vercel (Hobby)<br/>Branch: main"]
    Vercel -->|"HTTPS REST /api/v1/*<br/>(CORS restrito)"| Render["Backend FastAPI<br/>Render Free (Python 3 + uv, 512 MB)<br/>Branch: main"]
    Render -->|"Anthropic Messages API<br/>(opt-in ADR-11)"| Claude["Anthropic Claude<br/>claude-haiku-5-5 (effort: low)"]
    Render -->|"Session Pooler IPv4 :5432<br/>?sslmode=require"| Supabase[("Supabase PostgreSQL 17 + pgvector<br/>sa-east-1 (São Paulo)<br/>public.iris_trechos + docente.*")]
    Render -.->|"Busca lexical em memória<br/>(512 MB RAM)"| BM25["Índice BM25<br/>(1.881 chunks)"]
```

| Camada | Serviço | Plano | Papel no Íris |
| :--- | :--- | :--- | :--- |
| **Frontend** | **Vercel** (`Root Directory: frontend`) | Hobby (Grátis) | Next.js 14, CDN global, HTTPS automático, produção na branch `main` e previews automáticos em PRs. |
| **Backend** | **Render** (Python 3 + `uv`, ou Docker `./backend/Dockerfile`) | Free (512 MB RAM, sem cartão) | FastAPI + Uvicorn na porta dinâmica `$PORT`, produção na branch `main`. No modo Python 3 + `uv` (atual) sobe mais rápido sem `tesseract-ocr`/`faster-whisper`; no modo Docker inclui OCR e voz (`tiny`). |
| **Banco PostgreSQL + `pgvector`** | **Supabase** (`sa-east-1` — São Paulo) | Free (500 MB) | `public.iris_trechos` (1.881 chunks + `vec_mpnet` + `vec_qwen3` = ~50 MB) e schema isolado `docente.*` (auth/histórico sanitizado, zero dados de alunos), com **RLS ativado em todas as tabelas**. |
| **LLM** | **Anthropic API (Claude)** | API da equipe | Inferência calibrada dos 4 agentes e gerador RAG (`claude-haiku-5-5`, esforço `low`, fallback `claude-sonnet-5-5`) com opt-in explícito (`IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true`). *(Alternativa gratuita: Groq Cloud).* |
| **Documentação** | **GitHub Pages** (`MkDocs Material`) | Grátis | Publicação automática via `.github/workflows/deploy-docs.yml`. |

> **Observações dos planos gratuitos:** o Render Free hiberna após **15 minutos** de inatividade (~40 s de *cold start* na primeira requisição) e o Supabase Free pausa após **7 dias** sem consultas.

### Por que o Render Free usa `RAG_BANCO=bm25` (e como rodar RAG denso em nuvem)?

O limite de **512 MB de RAM** do Render Free (que não exige cartão de crédito) comporta com folga FastAPI + Tesseract OCR + histórico no Supabase + Claude + busca lexical `bm25` (~150–200 MB em operação), mas **não comporta** carregar `PyTorch` + `Qwen3-Embedding-0.6B` + cross-encoder `mminilm` em memória (~2–3 GB de RAM).

Caso deseje publicar com **RAG denso completo (`qwen3+rerank50`)** em nuvem, o mesmo `backend/Dockerfile` (com `INSTALL_RAG=true` e `INSTALL_TORCH_CPU=true`) pode ser usado diretamente em:
* **Google Cloud Run (Always Free):** até 4–8 GiB RAM sob demanda (360.000 GiB-s/mês grátis; requer conta de faturamento com cartão);
* **Oracle Cloud Always Free (VM ARM Ampere A1):** até 2 OCPUs e 12 GB RAM sempre ligada 24/7 (requer cartão de verificação);
* **Hugging Face Spaces (Docker):** os artefatos `deploy/huggingface/` e `.github/workflows/deploy-hf-space.yml` estão prontos no repositório, porém o Hugging Face passou a exigir **plano PRO** para Spaces com SDK Docker.

---

## 2. Passo 1 — Banco PostgreSQL 17 + `pgvector` (Supabase)

1. Crie o projeto `iris` no Supabase (região recomendada: **South America / `sa-east-1`**) com:
   * extensão `vector` habilitada no schema `extensions`;
   * tabela `public.iris_trechos` (índices HNSW para `vec_mpnet` e `vec_qwen3`, índice GIN em `barreiras`) e schema `docente.*` (`professores`, `identidades_oauth`, `atividades_historico`, `refresh_tokens`);
   * **RLS habilitado em todas as 5 tabelas** sem policies públicas (bloqueia acesso pela Data API REST enquanto o backend conecta diretamente via `psycopg`).
2. No painel do Supabase, abra **Connect → Session Pooler (IPv4, porta 5432)** e copie a URI adicionando `?sslmode=require`:
   ```text
   postgresql://postgres.<PROJECT_REF>:<SENHA>@aws-1-sa-east-1.pooler.supabase.com:5432/postgres?sslmode=require
   ```
   > **Importante:** utilize sempre o **Session Pooler (porta 5432)** com `?sslmode=require`. A conexão direta (`db.<ref>.supabase.co`) é IPv6-only em contas gratuitas e o Transaction Pooler (6543) não preserva `SET hnsw.ef_search`.
3. Carregue os 1.881 chunks científicos e os vetores pré-calculados (`mpnet` + `qwen3`) a partir da máquina local (reaproveitando os arquivos `.npy` em `rag/iris-rag/pacote/cache/`):
   ```bash
   # PowerShell (Windows)
   $env:RAG_PG_DSN = "postgresql://postgres.<PROJECT_REF>:<SENHA>@aws-1-sa-east-1.pooler.supabase.com:5432/postgres?sslmode=require"
   .\.venv\Scripts\python.exe rag/iris-rag/pacote/banco_pg.py

   # Bash (Linux/macOS)
   RAG_PG_DSN="postgresql://postgres.<PROJECT_REF>:<SENHA>@aws-1-sa-east-1.pooler.supabase.com:5432/postgres?sslmode=require" \
     uv run --group rag python rag/iris-rag/pacote/banco_pg.py
   ```

---

## 3. Passo 2 — Backend no Render (Free, sem cartão)

1. Acesse [dashboard.render.com](https://dashboard.render.com) → **New + → Web Service** e conecte o repositório `challenge-2-residencia-ia-grupo-3/Iris`.
2. Configure conforme o runtime escolhido:
   * **Modo atual — Python 3 + `uv` (build mais rápido, sem Poetry):**
     * **Branch:** `main`
     * **Root Directory:** *(em branco)*
     * **Language:** `Python 3`
     * **Build Command:**
       ```bash
       pip install uv && uv sync --frozen --no-group docs --no-group dev --no-group voz && PYTHONPATH=backend/src:rag/iris-rag/pacote .venv/bin/python -c "from iris.rag.bridge import garantir_chunks_locais; garantir_chunks_locais(verbose=False)" && PYTHONPATH=backend/src:rag/iris-rag/pacote .venv/bin/python -c "from iris.eval.verificacoes_qualidade import gerar_pagina; r = gerar_pagina(); assert r['ok'], r"
       ```
     * **Start Command:**
       ```bash
       PYTHONPATH=backend/src:rag/iris-rag/pacote .venv/bin/uvicorn iris.main:app --app-dir backend/src --host 0.0.0.0 --port $PORT
       ```
     * **Health Check Path (Advanced):** `/api/v1/health`
     * **Instance Type:** `Free` (`512 MB RAM`, `0.1 CPU`)
     * *(Observação: sem Poetry — o comando padrão do Render falha ao tentar ler `pyproject.toml` com Poetry. Neste modo nativo não há binário `tesseract-ocr` nem `faster-whisper`.)*
   * **Alternativa — Docker (inclui Tesseract OCR `por` e `faster-whisper`):**
     * Criar o serviço já com **Language:** `Docker`, **Root Directory** em branco e **Dockerfile Path:** `./backend/Dockerfile`.
3. Cadastre as variáveis de ambiente no Render:
   ```env
   IRIS_ENV=production
   IRIS_LLM_PROVIDER=anthropic
   RAG_LLM=anthropic
   IRIS_LLM_MODEL=claude-haiku-5-5
   RAG_LLM_MODELO=claude-haiku-5-5
   IRIS_ANTHROPIC_ESFORCO=low
   RAG_ANTHROPIC_ESFORCO=low
   IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true
   ANTHROPIC_API_KEY=<SUA_CHAVE_ANTHROPIC>
   RAG_BANCO=bm25
   RAG_METODO=bm25
   IRIS_STT_MODEL=tiny
   RAG_PG_DSN=postgresql://postgres.<PROJECT_REF>:<SENHA>@aws-1-sa-east-1.pooler.supabase.com:5432/postgres?sslmode=require
   IRIS_APP_PG_DSN=postgresql://postgres.<PROJECT_REF>:<SENHA>@aws-1-sa-east-1.pooler.supabase.com:5432/postgres?sslmode=require
   IRIS_JWT_SECRET=<SEGREDO_ALEATORIO_64_CHARS>
   IRIS_FRONTEND_URL=https://<seu-app>.vercel.app
   IRIS_CORS_ORIGINS=https://<seu-app>.vercel.app
   IRIS_CORS_ORIGIN_REGEX=^https://iris-[a-z0-9-]+-.*\.vercel\.app$
   IRIS_ADMIN_EMAILS=<seu-email-admin@dominio.br>
   ```
   *(Alternativa sem créditos Anthropic: trocar `IRIS_LLM_PROVIDER=groq`, `RAG_LLM=groq`, `IRIS_LLM_MODEL=llama-3.3-70b-versatile` e informar `GROQ_API_KEY`).*
4. Valide o endpoint de saúde após o build concluir:
   ```text
   https://<seu-servico>.onrender.com/api/v1/health
   ```
   Confirme `"status": "ok"`, `"llm_provider": "anthropic"`, `"external_adaptation_allowed": true` e `"zero_student_database": true`.

---

## 4. Passo 3 — Frontend na Vercel (Hobby)

1. Autorize o app GitHub da Vercel na organização `challenge-2-residencia-ia-grupo-3` (repositório `Iris`).
2. Crie o projeto na Vercel vinculado à branch de produção **`main`** com:
   * **Framework Preset:** `Next.js`
   * **Root Directory:** `frontend`
3. Configure a variável de ambiente para `Production`, `Preview` e `Development`:
   * `NEXT_PUBLIC_API_BASE_URL=https://<seu-servico>.onrender.com` *(sem barra final)*
4. Atualize `IRIS_FRONTEND_URL` e `IRIS_CORS_ORIGINS` no Render com a URL final `.vercel.app` da Vercel.

---

## 5. Fluxo de Promoção para Produção (`dev` → `main`)

1. Todo PR de funcionalidade entra primeiro na branch **`dev`** (passando pelo CI de backend, integração Postgres, frontend e E2E real).
2. Para publicar em produção, abra um **Pull Request `dev` → `main`** (exigido pelo workflow `.github/workflows/enforce-pr-source.yml`).
3. Após o merge na **`main`**, tanto o **Render** quanto a **Vercel** disparam builds e atualizam produção automaticamente.

---

## 6. Checklist de Verificação Pós-Deploy

- [ ] `GET https://<seu-servico>.onrender.com/api/v1/health` responde `200 OK` com `llm_provider: "anthropic"` e `external_adaptation_allowed: true`.
- [ ] Frontend abre na Vercel (`https://<seu-app>.vercel.app`) sem erros de CORS no console do navegador.
- [ ] Etapa 1 sanitiza PII corretamente e Etapa 4 adapta questões usando Claude (Anthropic).
- [ ] Cadastro/login docente opcional grava apenas em `docente.*` no Supabase (sem dados de estudantes).
- [ ] Exportação de material (PDF/DOCX) e Perfil Pedagógico Portátil (`.json`/`.pdf`) funcionam com `Cache-Control: no-store`.

---

## 7. Painel de Qualidade em Produção (Acesso Admin e Modo Somente Leitura)

Quando `IRIS_ENV=production`, a rota raiz do backend (`https://<seu-servico>.onrender.com/`) e as telas de Verificações de Qualidade (`/verificacoes/`) operam com **autenticação de administrador** e **modo somente leitura**:

1. **Lista de administradores (`IRIS_ADMIN_EMAILS`):** informe no Render um ou mais e-mails separados por vírgula correspondentes a contas já cadastradas em `docente.professores` (login local com e-mail e senha).
2. **Proteção de rotas sensíveis:** sem um JWT Bearer de administrador, todas as rotas `/verificacoes/*`, `/api/v1/eval/*`, `/api/v1/rag/*` e `/api/v1/benchmarks/*` retornam `401`/`403` (inclusive para solicitações locais, sem depender de cabeçalhos de proxy). As rotas usadas pelos docentes (`/api/v1/materials/*`, `/api/v1/catalogs/*`, `/api/v1/scaffolding/*`, `/api/v1/agents/*`, `/api/v1/auth/*`, `/api/v1/history/*` e `/api/v1/health`) permanecem intactas.
3. **Modo somente leitura no Render Free (512 MB):** o `bancada.html` é pré-gerado no *Build Command* acima, e ações `POST` de reexecução ou escrita em disco local (`medir`, `gerar`, `rag/build`, `rag-escolar/run`, `rotulo`) são bloqueadas com `403 PRODUCTION_READ_ONLY` para preservar memória, CPU e direitos autorais do corpus.
