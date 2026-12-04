# Validação de Usabilidade Docente (`RNF-10` — Tempo de Tarefa < 3 min)

Este documento registra a validação do requisito **RNF-10** (*Carga Cognitiva Reduzida na Interface do Professor*: o docente deve ser capaz de parametrizar e submeter uma atividade em **menos de 3 minutos / 180 segundos**, em até 5 etapas guiadas e lineares — Issue #154).

Por rigor metodológico, este relatório **separa explicitamente** a **medição automatizada** (baseline técnica de latência de UI + backend, sem tempo cognitivo de leitura humana) da **medição humana** (piloto cronometrado com usuários reais).

---

## 1. Medição Automatizada (Baseline Técnica E2E)

- **Evidência JSON:** `reports/usabilidade_rnf10.json`
- **Executado em:** `2026-12-04T12:26:34.552Z`
- **Comando:** `USABILITY_REPORT_PATH=reports/usabilidade_rnf10.json IRIS_STT_MODEL=tiny node frontend/e2e/smoke.mjs`
- **Ambiente:** Frontend Next.js (build de produção `next start`), Backend FastAPI (`IRIS_LLM_PROVIDER=extractive`, `RAG_BANCO=bm25`, `IRIS_STT_MODEL=tiny`), Chromium headless (Playwright).
- **Critério de cronometragem:** as auditorias automatizadas WCAG 2.1 AA (`axe-core`) rodam no mesmo script E2E, porém **fora** das janelas cronometradas das Etapas 1–5, medindo estritamente a resposta da interface e do backend.
- **Meta RNF-10:** `< 180 s` (3 minutos).

| Etapa / Fluxo Medido | Tempo (s) | Meta RNF-10 | Situação (baseline) |
|---|---:|---:|:---:|
| Etapa 1 — Entrada do material + Sanitização PII + Avanço | **0,13 s** | — | OK |
| Etapa 2 — Confirmação de barreiras funcionais → Etapa 3 | **0,05 s** | — | OK |
| Etapa 3 — Calibração de andaime e travas → Etapa 4 | **0,03 s** | — | OK |
| **Subtotal Parametrização (Etapas 1–3)** | **0,21 s** | **< 180 s** | **Baseline técnica OK** |
| Etapa 4 — Execução Multiagentes (modo determinístico) → Etapa 5 | **0,83 s** | — | OK |
| Etapa 5 — Revisão lado a lado + Homologação HITL | **0,91 s** | — | OK |
| **Fluxo Completo (Etapas 1–5)** | **1,95 s** | **< 180 s** | **Baseline técnica OK** |

### Fluxos Multimodais e Portabilidade Exercitados no Mesmo E2E

| Fluxo Adicional | Tempo (s) | Validação |
|---|---:|---|
| Upload de imagem `.png` / OCR (`atividade_ocr.png`) | 0,03 s *(local)* | Contrato multipart validado localmente (Tesseract ausente no ambiente local); execução OCR real obrigatória no CI (`REQUIRE_MULTIMODAL=1` + `tesseract-ocr-por`). |
| Observação por voz (`observacao_voz_ptbr.wav`, Whisper `tiny`) | **17,83 s** *(cold start)* | Download inicial do modelo + transcrição PT-BR real + 2 características sugeridas e confirmadas via HITL na Etapa 2 (com modelo já em cache, ~3–4 s). |
| Perfil Pedagógico Portátil (`.json` + `.pdf` + reimportação) | **0,86 s** | Exportação JSON anônimo + exportação PDF (PDI) via `/api/v1/perfil/exportar` + reimportação na Etapa 1 restaurando seleção na Etapa 2. |
| Higiene de rotas (`/iris-intro-preview` em produção) | — | HTTP **404** confirmado no build de produção (`next start`). |

> **Ressalva metodológica:** os tempos acima representam a **folga técnica da interface e dos serviços** (~0,21 s nas Etapas 1–3 e ~1,95 s no fluxo completo em modo determinístico, sem overhead de auditoria `axe-core`), deixando mais de **178 segundos** de margem para leitura, decisão pedagógica e revisão humana antes de atingir o teto de 3 minutos do `RNF-10`.

---

## 2. Protocolo de Usabilidade Humana (Piloto Docente — RNF-10)

> **Status (decisão registrada na Issue #154):** a etapa de validação humana cronometrada foi **postergada para execução posterior** (antes da consolidação do relatório final do projeto). Esta entrega conclui a validação técnica automatizada (Seção 1) e deixa o protocolo padronizado abaixo pronto para coleta com participantes reais, preservando o rigor metodológico de não fabricar dados de usuários.

### 2.1. Preparação e Cenário Padronizado
1. **Ambiente:** aplicação rodando em `http://localhost:3000` (build de produção ou Docker `make up`), iniciando na tela `/etapa-1` em Modo Convidado ou conta de teste.
2. **Material padrão entregue ao participante:** texto de atividade escolar fictícia (2 a 5 questões, ex.: `data/benchmarks/prova_padrao_5_questoes_v1.txt` ou avaliação de Ciências sobre fotossíntese) contendo um cabeçalho fictício com nome/escola para observar o sanitizador de PII.
3. **Tarefa solicitada (sem interferência do facilitador):**
   - **Etapa 1:** colar o material (ou enviar arquivo/imagem), conferir a sanitização de PII e avançar.
   - **Etapa 2:** marcar 1 ou 2 características funcionais observadas (ex.: *Múltiplos comandos na mesma questão*) e avançar.
   - **Etapa 3:** escolher o **Nível 2 (Moderado)**, conferir/ajustar a trava curricular e avançar.
   - **Etapa 4:** executar o Sistema Multiagentes e avançar para a revisão.
   - **Etapa 5:** revisar rapidamente as questões lado a lado, aprovar e confirmar a revisão final (HITL).
4. **Regras de ética e cronometragem:**
   - Iniciar o cronômetro no primeiro clique/digitação na Etapa 1; registrar o tempo acumulado ao concluir a **Etapa 3** (*Parametrização*) e ao clicar em **Confirmar revisão final** na **Etapa 5**.
   - Registrar os participantes apenas por código anônimo (`P1`, `P2`, `P3`...) — nunca inserir nomes reais de estudantes (LGPD / `RNF-01`).

### 2.2. Registro do Piloto Cronometrado *(execução posterior)*

| Participante | Perfil (Docente / Licenciando / Par) | Etapa 1 (s) | Etapa 2 (s) | Etapa 3 (s) | **Subtotal Etapas 1–3 (s)** | Etapa 4 (s) | Etapa 5 (s) | **Total Etapas 1–5 (s)** | Meta < 180s? | Concluiu sem ajuda? | Observações / Atritos de UX |
|---|---|---:|---:|---:|---:|---:|---:|---:|:---:|:---:|---|
| P1 | *(a executar)* | — | — | — | **—** | — | — | **—** | *(Sim/Não)* | *(Sim/Não)* | *(ex.: encontrou botão facilmente?)* |
| P2 | *(a executar)* | — | — | — | **—** | — | — | **—** | *(Sim/Não)* | *(Sim/Não)* | |
| P3 | *(a executar)* | — | — | — | **—** | — | — | **—** | *(Sim/Não)* | *(Sim/Não)* | |
| P4 | *(a executar)* | — | — | — | **—** | — | — | **—** | *(Sim/Não)* | *(Sim/Não)* | |
| P5 | *(a executar)* | — | — | — | **—** | — | — | **—** | *(Sim/Não)* | *(Sim/Não)* | |

### 2.3. Síntese do Piloto Humano *(execução posterior)*

- **Status da etapa humana:** **Pendente — execução programada para etapa posterior** (antes da entrega do relatório final).
- **Participantes avaliados (`n`):** `0`
- **Tempo mediano de parametrização (Etapas 1–3):** `— s` *(meta `< 180 s`)*
- **Tempo mediano ponta a ponta (Etapas 1–5):** `— s`
- **Taxa de conclusão sem assistência:** `— %`
- **Principais achados qualitativos:** *(a registrar na execução posterior do piloto)*
