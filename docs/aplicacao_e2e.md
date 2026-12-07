# Aplicação Funcional End-to-End — Plataforma Íris

> **Residência em IA — Challenge 2 (Grupo 3 • Turma 1)**  
> **Parceria Institucional:** Universidade de Brasília (UnB) • Lab Livre • Instituto de Pesquisas Eldorado • Softex • MCTI  
> **Equipe (Grupo 3):** Ian Costa Guimarães (`@iancostag`) • Maria Eduarda (`@Madu030`) • Matheus Rosa (`@matheushpr94`) • Samantha Yumi (`@ySamantha`) • Sarah Gleice (`@sarahgleice`)  
> **Aplicação em Produção:** [https://iris-two-tan.vercel.app](https://iris-two-tan.vercel.app) &nbsp;|&nbsp; **API:** [https://iris-95ee.onrender.com/api/v1/health](https://iris-95ee.onrender.com/api/v1/health)  
> **Artefatos de Entrega (Teams — `4_Second Challenge`):** [Documento Técnico em PDF (`semana6_aplicacao_e2e.pdf`)](entregas/semana6_aplicacao_e2e.pdf) • [Vídeo Demonstrativo HD (`demo_aplicacao_e2e.mp4`)](entregas/demo_aplicacao_e2e.mp4)

---

## 1. Visão Geral e Componentes Obrigatórios

Esta entrega consolida a **Aplicação Funcional End-to-End** da plataforma **Íris**, integrando em uma experiência web única, acessível e implantada em nuvem todos os componentes desenvolvidos ao longo do Challenge 2. A solução apoia professores da educação básica e especialistas em AEE na adaptação cirúrgica de atividades escolares para estudantes com **TDAH**, preservando integralmente o currículo (**TRCC $\ge 95\%$**, prevenção de *efeito muleta*) e a privacidade (**Zero-Database de estudantes / LGPD**).

| Componente Obrigatório | Implementação na Plataforma Íris | Referência no Código / Produção |
| :--- | :--- | :--- |
| **1. Interface** | Aplicação Web **Next.js 14** (App Router, Tailwind CSS, **WCAG 2.1 AA** com modo Alto Contraste e Tema Escuro) com fluxo guiado de **5 etapas**, revisão lado a lado, exportação PDF/DOCX, Perfil Pedagógico Portátil (`.json`/`.pdf`) e `/historico` docente opcional. | `frontend/src/app/`, `frontend/src/components/`, publicada em `iris-two-tan.vercel.app` |
| **2. Pipeline RAG** | Recuperação ancorada em evidências científicas curadas (**1.881 chunks** de DUA/CAST, MEC/BNCC e Funções Executivas no TDAH) com filtro estrito por barreira funcional. Opera com busca densa `Qwen3-Embedding-0.6B` + reranker `mminilm` no Docker local (4+ GB RAM) e `BM25` leve em memória no Render Free (512 MB RAM). | `rag/iris-rag/pacote/`, `backend/src/iris/rag/`, `POST /api/v1/rag/search` |
| **3. Banco Vetorial** | **PostgreSQL 17 + `pgvector`** no **Supabase (`sa-east-1`)** em produção (e `pgvector/pgvector:pg16` no `docker-compose.yml`), armazenando `public.iris_trechos` (`vec_mpnet` 768d e `vec_qwen3` 1024d com índices **HNSW**, índice GIN em `barreiras`) e `docente.*` (auth e histórico sanitizado sob **RLS**), mantendo **zero tabelas de estudantes**. | `rag/iris-rag/pacote/banco_pg.py`, `backend/src/iris/storage/`, `docker-compose.yml` |
| **4. Integração com LLM** | Cliente híbrido unificado com governança LGPD (`ADR-11` — *opt-in* explícito + sanitização prévia de PII): **Anthropic Claude** (`claude-haiku-5-5`, esforço `low`, fallback `claude-sonnet-5-5`) em produção, **Ollama** local (`llama3.1:8b`), **Groq** opcional e fallback determinístico seguro (*fail-closed*). | `backend/src/iris/core/llm_client.py`, `backend/src/iris/config.py` |
| **5. Workflow Multiagente Multimodal** | **Multimodalidade:** ingestão de texto, `.pdf`/`.docx`/`.txt`, imagens/scans via **Tesseract OCR (`por`)** + análise de poluição visual e observação docente por voz via **`faster-whisper`** em memória. **Multiagentes (`ADR-12`):** orquestrador sequencial **Extrator Curricular → Estrategista RAG → Adaptador ↔ Auditor** (`max_retries = 2`, TRCC $\ge 95\%$). | `backend/src/iris/agents/`, `backend/src/iris/parsers/`, `backend/src/iris/audio/`, `POST /api/v1/agents/adapt` |
| **6. Logs de Monitoramento** | Logger operacional estruturado **Zero-PII / Zero-Retention** (`iris.operational`) em memória com correlação por `X-Trace-Id`, latência por rota/agente, contagem de tokens, TRCC, provedores efetivos e fallbacks — impedindo por código o registro de enunciados, nomes, CPFs ou termos clínicos. Inclui `GET /api/v1/health` e `scripts/smoke_check.py`. | `backend/src/iris/security/operational_logger.py`, `backend/src/iris/main.py` |
| **7. Tratamento Básico de Erros** | Validação preventiva na interface (ex.: mínimo de 50 caracteres, bloqueio de exportação antes da revisão HITL), contratos HTTP estruturados no FastAPI (`400`, `403`, `404`, `422 TEXT_TOO_SHORT`, `503`), bloqueio de dados clínicos (`RNF-03`), sanitização automática de PII e *circuit-breaker* *fail-closed* (quando o LLM externo falha ou o Auditor reprova, o sistema entrega adaptação segura e aciona revisão humana obrigatória sem erro `500`). | `backend/src/iris/api/routes/`, `backend/src/iris/security/`, `backend/src/iris/agents/orchestrator.py` |

---

## 2. Arquitetura de Alto Nível da Solução

A plataforma opera em arquitetura desacoplada *stateless* para dados de estudantes, combinando processamento de privacidade local (*Privacy by Design*), recuperação científica fundamentada (RAG), colaboração multiagente e revisão humana obrigatória (**Human-in-the-Loop**):

![Arquitetura de Alto Nível End-to-End da Plataforma Íris](figuras/e2e_arquitetura_producao.svg)

### Princípios Arquiteturais Consolidados (`ADR-01` a `ADR-13`)

1. **Zero-Database de Estudantes (`ADR-01`, `ADR-10`, `RNF-01`):** o backend não possui modelos ORM nem tabelas de alunos. A persistência em PostgreSQL é auditada automaticamente no CI (`scripts/audit_zero_database.py`) e restringe-se a `public.iris_trechos` (corpus científico somente leitura) e `docente.*` (autenticação docente e histórico sanitizado pelo `privacy_gate.py`).
2. **Privacy by Default em LLMs Externos (`ADR-11`):** o envio de enunciados a provedores externos exige *opt-in* (`IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true`) e sanitização prévia via `sanitize_pii()`, substituindo nomes, CPFs, telefones, e-mails e escolas por marcadores neutros (`[ESTUDANTE]`, `[CPF]`, `[ESCOLA]`).
3. **Orquestração Sequencial Determinística em Produção (`ADR-12`):** o `MultiAgentOrchestrator` executa os 4 agentes em pipeline controlado com ciclo de auto-correção **Adaptador ↔ Auditor** (`max_retries = 2`), mantendo baixa latência e rastreabilidade completa por questão.
4. **Topologia Híbrida de Produção (`ADR-13`):** publicada com custo zero de infraestrutura (**Vercel Hobby + Render Free Python 3/`uv` + Supabase Free `sa-east-1` + Anthropic API**), mantendo total paridade com o ambiente containerizado completo (`make up` com Docker Compose + `pgvector` denso + OCR + `faster-whisper`).

---

## 3. Stack Tecnológica Utilizada

| Camada | Tecnologias e Bibliotecas | Finalidade |
| :--- | :--- | :--- |
| **Frontend & Acessibilidade** | Next.js 14 (App Router), React 18, TypeScript 5.5, Tailwind CSS 3.4, Lucide Icons, `axe-core` | Interface web docente (Etapas 1–5 e `/historico`), validação WCAG 2.1 AA, modo Alto Contraste e estado *stateless* em `sessionStorage`. |
| **Backend & API** | Python 3.12, FastAPI, Uvicorn, Pydantic v2, `uv` (`pyproject.toml` + `uv.lock`) | API REST `/api/v1/*`, middleware de cabeçalhos *stateless* (`Cache-Control: no-store`, `X-Trace-Id`), CORS restrito e gestão determinística de pacotes (`RNF-11`). |
| **Orquestração & LLMs** | `MultiAgentOrchestrator` (`backend/src/iris/agents/`), Anthropic Messages API (`claude-haiku-5-5` / `claude-sonnet-5-5`), Ollama (`llama3.1:8b`), Groq (opcional), Fallback *fail-closed* | Coordenação dos 4 agentes especializados (Extrator, Estrategista RAG, Adaptador e Auditor) com controle de escopo cirúrgico e prevenção de *efeito muleta*. |
| **RAG & Banco Vetorial** | PostgreSQL 17 + `pgvector` (Supabase / `pgvector:pg16`), `psycopg`, `Qwen3-Embedding-0.6B`, `cross-encoder/mmarco-mMiniLMv2` (`mminilm`), `BM25` (`rank-bm25`), PyMuPDF | Ingestão e recuperação científica dos 1.881 chunks DUA/MEC/TDAH (índices vetoriais HNSW 768d/1024d + fallback lexical leve para 512 MB RAM). |
| **Multimodalidade & Exportação** | `pymupdf` (PDF), `python-docx` (DOCX), `pytesseract` + Tesseract OCR (`por`), `Pillow`, `faster-whisper` (`ctranslate2`, transcrição em memória) | Upload de provas digitais/digitalizadas, análise de poluição visual, ditado de observações pedagógicas por voz e exportação de PDF diagramado/DOCX/Perfil Portátil. |
| **Observabilidade, Segurança & Testes** | `operational_logger.py` (JSON Zero-PII), `pii_scrubber.py`, `privacy_gate.py`, `pytest`, `Vitest`, Testing Library, Playwright, MkDocs Material | Telemetria sem PII, auditoria AST Zero-Database, **1.678 testes de backend** + **339 testes de frontend/WCAG**, E2E automatizado e portal de documentação. |
| **Infraestrutura & CI/CD** | Vercel, Render, Supabase, Docker / Docker Compose, GitHub Actions, GitHub Pages | Deploy contínuo a partir de `main`, previews em PRs, proteção de branch `dev → main` (`enforce-pr-source.yml`) e publicação contínua da documentação. |

---

## 4. Logs de Monitoramento e Tratamento de Erros

### 4.1. Logs Estruturados Zero-PII e Healthcheck

Todas as requisições em `/api/v1/*` recebem um identificador único `X-Trace-Id` e geram eventos estruturados no logger `iris.operational` **sem escrever em disco** e **sem reter texto de enunciados, nomes ou dados clínicos** (chaves sensíveis são filtradas explicitamente em `SENSITIVE_PAYLOAD_KEYS`).

Exemplo real de telemetria emitida durante a validação da aplicação (`scripts/smoke_check.py`):

```json
{"event": "http_request", "trace_id": "c0d3e10d5b26", "method": "POST", "path": "/api/v1/materials/text", "status_code": 200, "latency_s": 0.0023, "latency_ms": 2.3, "error_code": null}
{"event": "http_request", "trace_id": "141da053e528", "method": "POST", "path": "/api/v1/materials/text", "status_code": 422, "latency_s": 0.0032, "latency_ms": 3.18, "error_code": null}
{"event": "agent_execution", "trace_id": "46da3df539e7", "status_code": 200, "nivel": 2, "selected_ids": ["sobrecarga_memoria_trabalho_comandos_multiplos"], "total_questoes": 1, "pii_substituicoes": 0, "total_tokens": 0, "latency_ms": 330.73, "trcc_mean": 1.0, "aprovadas_auditor": 1, "provider": "extractive", "external_llm_used": false, "rag_backend": "bm25", "rerank_top1_score": 54.8346}
```

Resposta real do endpoint de monitoramento em produção (`GET https://iris-95ee.onrender.com/api/v1/health`, `X-Trace-Id: 88c126aea736`):

```json
{
  "status": "ok",
  "environment": "production",
  "zero_student_database": true,
  "llm_provider": "anthropic",
  "llm_model": "claude-haiku-5-5",
  "external_adaptation_allowed": true,
  "rag_backend": "bm25",
  "total_chunks": 1881
}
```

### 4.2. Camadas de Tratamento de Erros e Resiliência

1. **Validação na Interface + Contrato HTTP Estruturado (`422`):** na Etapa 1, textos abaixo de 50 caracteres bloqueiam o botão de envio com contador em tempo real; no backend, `POST /api/v1/materials/text` também valida o contrato e retorna `HTTP 422` estruturado com `X-Trace-Id: 798aaf375923`:
   ```json
   {
     "detail": {
       "detail": "O material deve conter no mínimo 50 caracteres para permitir a análise pedagógica. Quantidade atual: 21 caracteres.",
       "code": "TEXT_TOO_SHORT",
       "field": "text"
     }
   }
   ```
2. **Privacidade e Bloqueio Clínico (`RNF-02` / `RNF-03`):** detecção e mascaramento preventivo de PII antes do avanço para a Etapa 2, e recusa de termos diagnósticos/clínicos no Perfil Portátil e no histórico docente (`privacy_gate.py`).
3. **Fallback *Fail-Closed* no Pipeline Multiagente (evidenciado ao vivo na demo):** durante a gravação em produção (`X-Trace-Id: 73c2798f4f29`), quando a API externa retornou erro de autenticação (`HTTP 401`), o sistema **não interrompeu o fluxo docente nem gerou erro `500`**: ativou automaticamente o modo de reserva determinístico *fail-closed*, manteve 100% dos invariantes curriculares (`verbo_comando_bncc: explicar`, termos intocáveis preservados), recuperou **9 fontes científicas reais do RAG (`[T1]..[T9]`)**, gerou o exercício adaptado em checklist e sinalizou obrigatoriedade de revisão humana (`requer_revisao_humana: true`) na Etapa 5 antes de liberar a exportação.

---

## 5. Instruções de Execução e Implantação

### 5.1. Execução Local Completa via Docker Compose (Recomendado)

Pré-requisitos: **Docker** com plugin **Docker Compose v2** (`docker compose version`).

```bash
# 1. Clonar o repositório e preparar variáveis de ambiente
git clone https://github.com/challenge-2-residencia-ia-grupo-3/Iris.git
cd Iris
cp .env.example .env

# 2. Subir PostgreSQL 16 + pgvector, Backend FastAPI (:8000, com OCR + Voz) e Frontend Next.js (:3000)
make up

# 3. Acessar a aplicação e acompanhar logs em tempo real
# Frontend: http://localhost:3000
# API / Docs: http://localhost:8000/api/v1/health | http://localhost:8000/docs
make logs

# 4. Encerrar containers
make down
```

### 5.2. Execução Local de Desenvolvimento (`uv` + `npm`)

Pré-requisitos: **Python 3.11+**, **`uv`** e **Node.js 20+**.

```bash
# 1. Instalar dependências Python travadas (inclui FastAPI, PyMuPDF, faster-whisper, pytest e MkDocs)
uv sync --frozen
# Opcional — busca vetorial densa com PyTorch + Qwen3 + pgvector:
uv sync --frozen --group rag

# 2. Iniciar Backend FastAPI (porta 8000)
PYTHONPATH=backend/src:rag/iris-rag/pacote uv run --frozen uvicorn iris.main:app --app-dir backend/src --host 127.0.0.1 --port 8000

# 3. Em outro terminal, instalar e iniciar Frontend Next.js (porta 3000)
cd frontend && npm ci && NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000 npm run dev
```

### 5.3. Verificação Automatizada e Qualidade

```bash
uv lock --check                                           # Determinismo de dependências (RNF-11)
uv run --frozen python scripts/audit_zero_database.py     # Auditoria AST Zero-Database (0 violações)
uv run --frozen python scripts/smoke_check.py --skip-api  # Smoke-check completo de ambiente e rotas
PYTHONPATH=backend/src uv run --frozen pytest backend/tests  # 1.678 testes aprovados + 333 subtestes
cd frontend && npx tsc --noEmit && npm test && npm run build # 339 testes Vitest/WCAG + build Next.js
uv run --frozen mkdocs build --strict                     # Compilação estrita da documentação
```

### 5.4. Implantação em Nuvem (Produção Contínua)

O deploy contínuo é disparado automaticamente a cada promoção **`dev → main`** (validada por `.github/workflows/enforce-pr-source.yml`):

1. **Banco Vetorial (Supabase — `sa-east-1`):** PostgreSQL 17 + extensão `vector` (`public.iris_trechos` populada com 1.881 chunks + `vec_mpnet` + `vec_qwen3` via `rag/iris-rag/pacote/banco_pg.py`, além do schema `docente.*` com RLS habilitado). Conexão obrigatória via **Session Pooler IPv4 (porta 5432)** com `?sslmode=require`.
2. **Backend (Render Free — Python 3 + `uv`):** Build com `pip install uv && uv sync --frozen --no-group docs --no-group dev --no-group voz` + pré-geração de `chunks.jsonl`; Start com `uvicorn iris.main:app --host 0.0.0.0 --port $PORT`; Healthcheck em `/api/v1/health`. *(Alternativa com OCR e voz em nuvem: `./backend/Dockerfile` com `INSTALL_TORCH_CPU=true`.)*
3. **Frontend (Vercel Hobby):** `Root Directory: frontend`, Framework `Next.js`, variável `NEXT_PUBLIC_API_BASE_URL=https://iris-95ee.onrender.com`.

> Detalhes completos de variáveis de ambiente e troubleshooting em [Deploy em Nuvem (`deploy_nuvem.md`)](deploy_nuvem.md).

---

## 6. Demonstração Ponta a Ponta e Integração das Entregas Anteriores

### 6.1. Vídeo Demonstrativo Completo (Produção ao Vivo)

O vídeo completo da jornada ponta a ponta foi gravado diretamente sobre a aplicação publicada em produção (`https://iris-two-tan.vercel.app` + `https://iris-95ee.onrender.com`, resolução **1280×720 HD**, duração **1 min 22 s**, formato MP4 H.264):

* **Arquivo de vídeo:** [`docs/entregas/demo_aplicacao_e2e.mp4`](entregas/demo_aplicacao_e2e.mp4)
* **Cenário executado:** acesso em Modo Convidado → validação preventiva de texto curto + contrato HTTP 422 → colagem de avaliação escolar com 3 dados pessoais (escola, nome de aluno e CPF) e mascaramento automático LGPD → seleção cirúrgica de 2 barreiras funcionais de TDAH na Etapa 2 → calibragem Nível 2 e Travas Curriculares na Etapa 3 → execução do pipeline multiagente com RAG (9 evidências científicas citadas) e conferência de integridade na Etapa 4 → revisão lado a lado com aprovação docente (HITL) e exportação real de `atividade-adaptada.pdf` (89,8 KB) na Etapa 5 → painel final de healthcheck, HTTP 422 e log operacional Zero-PII.

### 6.2. Evidências Visuais da Jornada do Usuário (Produção)

| Etapa da Jornada | Evidência Capturada em Produção |
| :--- | :--- |
| **Acesso Docente & Acessibilidade:** tela inicial na Vercel com suporte a Alto Contraste, Tema Escuro, login docente (Supabase) e Modo Convidado 100% em memória. | ![Tela inicial em produção](figuras/e2e_01_login.png) |
| **Etapa 1 — Ingestão & PII Scrubber (LGPD):** detecção e substituição automática de 3 identificadores pessoais (`[ESCOLA]`, `[ESTUDANTE]`, `[CPF]`) antes de qualquer processamento de IA, com pausa de conferência docente. | ![Etapa 1 PII sanitizado](figuras/e2e_02_etapa1_pii.png) |
| **Etapa 2 — Perfil Funcional Cirúrgico & Voz:** seleção granular de 2 barreiras atômicas (preservando autonomia nas demais), entrada multimodal por **Observação por Voz** e painel de **Perfil Pedagógico Portátil**. | ![Etapa 2 Perfil Funcional](figuras/e2e_03_etapa2_perfil.png) |
| **Etapa 3 — Andaime Cognitivo & Travas Curriculares:** calibragem em 3 níveis (Nível 2 — Moderado ativo) com extração automática das travas curriculares inegociáveis. | ![Etapa 3 Nível e Travas](figuras/e2e_04_etapa3_travas.png) |
| **Etapa 4 — Workflow Multiagente + RAG + Auditor:** saída adaptada em checklist numerado + expansão dos agentes **Extrator Curricular (95 ms)** e **Estrategista RAG (9 fontes científicas `[T1]..[T9]` citadas)** + alerta de conferência *fail-closed*. | ![Etapa 4 Multiagentes e RAG](figuras/e2e_05_etapa4_agentes.png) |
| **Etapa 5 — Revisão Lado a Lado (HITL):** comparativo Original × Adaptada editável em tempo real, prévia *"Como o aluno verá"*, justificativa DUA e aprovação questão a questão. | ![Etapa 5 Revisão Lado a Lado](figuras/e2e_06_etapa5_revisao.png) |
| **Etapa 5 — Homologação & Exportação:** após aprovação das 2 questões e confirmação final, desbloqueio dos botões **Exportar PDF** (`atividade-adaptada.pdf`, 89,8 KB) e **Exportar DOCX**. | ![Etapa 5 Exportação](figuras/e2e_07_etapa5_exportacao.png) |
| **Observabilidade, Logs Zero-PII & Erros:** consolidação real do `GET /api/v1/health`, erro estruturado `HTTP 422 (TEXT_TOO_SHORT)` e log operacional `iris.operational` sem retenção de PII. | ![Observabilidade e Logs](figuras/e2e_08_observabilidade.png) |

### 6.3. Evidência de Integração das Entregas Anteriores

| Entrega Anterior | Artefatos Consolidados | Como Opera Integrada na Aplicação E2E |
| :--- | :--- | :--- |
| **Semana 1 — CBL, Requisitos, Privacidade & Métricas** | `docs/cbl.md`, `docs/requisitos_*.md`, `backend/src/iris/security/`, `rag/catalogs/tdah_caracteristicas_funcionais.json` | Governa toda a aplicação: catálogo SSOT na Etapa 2, sanitizador de PII na Etapa 1, auditoria AST Zero-Database no CI (`0` tabelas de estudantes) e TRCC $\ge 95\%$ no Auditor. |
| **Semanas 2 e 3 — Corpus Científico, `pgvector` e Estudo LLM × RAG** | `rag/iris-rag/`, `docs/rag/relatorio.md`, `docs/rag/semana3/relatorio.md`, `public.iris_trechos` (Supabase) | Alimenta o **Agente Estrategista RAG** na Etapa 4 com 1.881 chunks curados de DUA/MEC/TDAH, fornecendo diretivas citadas (`[T1]..[T9]`) que fundamentam as justificativas pedagógicas da Etapa 5. |
| **Semana 4 — Sistema Multiagentes** | `backend/src/iris/agents/`, `docs/sistema_multiagentes.md`, `docs/entregas/semana4_sistema_multiagentes.pdf` | Opera no núcleo da Etapa 4 (`POST /api/v1/agents/adapt`), encadeando Extrator Curricular, Estrategista RAG, Adaptador e Auditor com ciclo de auto-correção e telemetria expansível na UI. |
| **Semana 5 — Multimodalidade (OCR, Visão e Voz)** | `backend/src/iris/parsers/`, `backend/src/iris/audio/`, `frontend/src/components/VoiceObservation.tsx` | Integrada diretamente nas Etapas 1 e 2: upload de fotos/scans (`.png`/`.jpg`/PDFs digitalizados via Tesseract OCR `por`) na Etapa 1 e ditado/envio de áudio (`faster-whisper` em memória com confirmação HITL) na Etapa 2. |
| **Validação Contínua & Qualidade (E2E + WCAG)** | `backend/tests/` (**1.678 passed**), `frontend/tests/` (**339 passed**), `frontend/e2e/smoke.mjs`, `docs/metricas_finais.md` | Garante estabilidade de regressão, acessibilidade WCAG 2.1 AA em todas as rotas, tempo total da jornada abaixo de 3 minutos (`RNF-10`) e rastreabilidade objetiva das métricas. |

### 6.4. Resumo das Métricas Objetivas e Limitações (`RNF-04` a `RNF-08`)

Em conformidade com a exigência de transparência científica do Challenge 2, a tabela abaixo resume a bateria consolidada (`python -m iris.eval.bateria_final`, detalhada integralmente em [Métricas Finais (`metricas_finais.md`)](metricas_finais.md)):

| Requisito | Meta | Situação | Evidência Empírica e Ressalva |
| :--- | :--- | :--- | :--- |
| **RNF-04** (TRCC) | $\ge 95\%$ | **Cumpre (c/ ressalva)** | **TRCC = 1,00** nos Níveis 1, 2 e 3 na saída entregue (garantido pelo Auditor *fail-closed* / reserva por regras; com `llama3.1:8b` local, 55/90 saídas caíram na reserva). |
| **RNF-05** (Legibilidade) | Redução de ASL (N2/N3) | **Cumpre (c/ ressalva)** | $\Delta\text{ASL} = -5{,}50\ [-6{,}92;\,-4{,}09]$ (N2) e $-8{,}36\ [-9{,}51;\,-7{,}20]$ (N3), com IC 95% fora do zero (medido na saída de regras). |
| **RNF-06** (RAGAS) | Faith. $\ge 0{,}90$; Prec. $\ge 0{,}85$; Rel. $\ge 0{,}88$ | **Não cumpre** | Fidelidade atinge/tangencia meta (`haiku` $0{,}905$, `opus` $0{,}950$); precisão de contexto (`qwen3+rerank50`: $0{,}326$) e relevância (`0,678`) permanecem abaixo da meta. |
| **RNF-07** (Latência) | $\le 15\text{ s}$ (N1); $\le 40\text{ s}$ (N2/N3) | **Não cumpre** | Prova de 5 questões sequencial em `ollama/llama3.1:8b`: p95 de **237 s a 464 s** (otimização prevista: cache do Estrategista por prova + paralelização). |
| **RNF-08** (Tokens) | $\le 8.000$ tokens / 5 questões | **Não cumpre** | **31.517 a 31.957 tokens** por ciclo completo (~61–63% concentrados nas chamadas repetidas do Estrategista RAG). |

