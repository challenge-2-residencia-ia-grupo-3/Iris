# Íris — Plataforma Inteligente de Adaptação de Materiais Pedagógicos

> **Residência em IA — Challenge 2 (Grupo 3)**  
> **Parceria:** Universidade de Brasília (UnB) • Lab Livre • Instituto de Pesquisas Eldorado • Softex • MCTI  
> **Metodologia:** Challenge Based Learning (CBL)

---

## 1. Visão Geral do Projeto

O **Íris** é um sistema inteligente desenhado para apoiar professores da educação básica e especialistas em AEE na tomada de decisão e na adaptação personalizada de avaliações, atividades e materiais didáticos para estudantes com **TDAH**.

O sistema supera o empobrecimento curricular gerado por LLMs genéricos ao introduzir:
1. **Barreiras Funcionais > Rótulo Clínico:** Parametrização por dificuldades executivas reais observadas em sala de aula combinadas às potencialidades do aluno.
2. **Andaime Cognitivo (*Scaffolding*) em 3 Níveis + Trava Curricular:** Suporte visual e procedural graduado, com proibição estrita de resolver ou interpretar pelo aluno (*anti-efeito muleta*).
3. **Privacy by Design (Zero-Database & LGPD):** Arquitetura *stateless* sem cadastro de alunos, sanitização local de dados pessoais (PII) e **Perfil Pedagógico Portátil** (`.json`/`.pdf`) local.

---

## 2. Documentação Oficial (MkDocs)

A documentação completa do projeto é compilada e servida via **MkDocs Material**.

### Conteúdo Disponível na Documentação:
* **Visão do Produto:** Justificativa pedagógica, personas, proposta de valor e limites do MVP.
* **Requisitos Funcionais (RF-01 a RF-16):** Especificação técnica completa de entrada de materiais (texto, documentos e voz via `faster-whisper`), parametrização cirúrgica, travas curriculares, motor RAG, multiagentes, revisão lado a lado, exportação PDF/DOCX, Perfil Pedagógico Portátil e histórico docente sanitizado (`ADR-10`).
* **Requisitos Não Funcionais (RNF-01 a RNF-12):** Critérios de privacidade (LGPD / `ADR-11`), latência, WCAG 2.1 AA, modularidade e métricas objetivas (TRCC $\ge 95\%$, Flesch PT-BR e RAGAS).
* **Arquitetura & Decisões (`ADR-01` a `ADR-13`):** Diagramas, fluxo *stateless* Zero-Database de estudantes, roteamento híbrido de LLM sob LGPD (`ADR-11`), decisão sobre orquestração sequencial vs. LangGraph (`ADR-12`) e arquitetura de deploy em nuvem (`ADR-13`).
* **Metodologia CBL:** Big Idea, Essential Question, Guiding Questions e Roadmap de 7 semanas.
* **Catálogo de Skills:** Instruções para agentes e papéis de engenharia/PO.

---

## 3. Gerenciamento do Projeto com UV, Pré-requisitos e Empacotamento

