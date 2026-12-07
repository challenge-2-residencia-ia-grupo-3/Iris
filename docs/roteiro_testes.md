# Roteiro Guiado de Testes Manuais e Validação do `Makefile` — Íris

Este guia permite testar **de ponta a ponta** tudo o que já foi implementado no projeto Íris até o momento — validando os comandos do `Makefile`, as interfaces web (Next.js e Playground FastAPI), as rotas da API, a base científica RAG, as métricas de avaliação e o novo **Agente Extrator Curricular (#17)**.

---

## 1. Mapa do que Já Está Implementado vs. O que Entra a Seguir

```mermaid
flowchart LR
    subgraph Pronto["Já Implementado e Testável Agora"]
        E1["Etapas 1–5 Web (Next.js :3000)<br/>Upload, Seleção, Calibração, Agentes e Revisão"]
        PII["Gateway PII (#34)<br/>Descarte Zero-Retention"]
        DEC["Decompositor Estrutural (#5, #53)"]
        CAT["Catálogo TDAH (#39)<br/>10 Características + Schema"]
        RAG["Motor RAG & Playground (:8000)<br/>LangGraph + 16 Verificações de Qualidade"]
        AGENTS["Sistema Multiagentes (#15–#19)<br/>Extrator, Estrategista, Adaptador & Auditor"]
        EVAL["Avaliação Reproduzível<br/>make test + make qualidade"]
    end

    E1 --> PII --> DEC --> CAT --> RAG --> AGENTS --> EVAL
```

---

## 2. Preflight: Validando o Ambiente e o `Makefile`

Execute todos os comandos dentro da pasta `iris/`:

### Passo 2.1 — Conferir os comandos disponíveis
```bash
make help
```
* **Resultado esperado:** Exibe os 12 alvos essenciais (`make up`, `make down`, `make logs`, `make db-up`, `make db-down`, `make test`, `make test-front`, `make check`, `make docs`, `make qualidade`, `make qualidade-painel` e `make help`).

### Passo 2.2 — Smoke-check completo de ambiente, API, PII, RAG, Extrator e Multiagentes
```bash
make check
```
* **O que valida automaticamente:**
  1. Pacotes Python no `.venv` (`fastapi`, `uvicorn`, `pydantic`, `pymupdf`, `python-docx`, `rank_bm25`).
  2. Presença de `node`, `npm`, `frontend/node_modules`, `faster_whisper` (voz — `#10`) e diagnóstico opcional de `tesseract` (OCR — `#6`).
  3. Status do daemon Ollama local e modelos instalados (ex.: `llama3.1:8b`).
  4. Carga do catálogo JSON (`#39`), `chunks.jsonl` e 30 questões do Golden Benchmark (`#45`).
  5. Endpoints REST (`/api/v1/health`, `/api/v1/catalog`, `/api/v1/materials/text` com sanitização de PII e validação `< 50` chars, `/api/v1/rag/search`, `/api/v1/eval/metrics`, `/api/v1/eval/extractor-analytics` e `POST /api/v1/agents/adapt` em modo `extractive`).
  6. Cálculo de TRCC determinístico (`#52`), Flesch PT-BR (`#40`/`#45`) e extração com `CurriculumExtractorAgent` (`#17`).
* **Resultado esperado:** Todas as linhas obrigatórias marcadas com `[OK]` e mensagem final `RESULTADO: TUDO ÍNTEGRO E PRONTO PARA TESTE MANUAL!`.

### Passo 2.3 — Bateria completa de testes automatizados e auditoria Zero-DB
```bash
# Backend (pytest — 1.450+ casos coletados)
uv run --frozen pytest backend/tests

# Auditoria AST Zero-Database / Stateless (RNF-01)
uv run --frozen python scripts/audit_zero_database.py

# Frontend (tipagem TypeScript + 315+ casos Vitest/axe-core + build de produção)
make test-front
cd frontend && npx tsc --noEmit && npm run build

# E2E Real Multimodal, Perfil Portátil, Higiene de Rotas (/iris-intro-preview -> 404) e Usabilidade RNF-10 (< 3 min)
USABILITY_REPORT_PATH=reports/usabilidade_rnf10.json IRIS_STT_MODEL=tiny node frontend/e2e/smoke.mjs
```
* **Resultado esperado:** Suítes backend e frontend sem regressões, compilação Next.js limpa, auditoria Zero-DB reportando `0 modelos ORM ou tabelas de estudantes encontrados` e E2E validando fluxo completo + OCR + voz + Perfil Portátil + telemetria em `reports/usabilidade_rnf10.json` (protocolo de piloto docente em `reports/usabilidade_rnf10.md`).

---

## 3. Subindo a Plataforma Completa via Docker (`make up`)

### Passo 3.1 — Subir a stack containerizada (`make up`)
```bash
make up
```
* **O que o `make up` (`docker compose --profile app up --build -d`) faz automaticamente:**
  1. Constrói e inicia `iris-pgvector` (`PostgreSQL 16 + pgvector`), `iris-backend` (`:8000`, com **Tesseract OCR `por`** e `HEALTHCHECK` em `/api/v1/health`) e `iris-frontend` (`:3000`, Next.js *standalone*).
  2. Permite acompanhar os logs em tempo real com `make logs` e encerrar todos os containers com `make down`.
  3. Caso precise subir apenas o banco vetorial/histórico para rodar testes de integração localmente, use `make db-up` / `make db-down`.

### Passo 3.2 — Modo determinístico padrão vs. Ollama/API no Docker
Por padrão no `docker-compose.yml`, o container `iris-backend` inicia em modo determinístico/offline (`IRIS_LLM_PROVIDER=extractive`, `RAG_LLM=extractive`, `RAG_BANCO=bm25`), garantindo execução ponta a ponta das Etapas 1 a 5 sem depender de chaves externas ou GPU.
* Para usar o **Ollama nativo** do host a partir dos containers, configure `IRIS_LLM_PROVIDER=ollama` e `RAG_LLM=ollama` no `.env` (`OLLAMA_URL` já aponta para `http://host.docker.internal:11434`).
* Para rodar API externa, defina `ANTHROPIC_API_KEY` (e, se autorizado institucionalmente conforme `ADR-11`, `IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true`) antes de `make up`.

---

## 4. Roteiro de Testes na Interface Web (Next.js + FastAPI)

Com o `make up` ativo, teste os dois portais web:

### 4.1. Portal Docente Oficial (Next.js — `http://localhost:3000`)
1. **Tela de Acesso (`/`):**
   * Teste o botão de **Alternar Modo Escuro/Claro** e o **Alto Contraste** (WCAG 2.1 AA).
   * Acesse como **Modo Convidado** (*stateless* em memória) ou autentique com **Login Local / Google OAuth** (`ADR-10`, quando o PostgreSQL `pgvector` estiver ativo).
2. **Etapa 1 (`/etapa-1`) — Entrada de Material Didático, PII e OCR (`#4`, `#5`, `#6`, `#34`):**
   * **Validação `< 50` chars:** digite menos de 50 caracteres e confirme a mensagem `TEXT_TOO_SHORT`.
   * **Sanitizador de PII (`#34`):** use o exemplo pré-carregado ou cole cabeçalho com `Aluno:`, `CPF:`, `E-mail:`, `Tel:` e confirme substituição por `[ESTUDANTE]`, `[CPF]`, `[EMAIL]`, `[TELEFONE]`.
   * **Upload (`.txt`, `.docx`, `.pdf`, `.png`, `.jpg`, `.jpeg`), OCR e Decomposição (`#5`, `#6`):** arraste um arquivo textual, uma imagem (`.png`/`.jpg`/`.jpeg`) ou um PDF digitalizado/misto, valide o indicador visual/OCR local em português (requer Tesseract + idioma `por`) e confirme a rejeição orientativa para formatos não suportados (ex.: `.csv`, `.exe`).
3. **Etapa 2 (`/etapa-2`) — Perfil Funcional, Potencialidades e Voz (`#8`, `#9`, `#10`):**
   * Selecione uma ou mais características funcionais atômicas no catálogo TDAH (e verifique que avançar sem nenhuma seleção é bloqueado).
   * Teste preencher potencialidades/interesses (`#9`) e, opcionalmente, gravar/enviar um áudio de até 60 s (`#10`) para pré-seleção com confirmação docente (*Human-in-the-Loop*).
4. **Etapa 3 (`/etapa-3`) — Calibragem de Andaimes e Travas Curriculares (`#12`, `#13`):**
   * Alterne entre os Níveis 1, 2 e 3, defina termos/conceitos da Trava Curricular e valide o alerta preventivo anti-muleta.
5. **Etapa 4 (`/etapa-4`) — Sistema Multiagentes e Transparência LGPD (`#15`–`#19`, `#106`):**
   * Confira o aviso de privacidade exibido antes da execução (`ADR-11`: local por padrão; aviso explícito caso o provedor externo esteja habilitado).
   * Marque opcionalmente **"Demonstrar ciclo de auto-correção"** e clique em **"Executar Sistema Multiagentes"**, inspecionando os 4 cards (`Extrator`, `Estrategista RAG`, `Adaptador` e `Auditor`).
6. **Etapa 5 (`/etapa-5`) — Revisão Lado a Lado, Exportação e Perfil Portátil (`#21`–`#31`):**
   * Compare o original e a minuta adaptada, consulte as justificativas pedagógicas DUA, edite livremente e aprove.
   * Exporte o material adaptado em **PDF** (com cabeçalho escolar neutro) e **DOCX**.
   * Exporte o **Perfil Pedagógico Portátil** (`.json` / `.pdf` anônimo) e teste reimportá-lo no início do fluxo para restaurar características e histórico de eficácia.
7. **Histórico Docente (`/historico`) — (`#126`, autenticado):**
   * Para docente autenticado, valide listagem, duplicação, reabertura na Etapa 5 e re-download das atividades sanitizadas (sem dados de alunos).

### 4.2. Playground RAG & API Swagger (`http://127.0.0.1:8000`) — Issues `#16`, `#39`, `#42`, `#43`
1. Abra `http://127.0.0.1:8000` no navegador.
   * *Esperado:* Badge superior mostra `LLM: ollama (...) | Ollama: ONLINE | Zero-DB: true`.
   * *Painel de Métricas:* Exibe as **6 métricas Íris** (Recall@5 `0.42`, MRR, Frases Sustentadas `86.1%`, 0 citações inválidas, Kappa) e as **7 métricas RAGAS** (0 a 10).
2. **Teste de Busca Filtrada por Característica (`#39` + `#16`):**
   * Selecione uma característica no dropdown (ex.: *Comandos múltiplos conjugados*), escolha o Nível `2` e clique em buscar.
   * *Esperado:* Exibe as ações permitidas, restrições de escopo e os trechos científicos recuperados `[T1..T5]` do DUA/MEC.
3. **Teste de Geração ao Vivo no Llama 3:**
   * Digite uma dúvida pedagógica e acione a resposta ao vivo.
   * *Esperado:* Resposta gerada pelo Llama 3 local com citações `[Tn]` verificadas automaticamente.
4. **Documentação OpenAPI (Swagger):**
   * Acesse `http://127.0.0.1:8000/docs` e confira todos os endpoints agrupados (`materials`, `catalogo`, `rag`, `eval`, `infra`), incluindo `GET /api/v1/eval/extractor-analytics`.

---

## 5. Roteiro de Testes no Terminal (CLI, Bancada de Qualidade e MkDocs)

### 5.1. Central Interativa do RAG (`./rag/setup_rag.sh --menu`) — Issues `#16` e `#42`
```bash
./rag/setup_rag.sh --menu
```
* **Sugestão de validação no menu:**
  * Opção `1`: Visualizar as tabelas completas de métricas (Íris + RAGAS).
  * Opção `2`: Rodar 1 consulta RAG ao vivo no Llama 3.
  * Opção `3`: Digitar uma pergunta pedagógica livre e conferir a auditoria de citações `[T1..T5]`.
  * Opção `0`: Sair.

### 5.2. Central Interativa do Agente Extrator Curricular (`test_curriculum_extractor_cli.py`) — Issue `#17`
```bash
PYTHONPATH=backend/src:rag/iris-rag/pacote uv run --frozen python scripts/test_curriculum_extractor_cli.py --menu
```
* **Sugestão de validação no menu (opções 1 a 7):**
  * **Opção `1` (Casos padrão):** Roda Ciências (fotossíntese) e Matemática (equação $3x + 12 = 30$), mostrando `verbo_comando_bncc`, `conceitos_obrigatorios`, `termos_tecnicos_intocaveis`, `alerta_anti_muleta` e a linha de telemetria (`total`, `inferência`, `cold_load`, `tok/s`).
  * **Opção `2` (Golden Benchmark):** Liste as questões (`s`) e teste `Q01` (Português), `Q10` (Matemática) ou `Q25` (História) comparando com a trava de referência.
  * **Opção `3` (Questão livre):** Cole qualquer enunciado seu (mín. 15 caracteres), informe disciplina e ano escolar e inspecione os invariantes extraídos.
  * **Opção `4` (Benchmark em lote Zero-Hint):** Teste rodar `5` questões (ou todas as `30`) para ver o `warmup` eliminar o *cold start* e gerar a tabela por disciplina, faixa etária e tipo de comando.
  * **Opção `5` (Analytics Dinâmico):** Filtre os logs gravados em `reports/extractor_telemetry.jsonl` por disciplina (ex.: `Matemática`), faixa etária (ex.: `11-12` ou `Fund. I`) ou comando conjugado (`s`/`n`).
  * **Opção `6`:** Roda os 11 testes unitários específicos de `test_curriculum_extractor.py`.
  * **Opção `7`:** Permite alternar em tempo de execução entre `ollama`, `groq` ou `extractive`.

> **Atalhos diretos sem abrir menu:** passe `--benchmark` ou `--analytics` ao script `scripts/test_curriculum_extractor_cli.py`.

### 5.3. Demonstração, Auditoria Multiagentes e Bancada de Qualidade (`#15` a `#19`)
```bash
PYTHONPATH=backend/src:rag/iris-rag/pacote uv run --frozen python scripts/demo_multiagentes.py --demo
PYTHONPATH=backend/src:rag/iris-rag/pacote uv run --frozen python -m iris.eval.multiagentes_ciclo --provider eco
make qualidade
```
* **O que executa:**
  * `scripts/demo_multiagentes.py --demo`: roda os 4 agentes colaborando em sequência (`Extrator` $\rightarrow$ `Estrategista RAG` $\rightarrow$ `Adaptador` $\leftrightarrow$ `Auditor`) em dois cenários (aprovação direta e ciclo de auto-correção).
  * `iris.eval.multiagentes_ciclo`: avalia os 4 agentes em lote no `golden_benchmark.json` (aceita `--provider eco|ollama|anthropic|groq --limite N`) e gera `reports/multiagentes_ciclo.{json,md}`.
  * `make qualidade` / `make qualidade-painel`: executa as 16 verificações da bancada com os 6 portões automáticos (`http://127.0.0.1:8777`). Consulte os detalhes em [Como Auditamos os Agentes](auditoria_agentes.md).
* **Na interface Web:** Após percorrer as Etapas 1, 2 e 3 em `http://localhost:3000`, avance para `/etapa-4` para acionar `POST /api/v1/agents/adapt` e visualizar os 4 agentes na tela antes da revisão na `/etapa-5`.

### 5.4. Portal de Documentação MkDocs (`make docs`) — Issues `#41`, `#47`, `#51`
```bash
make docs
```
* Acesse `http://127.0.0.1:8001` e valide que todas as páginas (Visão do Produto, RF/RNF, Backlog & Rastreabilidade com Seção 2.3, Arquitetura com Seção 2.4 e 7.4, Relatório RAG, Skills e este Roteiro de Testes) renderizam incluindo os diagramas Mermaid e fórmulas LaTeX.

