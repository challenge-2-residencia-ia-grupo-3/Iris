# Deploy Gratuito em Nuvem (Arquitetura Completa)

Este guia documenta como publicar a plataforma **Íris** com custo zero mantendo **todos os recursos do MVP ativos** (RAG denso com `pgvector` + reranker `mminilm`, transcrição de voz local com `faster-whisper`, OCR com Tesseract, autenticação/histórico docente opcional e conformidade Zero-Database de estudantes — RNF-01 / ADR-10).

## Arquitetura de Produção (Custo Zero)

| Camada | Serviço (Free Tier) | Papel no Íris |
| :--- | :--- | :--- |
| **Frontend** | **Vercel (Hobby)** | Next.js 14 (`frontend/`), CDN global e HTTPS automático. |
| **Backend** | **Hugging Face Spaces (Docker, CPU Basic — 2 vCPU / 16 GB RAM)** | FastAPI + PyTorch CPU (`Qwen3-Embedding-0.6B` + `mminilm`) + `faster-whisper` + Tesseract OCR. |
| **Banco PostgreSQL + `pgvector`** | **Supabase (Free — 500 MB)** | `public.iris_trechos` (corpus científico público, somente leitura na API) + schema isolado `docente.*` (zero dados de alunos). |
| **LLM** | **Anthropic API (Claude)** | Inferência calibrada dos agentes e do RAG (`claude-haiku-5-5`, esforço `low`, com fallback para `claude-sonnet-5-5`) com opt-in explícito (`IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true`). *(Alternativa gratuita: Groq Cloud).* |

> **Observações dos planos gratuitos:** o Hugging Face Space gratuito hiberna após ~48 h sem tráfego (cold start de ~30–60 s) e o Supabase Free pausa após 7 dias sem consultas.

---

## Passo 1 — Banco PostgreSQL + `pgvector` (Supabase)

1. Crie um projeto no Supabase (região recomendada: **South America / `sa-east-1`**) com a extensão `vector` habilitada e as tabelas `public.iris_trechos` e `docente.*` (com RLS habilitado para bloquear a Data API pública).
2. No painel do Supabase, clique em **Connect → Session Pooler (IPv4, porta 5432)** e copie a URI:
   ```text
   postgresql://postgres.<PROJECT_REF>:<SENHA>@aws-0-sa-east-1.pooler.supabase.com:5432/postgres?sslmode=require
   ```
   > **Importante:** use sempre o **Session Pooler (porta 5432)** com `?sslmode=require`. A conexão direta (`db.<ref>.supabase.co`) é IPv6-only e não é alcançável a partir do Hugging Face Spaces, enquanto o Transaction Pooler (6543) não preserva `SET hnsw.ef_search`.
3. Carregue os ~1.385 chunks científicos e vetores (`mpnet` + `qwen3`) a partir da sua máquina local (reaproveitando os arquivos `.npy` em `rag/iris-rag/pacote/cache/`):
   ```bash
   # PowerShell (Windows)
   $env:RAG_PG_DSN = "postgresql://postgres.<PROJECT_REF>:<SENHA>@aws-0-sa-east-1.pooler.supabase.com:5432/postgres?sslmode=require"
   uv run --group rag python rag/iris-rag/pacote/banco_pg.py

   # Bash (Linux/macOS)
   RAG_PG_DSN="postgresql://postgres.<PROJECT_REF>:<SENHA>@aws-0-sa-east-1.pooler.supabase.com:5432/postgres?sslmode=require" \
     uv run --group rag python rag/iris-rag/pacote/banco_pg.py
   ```

---

## Passo 2 — Chave de API do LLM (Anthropic / Claude)

1. Utilize a chave da API da Anthropic (`ANTHROPIC_API_KEY`) já adotada pela equipe (padrão calibrado nos benchmarks do Íris: `claude-haiku-5-5` com esforço `low`, liberando `k=20` trechos no RAG e regras de esclarecimento/recusa; ou `claude-sonnet-5-5` se desejar).
2. Por padrão de privacidade (ADR-11 / #106), os agentes não enviam prompts a provedores externos sem opt-in explícito: em nuvem, defina `IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true` junto com `IRIS_LLM_PROVIDER=anthropic` e `RAG_LLM=anthropic`.
3. *(Opcional)* Se algum ambiente precisar rodar sem créditos da Anthropic, basta trocar para `IRIS_LLM_PROVIDER=groq`, `RAG_LLM=groq` e informar `GROQ_API_KEY`.

---

## Passo 3 — Backend no Hugging Face Spaces (Docker)

1. Crie um novo Space em [huggingface.co/new-space](https://huggingface.co/new-space):
   - **SDK:** `Docker` → template `Blank`
   - **Hardware:** `CPU basic` (2 vCPU / 16 GB RAM — gratuito)
   - **Visibilidade:** `Public` (necessário para o navegador consumir a API sem token HF)
2. Em **Settings → Variables and secrets** do Space, configure:
   - **Secrets:**
     - `ANTHROPIC_API_KEY`
     - `RAG_PG_DSN` (URI Session Pooler IPv4 do Supabase)
     - `IRIS_APP_PG_DSN` (mesma URI Session Pooler IPv4 do Supabase)
     - `IRIS_JWT_SECRET` (segredo aleatório com >= 32 caracteres)
   - **Variables:**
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
     - *(Opcional para previews da Vercel)* `IRIS_CORS_ORIGIN_REGEX=^https://iris-[a-z0-9-]+\.vercel\.app$`
3. **Publicação automática pelo GitHub Actions:**
   - Em **Settings → Secrets and variables → Actions** do repositório GitHub:
     - Crie o secret `HF_TOKEN` (Access Token com permissão `write` gerado em `huggingface.co/settings/tokens`).
     - Crie a variable `HF_SPACE_REPO` com o slug do Space (ex.: `seu-usuario/iris-backend`).
   - Execute o workflow manual **Deploy Backend (Hugging Face Spaces)** (`.github/workflows/deploy-hf-space.yml`).
4. Valide o endpoint de saúde assim que o Space ficar `Running`:
   ```text
   https://<seu-usuario>-<seu-space>.hf.space/api/v1/health
   ```
   Confirme `"status": "ok"`, `"vector_db_online": true`, `"vector_deps_ready": true`, `"llm_provider": "anthropic"` e `"external_adaptation_allowed": true`.

---

## Passo 4 — Frontend na Vercel

1. Conecte o repositório no painel da Vercel (ou via MCP/CLI da Vercel).
2. Configure **Root Directory** como `frontend`.
3. Adicione a variável de ambiente de produção e preview:
   - `NEXT_PUBLIC_API_BASE_URL=https://<seu-usuario>-<seu-space>.hf.space` *(sem barra final)*
4. Faça o deploy e atualize `IRIS_FRONTEND_URL` e `IRIS_CORS_ORIGINS` no Space com a URL final `.vercel.app` (se ainda não estiver definida).

---

## Checklist de Verificação Pós-Deploy

- [ ] `GET /api/v1/health` retorna `vector_db_online: true` e `available_search_methods` inclui `qwen3+rerank50`.
- [ ] Frontend abre na Vercel sem erros de CORS no console do navegador.
- [ ] Upload/texto na Etapa 1 sanitiza PII corretamente e adapta questões via Anthropic (Claude) na Etapa 4.
- [ ] Observação por voz na Etapa 2 transcreve localmente no backend (`faster-whisper`).
- [ ] Cadastro/login docente opcional grava apenas em `docente.*` (sem dados de estudantes).