O projeto utiliza exclusivamente o **[uv](https://docs.astral.sh/uv/)** para gerenciamento de dependências e ambientes virtuais Python ultra-rápidos e determinísticos (`RNF-11`).

### Pré-requisitos de Sistema
* **Docker / Docker Compose (recomendado para subir a aplicação completa):** orquestra `PostgreSQL 16 + pgvector` (`public.iris_trechos` do RAG e schema `docente.*` do histórico autenticado — `ADR-10`), API FastAPI (`:8000`) e Frontend Next.js (`:3000`) via `make up` / `make down`. Os alvos usam `docker compose` (Compose v2, como plugin do `docker`); numa instalação que só tenha o binário `docker-compose`, ligue-o como plugin antes (`docker compose version` deve responder).
* **Python 3.11+ e `uv`:** gerenciamento determinístico via `pyproject.toml` e `uv.lock` para rodar testes locais, scripts de avaliação e MkDocs.
* **Node.js 20+ (CI usa Node 24) e `npm`:** necessários para executar `make test-front` ou desenvolvimento local no frontend Next.js 14.
* **Ollama (opcional):** inferência local de LLM (padrão `llama3.1:8b`); sem Ollama nem API configurada, o sistema opera no modo determinístico (`extractive`).
* **Tesseract OCR + idioma `por`:** já vem empacotado automaticamente na imagem Docker do backend (`INSTALL_OCR=true` em [backend/Dockerfile](backend/Dockerfile)) para extração de imagens (`.png`, `.jpg`, `.jpeg`) e PDFs digitalizados/mistos (`#6`); o `faster-whisper` (voz, `#10`) integra o grupo padrão `voz` do `uv`.

```bash
# macOS / Linux (instalação do uv)
curl -LsSf https://astral.sh/uv/install.sh | sh

# Ou via Homebrew (macOS)
brew install uv
```

### OCR local (Tesseract + idioma português `'por'` fora do Docker)
Na execução via Docker (`make up`), o Tesseract OCR com idioma `por` já é instalado no build da imagem. Caso execute scripts ou testes de OCR diretamente na máquina local fora do Docker:

```bash
# macOS (Homebrew)
brew install tesseract tesseract-lang

# Ubuntu / Debian
sudo apt-get update && sudo apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-por

# Conferir instalação e idioma português
tesseract --list-langs | grep -x por
```
*(No Windows, utilize o instalador oficial UB Mannheim marcando o pacote de idioma `Portuguese` e adicione o executável ao `PATH`.)*

### Instalação Reproduzível e Grupos de Dependências (`RNF-11`)

```bash
# Instalação travada padrão (Backend + Docs + Testes + Voz/faster-whisper)
uv sync --frozen

# Incluir também busca densa com embeddings locais (PyTorch + SentenceTransformers + pgvector)
uv sync --frozen --group rag

# Incluir grupo opcional do protótipo LangGraph no Playground (aba Arquitetura)
uv sync --frozen --group grafo

# Instalação enxuta sem reconhecimento de voz (~140 MB a menos)
uv sync --frozen --no-group voz
```

### Comandos Rápidos via `Makefile` (Docker-first)

O `Makefile` prioriza a subida reprodutível da aplicação inteira via **Docker Compose** (`--profile app`), mantendo apenas os 12 alvos essenciais de operação, testes, documentação e bancada de qualidade:

```bash
# 1. Subir aplicação completa via Docker (PostgreSQL + Backend :8000 + Frontend :3000)
make up

# 2. Acompanhar logs dos containers e encerrar a stack
make logs
make down

# 3. Subir ou parar apenas o banco PostgreSQL + pgvector (útil para testes de integração)
make db-up
make db-down

# 4. Testes, verificação e documentação
make check             # Smoke-check de ambiente, catálogo, PII, API, RAG e Extrator
make test              # Suíte completa de testes automatizados do Backend (pytest)
make test-front        # Suíte de testes unitários do Frontend (Vitest + axe-core)
make docs              # Portal de documentação MkDocs em http://127.0.0.1:8001
make qualidade         # Verificações sem modelo da bancada RAG/Agentes
make qualidade-painel  # Painel visual de qualidade em http://127.0.0.1:8777
```

Para o passo a passo completo de testes manuais, consulte [docs/roteiro_testes.md](docs/roteiro_testes.md).

### Deploy Containerizado (Fora de `localhost`)

O repositório disponibiliza [backend/Dockerfile](backend/Dockerfile), [frontend/Dockerfile](frontend/Dockerfile) e o perfil `app` em [docker-compose.yml](docker-compose.yml) para subir PostgreSQL (`pgvector`), API FastAPI (`:8000`) e Frontend Next.js em modo *standalone* (`:3000`):

```bash
# Subir stack completa em containers (PostgreSQL + Backend + Frontend)
make up
# ou: docker compose --profile app up --build -d

# Acompanhar logs / encerrar containers do perfil app
make logs
make down
```

Variáveis recomendadas para deploy em domínio próprio (veja [.env.example](.env.example)):
* `NEXT_PUBLIC_API_BASE_URL`: URL pública do backend vista pelo navegador (passada também em build-time ao frontend).
* `IRIS_FRONTEND_URL` e `IRIS_CORS_ORIGINS`: origens autorizadas no `CORSMiddleware` do backend FastAPI.
* `IRIS_ENV` e `IRIS_JWT_SECRET`: por padrão o `docker-compose.yml` inicia com `IRIS_ENV=development` (segredo efêmero em memória para demo e clone limpo funcionarem de primeira). Em deploy de produção real fora de `localhost`, defina `IRIS_ENV=production` junto com um `IRIS_JWT_SECRET` forte no `.env` (`ADR-10`).
* `IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=false`: mantém envio externo desligado por padrão (`ADR-11`).
* *Build args* opcionais do `backend/Dockerfile`: `INSTALL_VOZ=true|false`, `INSTALL_RAG=false|true`, `INSTALL_TORCH_CPU=false|true`, `INSTALL_OCR=true|false` (`INSTALL_OCR=true` e `INSTALL_VOZ=true` vêm ativados por padrão).

### Deploy em Nuvem (Produção — Branch `main`)

A topologia oficial em nuvem utiliza **Vercel** (Frontend Next.js 14 em `frontend/`) + **Render Free** (Backend FastAPI via Python 3 + `uv`, ou Docker `./backend/Dockerfile`) + **Supabase** (`sa-east-1`, PostgreSQL 17 + `pgvector` para `public.iris_trechos` e `docente.*`, com RLS) + **Anthropic API (Claude `claude-haiku-5-5`)**, com deploy contínuo automático a partir da branch `main` (via PR `dev` → `main`). Consulte o passo a passo completo em [docs/deploy_nuvem.md](docs/deploy_nuvem.md) e o guia operacional para agentes em [AGENTS.md](AGENTS.md).

### Execução Manual Individual (Backend FastAPI, Frontend Next.js e MkDocs)

```bash
# 1. Iniciar a API Backend FastAPI (porta 8000)
uv run --frozen uvicorn iris.main:app --app-dir backend/src --reload --port 8000

# 2. Em outro terminal, iniciar o Frontend Next.js (porta 3000)
cd frontend && npm ci && npm run dev

# 3. Documentação estática (MkDocs)
uv run --frozen mkdocs serve   # ou: uv run --frozen mkdocs build --strict
```

### Gerenciamento de Dependências e Testes com UV

```bash
# Executar a bateria completa de testes do Backend e a auditoria Zero-Database
uv run --frozen pytest backend/tests
uv run --frozen python scripts/audit_zero_database.py
```

---

## 4. Estrutura do Repositório (Separação Backend Python & Frontend Next.js)

```text
iris/
├── AGENTS.md                     # Guia operacional para agentes de IA, guardrails e topologia de deploy
├── .env.example                  # Exemplo padronizado de variáveis de ambiente (inclui CORS e ADR-10/11)
├── docker-compose.yml            # PostgreSQL 16 + pgvector + perfil opcional "app" (backend + frontend)
├── backend/                      # Camada de Backend Python (FastAPI + Agentes + RAG Bridge)
│   ├── Dockerfile                # Imagem de produção Python 3.12 + uv (opções INSTALL_VOZ/RAG/OCR)
│   ├── src/iris/
│   │   ├── config.py             # Configurações centralizadas e guardrails Zero-Database
│   │   ├── main.py               # Entrypoint FastAPI stateless + CORS configurável
│   │   ├── api/routes/           # 10 módulos REST (materials, catalogs, scaffolding, agents, audio, auth, history, perfil, exportacao_material, sessoes)
│   │   ├── audio/                # Transcrição local em memória via faster-whisper (#10)
│   │   ├── auth/                 # Autenticação híbrida local (Argon2id/JWT) + Google OAuth 2.0 (ADR-10)
│   │   ├── core/                 # Cliente híbrido de LLM (Ollama / Anthropic / Groq / Extractive)
│   │   ├── eval/                 # Métricas TRCC, Flesch PT-BR, RAGAS, Golden Benchmark e bancada
│   │   ├── exportacao/           # Gerador de PDF neutro econômico e DOCX editável
│   │   ├── parsers/              # Extratores em memória (.pdf, .docx, .txt), OCR Tesseract + análise visual (#6) e decompositor estrutural
│   │   ├── rag/                  # Ponte (bridge.py) de integração com rag/iris-rag/pacote
│   │   ├── schemas/              # Contratos Pydantic (Catálogo, Materiais, Perfil Portátil, Agentes)
│   │   ├── security/             # Sanitizador preventivo de PII (Zero-Retention) e logs Zero-PII
│   │   └── storage/              # Persistência isolada em schema docente.* + Gate Anti-PII (ADR-10)
│   └── tests/                    # Suíte automatizada do Backend (pytest + integração PostgreSQL real)
├── frontend/                     # Camada de Frontend Web Docente (Next.js 14 + TypeScript + Tailwind CSS)
│   ├── Dockerfile                # Build multi-stage Node 24 Alpine (Next.js standalone)
│   ├── package.json              # Dependências do Next.js, React 18, GSAP e Lucide Icons
│   ├── next.config.mjs           # Proxy reverso para FastAPI + suporte standalone condicional
│   ├── e2e/                      # Smoke E2E real em Chromium (Playwright)
│   ├── tests/                    # Suíte Vitest + Testing Library + axe-core (WCAG 2.1 AA)
│   └── src/
│       ├── app/                  # App Router (/, /etapa-1 a /etapa-5, /historico, /auth/callback)
│       ├── components/           # Componentes acessíveis WCAG 2.1 AA e Stepper de 5 etapas
│       └── services/             # Clientes HTTP e estado stateless em sessionStorage
├── docs/                         # Documentação oficial do projeto (MkDocs Material)
├── rag/                          # Subsistemas de Conhecimento Científico e Catálogos Modulares (#39)
├── scripts/                      # Setup reproduzível (start_all.sh), smoke_check.py e auditoria Zero-DB
├── Makefile                      # Automação de setup, demo offline, testes, docs e Docker
├── mkdocs.yml                    # Configuração do MkDocs Material
├── pyproject.toml                # Especificação unificada de dependências Python (UV)
└── README.md                     # Visão geral rápida do repositório
```
