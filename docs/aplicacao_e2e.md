# Aplicação Funcional End-to-End — Plataforma Íris

> **Residência em IA — Challenge 2 (Grupo 3 • Turma 1)**  
> **Parceria Institucional:** Universidade de Brasília (UnB) • Lab Livre • Instituto de Pesquisas Eldorado • Softex • MCTI  
> **Equipe (Grupo 3):** Ian Costa Guimarães (`@iancostag`) • Maria Eduarda (`@Madu030`) • Matheus Rosa (`@matheushpr94`) • Samantha Yumi (`@ySamantha`) • Sarah Gleice (`@sarahgleice`)  
> **Aplicação em Produção:** [https://iris-two-tan.vercel.app](https://iris-two-tan.vercel.app) &nbsp;|&nbsp; **API:** [https://iris-95ee.onrender.com/api/v1/health](https://iris-95ee.onrender.com/api/v1/health)  
> **Artefatos de Entrega (Teams — `4_Second Challenge`):** [Relatório Técnico em PDF (`semana6_aplicacao_e2e.pdf`)](entregas/semana6_aplicacao_e2e.pdf) • [Vídeo Demonstrativo HD (`demo_aplicacao_e2e.mp4`)](entregas/demo_aplicacao_e2e.mp4)

---

## 1. Visão Geral e Cobertura dos Componentes Obrigatórios

Professores da educação básica e especialistas em Atendimento Educacional Especializado (AEE) dispõem de pouco tempo hábil para adaptar provas e atividades para estudantes com TDAH. Quando recorrem a LLMs genéricos sem governança pedagógica, surgem dois riscos recorrentes: a simplificação excessiva ou entrega indireta da resposta (*efeito muleta*) e a exposição de dados pessoais de menores em desacordo com a LGPD.

A Plataforma Íris resolve esse problema por meio de uma jornada web guiada em cinco etapas. O docente envia o material escolar, marca apenas as barreiras funcionais observadas em sala, calibra o nível de andaime cognitivo (Níveis 1, 2 ou 3) preservando as travas curriculares (TRCC $\ge 95\%$) e revisa lado a lado a adaptação antes de exportar o material final, em arquitetura Zero-Database de estudantes.

| Componente Obrigatório | Implementação na Plataforma Íris | Módulos / Endpoints |
| :--- | :--- | :--- |
| **1. Interface** | Aplicação web Next.js 14 (12 rotas compiladas, App Router, Tailwind CSS, WCAG 2.1 AA validada com `axe-core`, Alto Contraste e Tema Escuro) com fluxo guiado em cinco etapas, revisão lado a lado, exportação PDF/DOCX, Perfil Pedagógico Portátil (`.json`/`.pdf`) e `/historico` docente opcional. | `frontend/src/app/`, `frontend/src/components/`, `iris-two-tan.vercel.app` |
| **2. Pipeline RAG** | Recuperação ancorada em 1.881 trechos científicos curados (DUA/CAST, MEC/BNCC e Funções Executivas no TDAH) com filtro estrito por barreira funcional. Opera com busca densa `Qwen3-Embedding-0.6B` + reranker `mminilm` no Docker local ($\ge 4$ GB RAM) e `BM25` em memória no Render Free (512 MB RAM). | `rag/iris-rag/pacote/`, `backend/src/iris/rag/`, `POST /api/v1/rag/search` |
| **3. Banco Vetorial** | PostgreSQL 17 com extensão `pgvector` no Supabase (`sa-east-1`) em produção e `pgvector/pgvector:pg16` no `docker-compose.yml`. Armazena `public.iris_trechos` (`vec_mpnet` 768d e `vec_qwen3` 1024d com índices HNSW e índice GIN em `barreiras`) e `docente.*` sob RLS, mantendo zero tabelas de estudantes. | `rag/iris-rag/pacote/banco_pg.py`, `backend/src/iris/storage/`, `docker-compose.yml` |
| **4. Integração com LLM** | Cliente híbrido unificado governado pela ADR-11 (*opt-in* explícito `IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM` e sanitização prévia de PII): Anthropic Claude (`claude-haiku-5-5`, esforço `low`, fallback `claude-sonnet-5-5`), Ollama local (`llama3.1:8b`), Groq opcional e fallback determinístico *fail-closed*. | `backend/src/iris/core/llm_client.py`, `backend/src/iris/config.py` |
| **5. Workflow Multiagente Multimodal** | Ingestão via `/api/v1/materials/text` e `/api/v1/materials/upload` (`.pdf`, `.docx`, `.txt`, `.png`, `.jpg` com Tesseract OCR `por` e métricas de poluição visual) e observação docente por voz via `POST /api/v1/audio/transcribe` (`faster-whisper` em memória com confirmação HITL). Orquestração sequencial (ADR-12): Extrator Curricular → Estrategista RAG → Adaptador ↔ Auditor (`max_retries = 2`). | `backend/src/iris/agents/`, `backend/src/iris/parsers/`, `backend/src/iris/audio/`, `POST /api/v1/agents/adapt` |
| **6. Logs de Monitoramento** | Logger operacional estruturado Zero-PII e Zero-Retention (`iris.operational`) em memória com correlação por `X-Trace-Id`, latência por rota e agente, contagem de tokens, TRCC, provedores efetivos e fallbacks, bloqueando por código o registro de enunciados, nomes, CPFs ou termos clínicos. | `backend/src/iris/security/operational_logger.py`, `GET /api/v1/health` |
| **7. Tratamento Básico de Erros** | Validação preventiva na interface (mínimo de 50 caracteres e trava HITL pré-exportação), contratos HTTP estruturados (`400`, `403`, `404`, `422 TEXT_TOO_SHORT`, `503`), bloqueio de termos clínicos (`RNF-03`), mascaramento de PII e circuit breaker *fail-closed* sem erro `500`. | `backend/src/iris/api/routes/`, `backend/src/iris/security/`, `backend/src/iris/agents/orchestrator.py` |

---

## 2. Arquitetura de Alto Nível e Decisões Técnicas

A solução adota arquitetura desacoplada e *stateless* para dados de estudantes. A interface publicada na Vercel comunica-se via HTTPS REST (com CORS restrito) com a API FastAPI no Render (ou container Docker local), que coordena ingestão multimodal, sanitização local de privacidade, pipeline multiagente, recuperação RAG e persistência restrita no Supabase.

![Arquitetura de Alto Nível End-to-End da Plataforma Íris](figuras/e2e_arquitetura_producao.svg)

### Princípios Arquiteturais Consolidados (ADR-01 a ADR-13)

1. **Zero-Database de estudantes (`ADR-01`, `ADR-10`, `RNF-01`):** o backend não utiliza ORM nem mantém tabelas para cadastro, nome, CPF ou laudo de alunos. A auditoria estática AST (`scripts/audit_zero_database.py`) valida no CI que a persistência SQL restringe-se ao corpus científico (`public.iris_trechos`) e ao schema docente opcional (`docente.*`), filtrado por `privacy_gate.py`.
2. **Privacy by Default em LLMs externos (`ADR-11`):** o envio de enunciados a provedores externos exige *opt-in* (`IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true`) e sanitização prévia via `sanitize_pii()`, substituindo nomes, CPFs, telefones, e-mails e escolas por marcadores neutros (`[ESTUDANTE]`, `[CPF]`, `[ESCOLA]`).
3. **Orquestração sequencial determinística (`ADR-12`):** em produção, o `MultiAgentOrchestrator` encadeia Extrator Curricular, Estrategista RAG, Adaptador e Auditor com ciclo de auto-correção limitado a duas retentativas (`max_retries = 2`), mantendo rastreabilidade por questão.
4. **Topologia híbrida de produção (`ADR-13`):** no plano gratuito do Render (512 MB de RAM, onde não há memória para PyTorch e embeddings de ~2–3 GB), a API consulta índice lexical `BM25` em memória (`chunks.jsonl`), enquanto o Supabase mantém `public.iris_trechos` com vetores HNSW prontos para ambientes com 4 GB ou mais de RAM (`make up` com Docker Compose ou Cloud Run).

---

## 3. Stack Tecnológica

| Camada | Tecnologias e Bibliotecas | Papel na Solução |
| :--- | :--- | :--- |
| **Frontend e Acessibilidade** | Next.js 14 (App Router), React 18, TypeScript 5.5, Tailwind CSS 3.4, Lucide Icons, `axe-core` | Jornada docente em cinco etapas e `/historico`, conformidade WCAG 2.1 AA, Alto Contraste e estado em `sessionStorage`. |
| **Backend e API** | Python 3.12, FastAPI, Uvicorn, Pydantic v2, `uv` (`pyproject.toml` + `uv.lock`) | API REST `/api/v1/*`, cabeçalhos `Cache-Control: no-store` e `X-Trace-Id`, CORS restrito e build determinístico (`RNF-11`). |
| **Multiagentes e LLMs** | `MultiAgentOrchestrator`, Anthropic Messages API (`claude-haiku-5-5` / `claude-sonnet-5-5`), Ollama (`llama3.1:8b`), Groq, fallback *fail-closed* | Coordenação dos quatro agentes com escopo cirúrgico, preservação curricular (TRCC $\ge 95\%$) e prevenção de efeito muleta. |
| **RAG e Banco Vetorial** | PostgreSQL 17 + `pgvector` (Supabase / `pgvector:pg16`), `psycopg`, `Qwen3-Embedding-0.6B`, `cross-encoder/mmarco-mMiniLMv2` (`mminilm`), `rank-bm25`, PyMuPDF | Indexação e recuperação de 1.881 chunks científicos (HNSW 768d/1024d em ambientes $\ge 4$ GB RAM e BM25 em 512 MB RAM). |
| **Multimodalidade e Exportação** | `pymupdf`, `python-docx`, `pytesseract` + Tesseract OCR (`por`), `Pillow`, `faster-whisper` (`ctranslate2` em memória) | Upload de provas digitais e digitalizadas, análise de poluição visual, transcrição de voz docente e exportação de PDF, DOCX e Perfil Portátil. |
| **Observabilidade, Segurança e Testes** | `operational_logger.py`, `pii_scrubber.py`, `privacy_gate.py`, `pytest`, `Vitest`, Testing Library, Playwright, MkDocs Material | Telemetria Zero-PII, auditoria AST Zero-Database, 1.678 testes de backend, 339 testes de frontend/WCAG e portal de documentação. |
| **Infraestrutura e CI/CD** | Vercel (Hobby), Render (Free Python 3 + `uv`), Supabase (Free `sa-east-1`), Docker Compose, GitHub Actions, GitHub Pages | Deploy contínuo a partir de `main`, previews em PRs e proteção de promoção `dev → main` (`enforce-pr-source.yml`). |

---

## 4. Observabilidade, Logs Zero-PII e Tratamento de Erros

### 4.1. Telemetria Estruturada Zero-PII e Healthcheck

Todas as requisições em `/api/v1/*` recebem um identificador único `X-Trace-Id` e geram eventos estruturados no logger `iris.operational` exclusivamente em memória, sem gravação em disco e filtrando chaves sensíveis definidas em `SENSITIVE_PAYLOAD_KEYS`.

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

Eventos reais emitidos durante a validação automatizada (`scripts/smoke_check.py`):

```json
{"event": "http_request", "trace_id": "c0d3e10d5b26", "method": "POST", "path": "/api/v1/materials/text", "status_code": 200, "latency_s": 0.0023, "latency_ms": 2.3, "error_code": null}
{"event": "http_request", "trace_id": "141da053e528", "method": "POST", "path": "/api/v1/materials/text", "status_code": 422, "latency_s": 0.0032, "latency_ms": 3.18, "error_code": null}
{"event": "agent_execution", "trace_id": "46da3df539e7", "status_code": 200, "nivel": 2, "selected_ids": ["sobrecarga_memoria_trabalho_comandos_multiplos"], "total_questoes": 1, "pii_substituicoes": 0, "total_tokens": 0, "latency_ms": 330.73, "trcc_mean": 1.0, "aprovadas_auditor": 1, "provider": "extractive", "external_llm_used": false, "rag_backend": "bm25", "rerank_top1_score": 54.8346}
```

### 4.2. Camadas de Tratamento de Erros e Resiliência

1. **Validação preventiva na interface e contrato HTTP 422:** textos abaixo de 50 caracteres bloqueiam o envio na Etapa 1 e também são rejeitados pela API com contrato estruturado (`X-Trace-Id: 798aaf375923`):
   ```json
   {
     "detail": {
       "detail": "O material deve conter no mínimo 50 caracteres para permitir a análise pedagógica. Quantidade atual: 21 caracteres.",
       "code": "TEXT_TOO_SHORT",
       "field": "text"
     }
   }
   ```
2. **Privacidade e bloqueio clínico (`RNF-02` / `RNF-03`):** detecção e substituição preventiva de PII na Etapa 1, além de recusa de termos diagnósticos no Perfil Portátil e no histórico docente (`privacy_gate.py`).
3. **Resiliência *fail-closed* comprovada em produção:** durante a gravação ao vivo da demonstração (`X-Trace-Id: 73c2798f4f29`), a API externa Anthropic retornou erro de autenticação (`HTTP 401`). Em vez de falhar com `HTTP 500`, o orquestrador ativou o modo de reserva determinístico *fail-closed*, preservou integralmente os invariantes curriculares (`verbo_comando_bncc: explicar` e termos intocáveis), recuperou nove fontes científicas reais do RAG (`[T1]..[T9]`), gerou o exercício em checklist numerada e exigiu revisão docente obrigatória (`requer_revisao_humana: true`) na Etapa 5 antes de liberar a exportação.

---

## 5. Instruções de Execução e Implantação

### 5.1. Execução Local Completa via Docker Compose (Recomendado)

Pré-requisito: Docker com plugin Docker Compose v2 (`docker compose version`).

```bash
git clone https://github.com/challenge-2-residencia-ia-grupo-3/Iris.git
cd Iris
cp .env.example .env

# Sobe PostgreSQL 16 + pgvector, Backend FastAPI (:8000, com OCR + Voz) e Frontend Next.js (:3000)
make up
make logs
make down
```

### 5.2. Execução Local de Desenvolvimento (`uv` + `npm`)

Pré-requisitos: Python 3.11+, `uv` e Node.js 20+.

```bash
# 1. Instalar dependências Python travadas (adicione --group rag para Qwen3 + pgvector)
uv sync --frozen

# 2. Iniciar Backend FastAPI (porta 8000)
PYTHONPATH=backend/src:rag/iris-rag/pacote uv run --frozen uvicorn iris.main:app --app-dir backend/src --host 127.0.0.1 --port 8000

# 3. Em outro terminal, instalar e iniciar Frontend Next.js (porta 3000)
cd frontend && npm ci && NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000 npm run dev
```

### 5.3. Verificação Automatizada

```bash
uv lock --check                                              # Determinismo de dependências (RNF-11)
uv run --frozen python scripts/audit_zero_database.py        # Auditoria AST Zero-Database (0 violações)
uv run --frozen python scripts/smoke_check.py --skip-api     # Smoke-check de ambiente e rotas
PYTHONPATH=backend/src uv run --frozen pytest backend/tests  # 1.678 testes aprovados + 333 subtestes
cd frontend && npx tsc --noEmit && npm test && npm run build # 339 testes Vitest/WCAG + build Next.js
uv run --frozen mkdocs build --strict                        # Compilação estrita da documentação
```

### 5.4. Implantação Contínua em Nuvem (Topologia de Produção)

O deploy contínuo é disparado automaticamente a cada promoção controlada `dev → main` (validada por `.github/workflows/enforce-pr-source.yml`):

1. **Supabase Free (`sa-east-1`):** PostgreSQL 17 com extensão `vector`, carga dos 1.881 chunks e vetores HNSW via `rag/iris-rag/pacote/banco_pg.py`, schema `docente.*` e RLS habilitado em todas as 5 tabelas. Conexão obrigatória via Session Pooler IPv4 (porta 5432) com `?sslmode=require`.
2. **Render Free (Backend):** runtime Python 3 + `uv` com pré-geração de `chunks.jsonl` no build e healthcheck em `/api/v1/health` (alternativa com OCR e voz em nuvem via `./backend/Dockerfile` com `INSTALL_TORCH_CPU=true`).
3. **Vercel Hobby (Frontend):** `Root Directory: frontend`, framework Next.js e variável `NEXT_PUBLIC_API_BASE_URL=https://iris-95ee.onrender.com`.

> Guia completo de variáveis de ambiente e troubleshooting em [Deploy em Nuvem (`deploy_nuvem.md`)](deploy_nuvem.md).

---

## 6. Demonstração Ponta a Ponta da Jornada do Usuário

### 6.1. Vídeo Demonstrativo em Produção

A jornada completa foi gravada ao vivo sobre a aplicação publicada (`https://iris-two-tan.vercel.app` conectada a `https://iris-95ee.onrender.com` e Supabase), em resolução 1280×720 HD e duração de 1 min 22 s:

* **Arquivo de vídeo:** [`docs/entregas/demo_aplicacao_e2e.mp4`](entregas/demo_aplicacao_e2e.mp4)
* **Cenário executado:** acesso em Modo Convidado, validação preventiva de texto curto e contrato HTTP 422, colagem de avaliação escolar de Ciências com três identificadores pessoais (escola, aluno e CPF), mascaramento automático LGPD, seleção cirúrgica de duas barreiras de TDAH na Etapa 2, calibragem Nível 2 e Travas Curriculares na Etapa 3, execução multiagente com nove evidências RAG na Etapa 4, revisão lado a lado com aprovação docente (HITL) e exportação de `atividade-adaptada.pdf` (89,8 KB) na Etapa 5, seguida do painel consolidado de observabilidade.

### 6.2. Evidências Visuais da Execução em Produção

| Etapa da Jornada | Evidência Capturada em Produção |
| :--- | :--- |
| **Acesso Docente e Acessibilidade:** tela inicial na Vercel com Alto Contraste, Tema Escuro, login docente via Supabase e Modo Convidado 100% em memória. | ![Tela inicial em produção](figuras/e2e_01_login.png) |
| **Etapa 1 — Ingestão e PII Scrubber (LGPD):** detecção e substituição automática de três identificadores pessoais (`[ESCOLA]`, `[ESTUDANTE]`, `[CPF]`) antes do envio à IA. | ![Etapa 1 PII sanitizado](figuras/e2e_02_etapa1_pii.png) |
| **Etapa 2 — Perfil Funcional Cirúrgico e Voz:** seleção de duas barreiras atômicas (preservando autonomia nas demais), entrada por Observação por Voz e Perfil Pedagógico Portátil. | ![Etapa 2 Perfil Funcional](figuras/e2e_03_etapa2_perfil.png) |
| **Etapa 3 — Andaime Cognitivo e Travas Curriculares:** calibragem em Nível 2 (Moderado) com extração automática das travas curriculares inegociáveis. | ![Etapa 3 Nível e Travas](figuras/e2e_04_etapa3_travas.png) |
| **Etapa 4 — Multiagentes, RAG e Auditor:** saída adaptada em checklist numerada, telemetria expansível do Extrator Curricular (95 ms) e Estrategista RAG (9 fontes `[T1]..[T9]`), além do aviso *fail-closed*. | ![Etapa 4 Multiagentes e RAG](figuras/e2e_05_etapa4_agentes.png) |
| **Etapa 5 — Revisão Lado a Lado (HITL):** comparativo Original × Adaptada editável em tempo real, prévia *"Como o aluno verá"* e trava de homologação questão a questão. | ![Etapa 5 Revisão Lado a Lado](figuras/e2e_06_etapa5_revisao.png) |
| **Etapa 5 — Homologação e Exportação:** justificativa vinculada ao DUA II, duas questões aprovadas e desbloqueio de Exportar PDF (`atividade-adaptada.pdf`, 89,8 KB) e Exportar DOCX. | ![Etapa 5 Exportação](figuras/e2e_07_etapa5_exportacao.png) |
| **Observabilidade, Logs Zero-PII e Erros:** consolidação real do `GET /api/v1/health`, rejeição `HTTP 422 (TEXT_TOO_SHORT)` e log `iris.operational` sem retenção de PII. | ![Observabilidade e Logs](figuras/e2e_08_observabilidade.png) |

---

## 7. Integração das Entregas Anteriores

| Entrega Anterior | Artefatos Consolidados | Atuação Integrada na Aplicação E2E |
| :--- | :--- | :--- |
| **Semana 1 — CBL, Requisitos, Privacidade e Métricas** | `docs/cbl.md`, `docs/requisitos_*.md`, `backend/src/iris/security/`, `rag/catalogs/tdah_caracteristicas_funcionais.json` | Fornece o catálogo SSOT da Etapa 2, o gateway local de PII na Etapa 1, o bloqueio clínico (`RNF-03`) e a auditoria AST Zero-Database no CI. |
| **Semanas 2 e 3 — Corpus Científico, `pgvector` e LLM × RAG** | `rag/iris-rag/`, `docs/rag/relatorio.md`, `docs/rag/semana3/relatorio.md`, `public.iris_trechos` (Supabase) | Abastece o Agente Estrategista na Etapa 4 com 1.881 chunks curados (DUA, MEC e TDAH), gerando diretivas citadas `[T1]..[Tn]` e justificativas DUA na Etapa 5. |
| **Semana 4 — Sistema Multiagentes** | `backend/src/iris/agents/`, `docs/sistema_multiagentes.md`, `docs/entregas/semana4_sistema_multiagentes.pdf` | Opera no núcleo da Etapa 4 (`POST /api/v1/agents/adapt`), encadeando Extrator Curricular, Estrategista RAG, Adaptador e Auditor com telemetria expansível. |
| **Semana 5 — Multimodalidade (OCR, Visão e Voz)** | `backend/src/iris/parsers/`, `backend/src/iris/audio/`, `frontend/src/components/VoiceObservation.tsx` | Habilita upload de provas digitalizadas e imagens via Tesseract OCR (`por`) na Etapa 1 e ditado docente por voz (`faster-whisper` com confirmação HITL) na Etapa 2. |
| **Entrega Atual — Aplicação E2E e Nuvem** | `frontend/`, `docs/deploy_nuvem.md`, `docs/aplicacao_e2e.md`, `docs/entregas/semana6_aplicacao_e2e.pdf`, `docs/entregas/demo_aplicacao_e2e.mp4` | Integra toda a jornada docente (Etapas 1–5, `/historico`, exportação PDF/DOCX e Perfil Portátil) em deploy contínuo Vercel + Render + Supabase. |

---

## 8. Estabilidade da Release, Métricas Finais e Limitações

A bateria consolidada de verificação da release comprova: **1.678 testes de backend** (+ 333 subtestes), **339 testes de frontend e acessibilidade WCAG**, **0 violações Zero-Database** (98 arquivos AST auditados), **12/12 rotas Next.js** compiladas sem erros de tipo e **1.881 chunks RAG** ativos em produção.

Em relação aos requisitos não funcionais quantitativos (`docs/metricas_finais.md`):

* **Conformes (verificados deterministicamente):** `RNF-04` (TRCC = `1,00` em 90 execuções `30 × 3` níveis na saída de reserva) e `RNF-05` (redução estatisticamente significativa do ASL: `-5,5` palavras/frase no Nível 2 e `-8,36` no Nível 3, IC 95% via bootstrap).
* **Não conformes e limitações explícitas:** em `RNF-06`, a fidelidade atingiu `0,95` com Claude Opus (`0,905` com Haiku), enquanto a precisão de contexto máxima foi `0,326` (`qwen3+rerank50`, limitada pelo teto `0,821` do gabarito atual); em `RNF-07` e `RNF-08`, o benchmark local de cinco questões com `ollama/llama3.1:8b` excede os tetos de latência e tokens (`31,5k–31,9k` vs. `8.000`). No plano gratuito do Render (512 MB RAM), a busca opera com `BM25` em memória (busca densa `pgvector + Qwen3 + mminilm` e OCR/voz completos rodam no Docker local ou servidor com $\ge 4$ GB RAM). O sistema não diagnostica estudantes e exige revisão docente obrigatória em todas as adaptações.
