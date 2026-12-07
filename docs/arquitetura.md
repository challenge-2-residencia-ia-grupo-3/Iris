# Arquitetura e Decisões Técnicas — Íris

## 1. Visão Geral da Arquitetura

A plataforma **Íris** adota uma arquitetura modular orientada a serviços, fundamentada no princípio de *Privacy by Design* e conformidade com a LGPD. O sistema **não persiste cadastros, nomes, laudos ou perfis identificáveis de estudantes** em banco de dados centralizado (*Zero-Student-Database*), delegando a continuidade por aluno ao **Perfil Pedagógico Portátil** mantido localmente pelo professor. Para reduzir o retrabalho docente sem violar a LGPD, a plataforma oferece autenticação opcional (cadastro local no PostgreSQL ou Google OAuth 2.0) para salvar o **histórico de atividades pedagógicas sanitizadas** do próprio professor em schema isolado (`docente.*`), preservando o Modo Convidado 100% em memória.

```mermaid
flowchart TD
    subgraph Cliente["Camada de Interface Docente (Web)"]
        AuthUI["Login Local / Google OAuth<br/>(ou Modo Convidado em memória)"]
        UI["Interface Web (WCAG 2.1 AA)<br/>Fluxo Guiado de 5 Etapas"]
        Review["Revisão Lado a Lado<br/>(Human-in-the-Loop)"]
        HistoryUI["Minhas Atividades (/historico)<br/>CRUD, Duplicação e Re-download"]
        Export["Exportador de Materiais<br/>(PDF Neutro / DOCX Editável)"]
    end

    subgraph Ingestao["Subsistema de Ingestão & Entrada Multimodal"]
        TextDocIn["Entrada de Texto & Documentos<br/>(.pdf, .docx, .txt)"]
        OCR_VLM["OCR & Análise Visual (Semana 5)<br/>(Digitalizações de Provas e Poluição Visual)"]
        STT_Audio["Transcrição de Áudio (Semana 5)<br/>(Observações Docentes via Voz)"]
    end

    subgraph Gateway["Segurança & Governança de Dados Local"]
        PII["Sanitizador Preventivo de PII<br/>(Zero-Retention: Descarte Imediato)"]
        Parser["Parser & Decompositor Estrutural<br/>(Enunciados, Comandos, Alternativas)"]
    end

    subgraph Core["Motor de Adaptação Inteligente (Multiagentes)"]
        AgCurriculo["1. Agente Extrator Curricular<br/>(Invariantes da Trava Curricular)"]
        AgEstrategia["2. Agente Estrategista RAG<br/>(Filtro Estrito por id_caracteristica)"]
        AgAdaptador["3. Agente Adaptador Pedagógico<br/>(Isolamento de Escopo: Andaime 1, 2 ou 3)"]
        AgAuditor["4. Agente Auditor de Integridade<br/>(TRCC >= 95%, Nível e Não-Intrusividade)"]
        CircuitBreaker{"Circuit Breaker<br/>(max_retries = 2)"}
    end

    subgraph RAG_KB["PostgreSQL 16 (Schemas Isolados)"]
        PgVector[("Schema public: iris_trechos<br/>pgvector RAG (Somente leitura na API)")]
        PgDocente[("Schema docente: professores, oauth,<br/>atividades_historico (Zero dados de alunos)")]
        KB_Docs["Manuais MEC • DUA / CAST<br/>Artigos Científicos: Funções Executivas TDAH"]
        EDA_Corpus["Análise Exploratória do Corpus (EDA)<br/>(Balanceamento e Metadados)"]
    end

    subgraph Portabilidade["Continuidade Pedagógica Descentralizada"]
        PortProfile[("Perfil Pedagógico Portátil<br/>.json / .pdf Local e Anônimo")]
    end

    AuthUI --> UI
    AuthUI --> HistoryUI
    UI --> TextDocIn
    UI --> OCR_VLM
    UI --> STT_Audio

    TextDocIn --> Gateway
    OCR_VLM --> Gateway
    STT_Audio --> Gateway

    Gateway --> PII
    PII --> Parser
    Parser --> Core

    KB_Docs --> EDA_Corpus
    EDA_Corpus --> PgVector

    AgCurriculo --> AgEstrategia
    AgEstrategia <--> PgVector
    AgEstrategia --> AgAdaptador
    AgAdaptador --> AgAuditor

    AgAuditor --> CircuitBreaker
    CircuitBreaker -- "Reprovação (Tentativas <= 2)" --> AgAdaptador
    CircuitBreaker -- "Aprovação ou Esgotamento de Tentativas" --> Review

    Review -->|"Gate Anti-PII & Anti-Clínico"| PgDocente
    PgDocente --> HistoryUI
    HistoryUI -->|"Reabrir na Etapa 5"| Review
    HistoryUI --> Export
    Review --> Export
    Review -.-> PortProfile
    PortProfile -.-> UI
    Export --> UI
```

---

## 2. Detalhamento dos Componentes

### 2.1. Gateway de Privacidade: Sanitizador Preventivo de PII (*Zero-Retention Scrubber*)
A Íris **não gerencia, não solicita e não armazena documentos civis ou dados cadastrais de estudantes (como CPF, RG ou número de matrícula)**. A plataforma processa exclusivamente materiais curriculares (avaliações, exercícios) e notas pedagógicas informadas pelo professor.

No entanto, para prevenir que professores submetam acidentalmente avaliações antigas contendo nomes de estudantes no cabeçalho ou citem nomes próprios em transcrições de voz (ex.: *"O aluno Gabriel perde o foco em enunciados longos"*), a camada de segurança atua localmente antes de qualquer requisição externa a modelos de linguagem:
* **Detecção Heurística Local:** Executa expressões regulares e modelos compactos de reconhecimento de entidades (NER) para localizar nomes próprios de pessoas ou menções institucionais isoladas.
* **Descarte Imediato (*Zero-Retention*):** O dado identificado é permanentemente substituído por marcadores genéricos (`[ESTUDANTE]`, `[ESCOLA]`).
* **Inexistência de Dicionário de Restauração:** Não é mantida nenhuma tabela ou mapa de reidratação em memória no servidor para restaurar nomes originais, eliminando qualquer risco de persistência residual ou exfiltração de dados identificáveis.
* **Formatação de Cabeçalho Escolar Neutro:** Ao gerar a versão final para impressão, a plataforma insere um cabeçalho padrão em branco para preenchimento manual em sala de aula:
  ```text
  Estudante: __________________________________________________ Data: ___/___/______
  Turma: ______________ Professor(a): _____________________________________________
  ```

### 2.2. Subsistema de Ingestão e Entrada Multimodal (Semana 5)
Permite a entrada de materiais pedagógicos em múltiplos formatos, reduzindo o atrito de redigitação:
1. **Parser de Documentos Textuais:** Processamento direto de textos colados ou arquivos nos formatos `.pdf`, `.docx` e `.txt`, dividindo deterministicamente enunciados, comandos, alternativas e textos de apoio.
2. **OCR e Análise Visual de Provas:** Módulo de visão computacional voltado para digitalizações e fotos de avaliações impressas. Identifica o conteúdo textual e mapeia métricas de poluição visual (densidade de caixas, proximidade de imagens distratoras).
3. **Transcrição de Observações em Áudio:** Módulo de conversão fala-texto (Speech-to-Text) para transcrição de relatos empíricos do professor sobre o comportamento funcional do estudante, passando pelo sanitizador de PII antes de alimentar o perfil pedagógico.

### 2.3. Sistema Multiagentes de Adaptação com Isolamento de Escopo (Semana 4)
Para evitar que uma única instrução genérica resulte em empobrecimento curricular ou infantilização, a adaptação pedagógica é segmentada em quatro agentes autônomos e cooperativos:

1. **Agente Extrator Curricular:**
   * **Entradas:** Material didático bruto + declaração de Travas Curriculares pelo professor.
   * **Atribuição:** Analisa o material original, extrai os conceitos científicos essenciais, vocabulário técnico e competências avaliativas (invariantes curriculares).
   * **Saída:** Contrato de invariantes conceituais obrigatórios para a questão.

2. **Agente Estrategista Psicopedagógico (RAG):**
   * **Entradas:** Características atômicas ativadas (`id_caracteristica`) + Nível de andaime selecionado (1, 2 ou 3) + Invariantes curriculares.
   * **Atribuição:** Realiza a busca vetorial no corpus científico aplicando filtro de metadados estrito à característica observada. Se o docente selecionou apenas *Dificuldade de sustentação atencional em textos contínuos*, o agente recupera exclusivamente evidências do DUA sobre fragmentação visual e formatação em blocos, sem resgatar estratégias para outras áreas.
   * **Saída:** Diretiva psicopedagógica com citações teóricas da literatura curada.

3. **Agente Adaptador Pedagógico:**
   * **Entradas:** Material original + Diretiva psicopedagógica + Invariantes curriculares.
   * **Atribuição:** Aplica as intervenções de andaime (*scaffolding*) respeitando a **Regra de Isolamento de Escopo**. É terminantemente proibido de alterar o vocabulário das travas curriculares, proibido de responder às perguntas pelo aluno e proibido de aplicar modificações em dimensões não selecionadas.
   * **Saída:** Minuta da atividade adaptada com justificativas das intervenções.

4. **Agente Auditor de Integridade Curricular e Não-Intrusividade:**
   * **Entradas:** Material original + Minuta adaptada + Invariantes + Características selecionadas + Nível pretendido.
   * **Atribuição:** Avalia a conformidade a partir de quatro verificações determinísticas e probabilísticas:
     * *Taxa de Retenção de Conceitos-Chave (TRCC):* Verifica se $\text{TRCC} \ge 95\%$.
     * *Aderência ao Nível (SAEN):* Confere se as restrições estruturais do Nível 1, 2 ou 3 foram obedecidas.
     * *Não-Intrusividade de Escopo:* Avalia se foram adicionadas intervenções para características não marcadas pelo professor.
     * *Prevenção de Efeito Muleta:* Verifica se o enunciado adaptado não revelou a resposta ou suprimiu a etapa cognitiva exigida.
   * **Controle de Ciclo (*Circuit Breaker*):** O loop de auto-correção entre o Agente Auditor e o Agente Adaptador é limitado a **no máximo duas iterações** (`max_retries = 2`). Caso o material adaptado não atinja conformidade após duas tentativas, o ciclo é interrompido e a minuta é enviada à interface com um alerta preventivo em destaque, permitindo que o professor exerça a mediação direta (*Human-in-the-Loop*).

### 2.4. Contratos Estruturais de Integração e Resolução de Acoplamentos Ocultos

Para blindar o desenvolvimento paralelo da equipe contra retrabalho e inconsistências de schemas, a arquitetura estabelece quatro contratos de dados unificados:

```mermaid
classDiagram
    class RawContent {
        +str text
        +str source_type
        +dict metadata
        +bool pii_sanitized
    }

    class MaterialStructure {
        +List~QuestionItem~ questions
        +List~TextSection~ continuous_sections
        +str raw_header
    }

    class QuestionItem {
        +str id
        +int order
        +str context_text
        +str prompt_command
        +List~str~ options
    }

    class CurriculumInvariants {
        +List~str~ conceitos_obrigatorios
        +List~str~ termos_intocaveis
        +str verbo_comando_bncc
        +Optional~str~ alerta_anti_muleta
    }

    class CharacteristicItem {
        +str id_caracteristica
        +str titulo
        +str descricao_pratica
        +dict andaimes_por_nivel
        +List~str~ referencias
    }

    RawContent --> MaterialStructure : Processado por StructuralDecomposer (#5/#53)
    MaterialStructure *-- QuestionItem
    MaterialStructure --> CurriculumInvariants : Analisado por Agente Extrator (#17) e Validado por Docente (#13)
    CharacteristicItem --> CurriculumInvariants : Parametrização (#8 e #16)
```

1. **Contrato de Ingestão Unificada (`RawContent` $\rightarrow$ `MaterialStructure`):**
   * Tanto o upload/colagem da Etapa 1 ([#4](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/4)) quanto o OCR multimodal ([#6](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/6)) convergem para a entidade `RawContent`.
   * O `StructuralDecomposer` ([#5](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/5) e [#53](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/53)) recebe o `RawContent` sanitizado e devolve `MaterialStructure`, contendo tanto blocos de questões (`questions`) quanto seções contínuas (`continuous_sections`). Isso garante que o OCR não precise inventar heurísticas de parsing de questões.

2. **Contrato de Invariantes Curriculares (`CurriculumInvariants`):**
   * Compartilhado entre o **Agente Extrator ([#17](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/17))**, a **Interface de Travas Curriculares ([#13](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/13))** e o **Agente Auditor ([#19](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/19))**.
   * A IA pré-extrai deterministicamente os núcleos conceituais; o professor valida e calibra na interface web antes da chamada ao motor multiagentes.

3. **Fonte Única da Verdade para o Catálogo Funcional (SSOT):**
   * O arquivo `rag/catalogs/tdah_caracteristicas_funcionais.json` é a SSOT mandatória. O endpoint `GET /api/v1/catalogs/characteristics` consumido pela interface web ([#8](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/8)) e o filtro de busca vetorial do RAG ([#16](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/16)) utilizam estritamente os mesmos identificadores (`id_caracteristica`).

4. **Isolamento de Testes do Agente Auditor ([#19](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/19)):**
   * O Agente Auditor consome `(original: str, adaptado: str, travas: CurriculumInvariants)` e calcula o TRCC determinístico. O desenvolvimento do auditor não depende da implementação em tempo real do Agente Adaptador ([#18](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/18)), utilizando as fixtures pré-anotadas do Golden Benchmark (`data/golden_benchmark.json`) para testes automatizados.

5. **Arquitetura Stateless e Sessão do Stepper ([#35](https://github.com/challenge-2-residencia-ia-grupo-3/Iris/issues/35)):**
   * O backend FastAPI não mantém tabelas de alunos ou estado persistente entre requisições. O estado completo da navegação (Etapa 1 $\rightarrow$ Etapa 5) reside no `sessionStorage` do navegador (Next.js) e trafega via payload JSON em cada endpoint, eliminando qualquer risco de violação da LGPD.

---

## 3. Análise Exploratória de Dados (EDA) e Governança do Conhecimento

A plataforma Íris estabelece dois pipelines estruturados de Análise Exploratória de Dados (EDA) para garantir rigor metodológico e respaldo empírico antes da parametrização dos modelos de IA:

### 3.1. EDA 1: Análise Exploratória do Corpus Científico RAG (Semana 2)
A base de conhecimento do RAG é composta por manuais oficiais do MEC, publicações do consórcio DUA/CAST e literatura científica revisada por pares sobre Funções Executivas e TDAH. Antes da vetorização, o corpus passa por um protocolo exploratório contendo:
* **Balanceamento por Característica Atômica:** Mapeamento da quantidade de trechos normativos e científicos associados a cada uma das características do catálogo. Identifica eventuais lacunas bibliográficas para assegurar que nenhuma dificuldade cadastrada fique sem cobertura no banco vetorial.
* **Distribuição de Comprimento de Seções e Tokens:** Análise de histogramas de densidade de palavras e sentenças por documento fonte, orientando de forma orientada a dados a escolha de parâmetros de fragmentação (*chunk_size* e *chunk_overlap*).
* **Densidade Terminológica e Indexação por Metadados:** Extração e catalogação de termos-chave do Desenho Universal para a Aprendizagem (representação, ação/expressão, engajamento) para viabilizar indexação híbrida (busca densa + filtros determinísticos por `id_caracteristica`).

### 3.2. EDA 2: Análise Exploratória do Dataset de Avaliações Escolares (*Golden Benchmark* — Semanas 2 e 3)
Para balizar a validação quantitativa da Semana 3 (Experimento Comparativo LLM Puro vs. RAG) e da Semana 7 (Avaliação Final), é consolidado um *Golden Benchmark* de 30 a 50 questões escolares reais de Ensino Fundamental II e Médio (obtidas a partir de matrizes curriculares públicas, Prova Brasil, INEP e repositórios abertos de planos de aula alinhados à BNCC). A EDA sobre esse corpus inicial mede:
* **Baseline de Legibilidade Flesch-Kincaid PT-BR:** Distribuição de comprimento médio de sentenças ($\text{ASL}$) e contagem de sílabas por palavra ($\text{ASW}$) nas provas regulares aplicadas nas escolas brasileiras.
* **Densidade de Comandos Conjugados:** Quantificação da incidência de questões que acumulam múltiplos verbos de comando na mesma oração sem separação gráfica (fator de sobrecarga cognitiva para alunos com TDAH).
* **Proporção de Elementos Visuais e Diagramação:** Classificação das questões entre puramente textuais, mistas com tabelas/gráficos e visuais, servindo de base comparativa para a camada multimodal da Semana 5.

---

## 4. Experimento Comparativo (Semana 3: LLM Puro vs. RAG)

Na Semana 3 do roadmap da Residência em IA, a arquitetura do Íris é submetida a um estudo experimental controlado para comprovar a superioridade da recuperação orientada a evidências em relação a modelos generalistas:

```mermaid
flowchart LR
    Dataset["Benchmark: 40 Questões Escolares<br/>(Anotadas por Especialistas)"]

    subgraph Abordagem_A["Linha de Base: LLM Puro Comercial"]
        PromptZero["Prompt Genérico:<br/>'Adapte para aluno com TDAH'"]
        LLM_Puro["LLM Genérico Comercial"]
        Out_A["Versão Adaptada Monolítica"]
    end

    subgraph Abordagem_B["Solução Proposta: Íris (RAG + Isolamento de Escopo)"]
        FiltroChar["Parametrização por Característica Específica"]
        RAG_Iris["Pipeline RAG + Multiagentes + DUA/MEC"]
        Out_B["Versão Adaptada Cirúrgica"]
    end

    subgraph Metricas["Avaliação Quantitativa Comparativa"]
        M1["TRCC (Retenção Curricular >= 95%)"]
        M2["Flesch-Kincaid PT-BR (Legibilidade de Comandos)"]
        M3["RAGAS (Faithfulness / Context Precision)"]
        M4["Taxa de Modificações Não-Solicitadas"]
    end

    Dataset --> PromptZero --> LLM_Puro --> Out_A --> Metricas
    Dataset --> FiltroChar --> RAG_Iris --> Out_B --> Metricas
```

### Hipóteses do Experimento:
1. **Hipótese 1 (Integridade Curricular):** O LLM Puro apresenta queda significativa de TRCC ($< 80\%$) devido à tendência de resumir conceitos complexos ou fornecer pistas diretas que resolvem o problema pelo estudante. O pipeline RAG com travas curriculares mantém $\text{TRCC} \ge 95\%$.
2. **Hipótese 2 (Não-Intrusividade):** O LLM Puro modifica elementos textuais não relacionados à dificuldade do aluno (rebaixamento de vocabulário e infantilização), enquanto o pipeline cirúrgico mantém intactas as dimensões não assinaladas.

---

## 5. Quadro de Decisões Arquiteturais e Protocolos de Teste (ADRs)

Para atender à diretriz do Challenge 2 de justificar decisões técnicas sem antecipar conclusões antes da execução empírica, o quadro a seguir consolida o status de cada decisão, distinguindo restrições normativas de hipóteses técnicas em validação experimental:

| Identificador | Decisão / Hipótese Técnica | Opções Consideradas | Status da Decisão | Justificativa Normativa ou Protocolo Experimental Planejado |
| :--- | :--- | :--- | :--- | :--- |
| **ADR-01** | Armazenamento de dados de estudantes | Banco relacional centralizado (PostgreSQL) vs. Arquitetura *stateless Zero-Database* com Perfil Portátil local (.json) | **Decidido por Diretriz Normativa** | Conformidade com a LGPD e o Art. 14 (proteção de menores). A ausência de banco central elimina o risco de vazamentos em massa de perfis pedagógicos infantis. |
| **ADR-02** | Tratamento de dados pessoais na entrada (PII) | Dicionário de reidratação em memória vs. Sanitizador com descarte imediato (*Zero-Retention Scrubber*) | **Decidido por Princípio Arquitetural** | O descarte imediato impede que identificadores pessoais transitem ou permaneçam na memória do servidor, garantindo a natureza puramente didática do insumo. |
| **ADR-03** | Estratégia de orquestração de IA | Prompt monolítico em cadeia única (*Single-Prompt Chain*) vs. Pipeline Multiagentes com Agente Auditor dedicado | **Em Validação Experimental (Semana 4)** | **Protocolo Experimental:** Submeter 40 questões do benchmark a ambas as abordagens. Avaliar a taxa de sucesso na retenção de travas curriculares ($\text{TRCC}$), a obediência ao isolamento de escopo e a latência de execução para comprovar a necessidade de segregação de papéis. |
| **ADR-04** | Estratégia de fragmentação do corpus RAG (*Chunking*) | Fragmentação por contagem de caracteres fixa (ex.: 500 chars com overlap de 50) vs. *Chunking* semântico estruturado por diretriz do DUA/MEC | **Validado na Semana 2 (`ingestao.py`)** | **Resultado Empírico:** Corte estrutural por seção/artigo com teto de 350 palavras, mínimo de 40 palavras e sobreposição do último parágrafo (até 60 palavras), gerando 1.368 trechos limpos a partir de 38 documentos curados. |
| **ADR-05** | Modelo de *Embeddings* e Recuperação em 2 Estágios | Busca lexical (BM25) vs. MPNet vs. `Qwen3-Embedding-0.6B` + Reordenação Cross-Encoder (`mmarco-mMiniLMv2`) | **Validado na Semana 2 (`consultar.py`)** | **Resultado Empírico:** A recuperação em dois estágios (`qwen3+rerank50`) elevou o Recall@5 de 0,28 (Qwen3 isolado) e 0,20 (BM25) para **0,42** (IC 95%: 0,32 a 0,52), atendendo a 87% das consultas com resposta na base. |
| **ADR-06** | Limite de iterações do loop de auditoria (*Circuit Breaker*) | Loop indefinido até atingir $\text{TRCC} \ge 95\%$ vs. Limite rígido de duas iterações (`max_retries = 2`) com aviso ao docente | **Em Validação Experimental (Semana 4)** | **Protocolo Experimental:** Mensurar tempo de resposta total e consumo de tokens em cascata para checar se 2 iterações são suficientes para convergência sem violar o requisito de latência ($\le 40\text{s}$) estipulado em RNF-07. |
| **ADR-07** | Gerenciamento de ambiente e dependências | Pip/Virtualenv vs. Poetry vs. UV | **Decidido por Requisito do Projeto** | O gestor `uv` foi selecionado em cumprimento ao RNF-11, unificando dependências da API e do RAG no `pyproject.toml` com empacotamento editável de `backend/src/iris`. |
| **ADR-08** | Mapeamento Taxonômico entre Catálogo de Características e Base RAG | Reindexação vetorial por micro-característica vs. Mapeamento determinístico `id_caracteristica` $\rightarrow$ `barreira_rag_associada` via schema modular | **Implementado (`#39` e `#44`)** | O catálogo `rag/catalogs/tdah_caracteristicas_funcionais.json` define 9 características atômicas observáveis em sala (com diretrizes de Nível 1, 2 e 3) mapeadas para as 9 tags `barreiras` indexadas no RAG, permitindo expansão para TEA/Dislexia sem reindexar vetores nem alterar código. |
| **ADR-09** | Separação Física e Stack da Interface Web Docente (`frontend/` vs. `backend/`) | Templates monolíticos acoplados ao backend vs. Arquitetura desacoplada **Frontend Next.js (`frontend/`) + Backend Python FastAPI (`backend/`)** | **Implementado (`#4` — História 1.1.1)** | O repositório separa fisicamente o backend Python (`backend/src/iris/` e `backend/tests/`) da aplicação web em **Next.js 14 + TypeScript + Tailwind CSS** (`frontend/`), comunicando-se via REST stateless (`POST /api/v1/materials/upload` e `POST /api/v1/materials/text`) com conformidade WCAG 2.1 AA e fidelidade ao protótipo do Figma. |
| **ADR-10** | Persistência do Histórico de Atividades por Conta Docente | Modo apenas em memória (`RepositorioSessoes`) vs. **Schema PostgreSQL isolado (`docente.*`) com Autenticação Local + Google OAuth 2.0 e Gate Anti-PII** | **Decidido / Em Implementação (Etapa 1)** | Reaproveita o PostgreSQL já existente no `docker-compose.yml` com schema `docente` segregado de `public.iris_trechos`. Mantém **Zero-Database de Estudantes** (ADR-01/RNF-01): nenhum dado de aluno ou código de perfil portátil é salvo; toda atividade passa por `sanitize_pii` e `detectar_conteudo_clinico` antes da gravação, os tokens de sessão no navegador ficam restritos à `sessionStorage` (encerrados ao fechar a aba, protegendo computadores escolares compartilhados) e o Modo Convidado *stateless* é preservado. |
| **ADR-11** | Roteamento Híbrido de LLMs nos Agentes (Local vs. API Externa sob LGPD Art. 14) | 100% local (Llama 3.1 8B) vs. API externa ligada por padrão com `ANTHROPIC_API_KEY` vs. ***Privacy by Default* (`IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=false`) com opt-in institucional e aviso docente** | **Decidido e Implementado (`#106`)** | Medido em 270 pedidos (16/11, juiz modelo sem conferência humana — ver `#108`): Claude Haiku (esforço baixo) obteve **0,97** de adaptações boas contra **0,57** do Llama 3.1 8B local (+0,40, IC 95% [+0,34; +0,47], ~US\$ 0,0007/adaptação); no Auditor, achou 8/13 entregas de resposta contra 0/13 do Llama. Como a chamada leva característica funcional + nível (1–3) de uma criança (LGPD Art. 14), o envio externo fica **desligado por padrão** (`IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=false`, validado tanto no orquestrador quanto em `get_llm_client(agente=...)`), desacoplando `ANTHROPIC_API_KEY` do Juiz RAG (corpus público). Sem opt-in e sem Ollama ativo, o modo automático executa os agentes em `extractive` (sem envio externo); com opt-in ativo e sem Ollama, o modo automático roteia os quatro agentes para a Anthropic. A habilitação por escola exige 5 salvaguardas: (1) minimização e aviso fiel ao comportamento do sanitizador (`sanitize_pii` troca CPF, telefone, e-mail e matrícula em qualquer trecho, mas nome e escola apenas em cabeçalho `Nome:`/`Aluno:`/`Escola:`; no envio externo trafegam enunciado, texto de apoio, travas, disciplina, ano escolar, característica, diretrizes do catálogo, nível e, em retry, minuta anterior + parecer do Auditor; o Auditor envia `nao_selecionadas`, permitindo inferência por complemento; nunca saem `id_anonimo`, Perfil Portátil ou laudo); (2) API comercial sem treinamento; (3) ciência institucional/famílias; (4) aviso transparente ao docente na Etapa 4 com opção local e estado explícito caso a política não possa ser confirmada; (5) logs operacionais Zero-PII (`#37`) com `external_llm_used` e `providers_by_agent`. |
| **ADR-12** | Orquestração Multiagentes em Produção (Orquestrador Sequencial vs. LangGraph) | **Manter `MultiAgentOrchestrator` sequencial em produção (e LangGraph apenas no protótipo opcional)** vs. Migrar para LangGraph sem checkpointer/`interrupt` vs. Migrar para LangGraph com checkpointer e `interrupt` | **Decidido no MVP (`#116`) — Manter Sequencial** | O protótipo avaliado em 15/11/2026 (`rag/iris-rag/bancada/langgraph/grafo_iris.py` e `PROPOSTA.md`) em 30 questões obteve resultado idêntico ao código sequencial (30/30, sem ganho de qualidade; *overhead* de 0,015 s/questão contra ~39 s dos agentes). A revisão docente (*Human-in-the-Loop*) já está implementada fora do grafo na Etapa 5 (`#22`); pausar entre requisições (`interrupt`) exigiria persistir estado com enunciados/minutas em *checkpointer* ou devolvê-lo ao navegador, atritando com `ADR-01`/`RNF-01`/`RNF-02` e alterando o contrato da API da Etapa 4; e promover `langgraph` a dependência obrigatória adicionaria `langchain-core`/`langsmith` e risco de regressão sem ganho funcional no MVP. Mantém-se o orquestrador sequencial em produção e o protótipo isolado no grupo opcional `grafo` (`arquitetura_langgraph.py`), com reavaliação pós-MVP apenas se houver: (i) múltiplos ramos condicionais além do laço `Adaptador ↔ Auditor` (ex.: roteamento OCR ou atalho no Nível 1); ou (ii) necessidade operacional de retomada após falha de LLM em execuções longas com política *Zero-Retention* formalizada e `LANGSMITH_TRACING=false`. |
| **ADR-13** | Arquitetura de Deploy em Nuvem (Custo Zero de Infraestrutura) | Hugging Face Docker Spaces (exige plano PRO) vs. VPS paga vs. **Vercel (Frontend Next.js) + Render Free (Python 3 + `uv`, ou Docker `./backend/Dockerfile`) + Supabase (`sa-east-1`, Postgres 17 + `pgvector`) + Anthropic API (Claude)** | **Decidido e Publicado (`#180`)** | Mantém custo zero de hospedagem sem exigir cartão de crédito no PaaS de aplicação: a Vercel serve o Next.js (`frontend/`) com HTTPS/CDN na branch `main`; o Render Free executa o backend FastAPI via `uv` (`--no-group docs --no-group dev --no-group voz`, porta dinâmica `$PORT`, busca lexical `bm25` compatível com o teto de 512 MB RAM, com opção Docker via `./backend/Dockerfile` quando necessário OCR/voz); o Supabase hospeda `public.iris_trechos` (1.881 chunks + `vec_mpnet`/`vec_qwen3`, 50 MB) e `docente.*` com RLS habilitado via Session Pooler IPv4 (porta 5432, `?sslmode=require`); e a Anthropic API (`claude-haiku-5-5`, esforço `low`) executa os agentes sob opt-in explícito (`ADR-11`). Em hosts com $\ge 4$ GB RAM (Docker local, Cloud Run ou Oracle Cloud Always Free), o mesmo `backend/Dockerfile` (`INSTALL_RAG=true`, `INSTALL_TORCH_CPU=true`) ativa a busca densa `qwen3+rerank50` contra o mesmo banco Supabase. |

---

## 6. Arquitetura do Catálogo Modular de Características (`#39`), Ponte RAG (`#44`) e Divisão `backend/` vs. `frontend/`

O desacoplamento entre a interface docente em Next.js (`frontend/`), a API FastAPI (`backend/src/iris/`) e o motor científico de recuperação (`rag/iris-rag/pacote/`) é realizado pelo módulo [`backend/src/iris/rag/bridge.py`](file:///Users/aluno1/Iris/backend/src/iris/rag/bridge.py) e pelo validador de schema [`backend/src/iris/schemas/catalog.py`](file:///Users/aluno1/Iris/backend/src/iris/schemas/catalog.py):

| `id_caracteristica` (Catálogo Modular `#39`) | `barreira_rag_associada` (Índice RAG) | Princípio DUA Primário | Documentos de Referência Vinculados (`fontes.json`) |
| :--- | :--- | :--- | :--- |
| `sobrecarga_memoria_trabalho_comandos_multiplos` | `memoria_trabalho` | Ação e Expressão | `RBEE-SEBASTIAN-HEREDERO-2020-DIRETRIZES-DUA`, `SWELLER-2019-CARGA-COGNITIVA` |
| `retencao_dados_intermediarios_problemas_multietapas` | `memoria_trabalho` | Representação | `ZERBATO-MENDES-2018-DUA-INCLUSAO-ESCOLAR`, `RBEE-SEBASTIAN-HEREDERO-2020-DIRETRIZES-DUA` |
| `atencao_sustentada_textos_longos` | `leitura_texto_longo` | Representação | `GALLIUSSI-2020-ESPACAMENTO-DISLEXIA`, `RBEE-SEBASTIAN-HEREDERO-2020-DIRETRIZES-DUA` |
| `distratibilidade_poluicao_visual_layout` | `sobrecarga_visual` | Representação | `CDC-ADHD-CLASSROOM-2026`, `GAASTRA-2016-META-INTERVENCOES-SALA` |
| `impulsividade_leitura_superficial_negacoes` | `controle_inibitorio` | Ação e Expressão | `ZERBATO-MENDES-2018-DUA-INCLUSAO-ESCOLAR`, `MS-PCDT-TDAH-2022` |
| `organizacao_sequencial_expressao_escrita` | `organizacao_sequencial` | Ação e Expressão | `RBEE-SEBASTIAN-HEREDERO-2020-DIRETRIZES-DUA`, `LEI-14254-2021-DISLEXIA-TDAH` |
| `fadiga_executiva_autorregulacao_provas_extensas` | `atencao_sustentada` | Engajamento | `RBEE-SEBASTIAN-HEREDERO-2020-DIRETRIZES-DUA`, `NCEO-TOOLKIT-TEMPO-EXTRA-2026` |
| `flexibilidade_cognitiva_alternancia_topicos` | `flexibilidade_cognitiva` | Representação | `RBEE-SEBASTIAN-HEREDERO-2020-DIRETRIZES-DUA`, `CORTESE-2015-META-TREINO-COGNITIVO` |
| `bloqueio_iniciacao_tarefas_abertas` | `iniciacao_tarefa` | Ação e Expressão | `RBEE-SEBASTIAN-HEREDERO-2020-DIRETRIZES-DUA`, `GAASTRA-2016-META-INTERVENCOES-SALA` |
| `ritmo_processamento_pressao_temporal` | `velocidade_processamento` | Representação | `NCEO-TOOLKIT-TEMPO-EXTRA-2026`, `INEP-CARTILHA-REDACAO-ENEM-2026-DISLEXIA` |

---

## 7. Gestão do Perfil Pedagógico Portátil (*Zero-Database*)

Para viabilizar que o professor de uma nova série ou um novo bimestre conheça as estratégias que favoreceram o estudante sem necessidade de cadastros centrais, o sistema adota o padrão **Perfil Portátil**:

```json
{
  "versao_schema": "1.0",
  "id_anonimo": "aluno-8f7a2c1b",
  "data_atualizacao": "2026-11-04",
  "caracteristicas_funcionais_observadas": [
    "atencao_sustentada_textos_longos",
    "sobrecarga_memoria_trabalho_comandos_multiplos"
  ],
  "potencialidades_e_interesses": [
    "alta_compreensao_visual",
    "interesse_em_ciencias_da_natureza"
  ],
  "historico_intervencoes": [
    {
      "id_caracteristica": "sobrecarga_memoria_trabalho_comandos_multiplos",
      "estrategia_aplicada": "divisao_em_checklists_curtos",
      "nivel_utilizado": 2,
      "eficacia_observada": "alta",
      "observacoes_docente": "O estudante concluiu a resolucao no tempo previsto quando os comandos foram dispostos em topicos numerados."
    },
    {
      "id_caracteristica": "atencao_sustentada_textos_longos",
      "estrategia_aplicada": "substituicao_completa_por_desenho",
      "nivel_utilizado": 3,
      "eficacia_observada": "baixa",
      "observacoes_docente": "A supressao do texto gerou perda de contexto da questao."
    }
  ]
}
```

O arquivo é gravado unicamente no dispositivo do professor ou arquivado no prontuário físico/local da unidade escolar. O sistema pode reimportar esse `.json` a qualquer momento para inicializar a sessão de adaptação sem que nenhum dado persista no servidor.

---

## 7. Protocolo de Avaliação, Métricas e Golden Benchmark (`src/iris/eval/`)

Para respaldar as decisões arquiteturais com validação empírica quantitativa (Semanas 3 e 7), o módulo `src/iris/eval/` disponibiliza o ferramental de medição objetiva e a base de questões:

### 7.1. Golden Benchmark Escolar (`data/golden_benchmark.json`)
O dataset contém **30 questões escolares reais** cobrindo Português, Matemática, Ciências, História e Geografia (4º ao 9º ano), anotadas com a presença de comandos conjugados e status de revisão:
* **Estrutura:** Carregado via `iris.eval.benchmark.carregar_golden_benchmark()`, retornando instâncias imutáveis de `GoldenQuestion`.
* **Propósito:** Servir de baseline experimental para avaliar se o pipeline RAG preserva as habilidades avaliadas e aplica andaimes com precisão, em comparação a LLMs puros.

### 7.2. Flesch PT-BR e Densidade de Comandos (`iris.eval.readability`)
* **Flesch PT-BR (Martins et al., 1996):**
  $$\text{IFR} = 248.835 - 1.015 \times \left(\frac{\text{palavras}}{\text{sentenças}}\right) - 84.6 \times \left(\frac{\text{sílabas}}{\text{palavras}}\right)$$
  Calculado com suporte a hifenização oficial (`pyphen`) e fallback algorítmico fonético baseado em núcleos vocálicos do português.
* **Detecção de Comandos Conjugados:** Mapeia 60+ verbos imperativos e infinitivos escolares e contabiliza sentenças que acumulam 2 ou mais verbos de comando (fator crítico de saturação da memória de trabalho).

### 7.3. Métricas de Fidelidade Pedagógica (`iris.eval.metrics`)
* **TRCC (Taxa de Retenção de Conceitos-Chave):** Razão entre os conceitos obrigatórios da trava curricular retidos no material adaptado versus os conceitos originais (critério inegociável: $\ge 0.95$).
* **SAEN (Aderência Estrutural ao Nível):** Verificador estrutural das exigências formais de cada nível (Nível 1: destaque tipográfico; Nível 2: checklists e decomposição; Nível 3: escalonamento passo a passo).

### 7.4. Telemetria e Analytics do Agente Extrator (`iris.eval.extractor_analytics`)
* **Separação *Cold Start* vs. Inferência Real:** O `OllamaLLMProvider` captura nativamente `load_duration`, `prompt_eval_duration` e `eval_duration` em milissegundos, permitindo auditar o desempenho real de inferência (RNF-07) sem distorção do carregamento inicial de pesos em GPU/RAM.
* **Registro Anônimo (Zero-PII):** A execução registra apenas metadados operacionais em `reports/extractor_telemetry.jsonl` (`disciplina`, `faixa_etaria`, `comando_conjugado`, `inference_ms`, `tokens_per_sec`, `trava_recall` Zero-Hint), mantendo conformidade integral com o princípio Zero-Database.
* **Consultas Dinâmicas:** Disponível via menu interativo (`make extrator`), CLI (`make extrator-analytics`) e endpoint REST `GET /api/v1/eval/extractor-analytics` com filtros por disciplina, faixa etária e tipo de questão.

---

## 8. Persistência Docente Isolada (`schema docente` — ADR-10)

Para que professores autenticados possam manter seu histórico pessoal de atividades sem armazenar nenhum dado de aluno no servidor, a camada `backend/src/iris/storage/` e o módulo `backend/src/iris/auth/` operam em um schema PostgreSQL dedicado (`docente`), separado da base vetorial científica do RAG (`public.iris_trechos`):

* **Tabelas no schema `docente`:**
  * `docente.professores`: conta docente (`id`, `email`, `email_verificado`, `nome_exibicao`, `senha_hash` Argon2id opcional).
  * `docente.identidades_oauth`: vínculos externos OAuth 2.0 / OIDC (ex.: `provider = 'google'`, `provider_subject`), exigindo `email_verified = true` para vinculação automática a contas existentes.
  * `docente.atividades_historico`: atividades pedagógicas sanitizadas (`titulo`, `disciplina`, `ano_escolar`, `nivel_andaime`, `caracteristicas_ids`, `travas_curriculares`, `questoes` em `JSONB`, `metricas`, `status` `rascunho`/`homologada`), isoladas por `professor_id`.
  * `docente.refresh_tokens`: tokens de renovação armazenados via hash SHA-256 com suporte a rotação e revogação.
* **Gate Preventivo Anti-PII e Anti-Clínico (`privacy_gate.py`):**
  * Antes de qualquer `INSERT` ou `UPDATE`, o gate rejeita campos proibidos de estudantes (`codigo_anonimo`, `aluno`, `cpf`, `laudo`, `cid`, etc.) e executa `sanitize_pedagogical_note` + `detectar_conteudo_clinico` em título, metadados e questões.
* **Autenticação Híbrida sem Cookies (`auth/`):**
  * Suporta cadastro/login tradicional (Argon2id + JWT HS256 via `Authorization: Bearer`) e Google OAuth 2.0 com PKCE S256 + código único de troca (`/api/v1/auth/oauth/exchange`).
  * O Modo Convidado permanece 100% *stateless* em memória, e a exclusão de conta (`DELETE /api/v1/auth/me`) remove todos os registros em cascata (`ON DELETE CASCADE`).

---

## 9. Arquitetura de Deploy em Produção (ADR-13)

Para disponibilizar o **Íris** na web preservando o desacoplamento entre interface docente, API de IA e banco de dados, o ambiente de produção segue uma topologia em nuvem controlada exclusivamente pela branch **`main`** (promovida via PR `dev` → `main`):

* **Frontend Web (Vercel — Hobby):** compila `frontend/` (Next.js 14) apontando `NEXT_PUBLIC_API_BASE_URL` para a URL HTTPS do backend no Render. PRs na `dev` recebem URLs de *preview* isoladas sem afetar produção.
* **Backend API (Render — Free, Python 3 + `uv`):** instala dependências travadas com `uv sync --frozen --no-group docs --no-group dev --no-group voz` e inicia Uvicorn na porta dinâmica `$PORT`, com healthcheck em `/api/v1/health`, CORS restrito (`IRIS_FRONTEND_URL`, `IRIS_CORS_ORIGINS`, `IRIS_CORS_ORIGIN_REGEX`) e busca `bm25` ajustada ao limite de 512 MB RAM *(opção Docker via `./backend/Dockerfile` disponível para incluir Tesseract OCR `por` e `faster-whisper`)*.
* **Banco PostgreSQL 17 + `pgvector` (Supabase — `sa-east-1`):** mantém `public.iris_trechos` (1.881 trechos + vetores `mpnet` e `qwen3`, 50 MB) e `docente.*` com **RLS habilitado em todas as tabelas**, acessado pelo backend via **Session Pooler IPv4 (porta 5432, `?sslmode=require`)**.
* **Camada de LLM (Anthropic Claude):** usa `claude-haiku-5-5` (`effort: low`, fallback `claude-sonnet-5-5`) com opt-in institucional explícito (`IRIS_ALLOW_EXTERNAL_ADAPTATION_LLM=true`).

O roteiro completo de provisionamento, variáveis de ambiente e alternativas de maior memória para RAG denso em nuvem está em [Deploy em Nuvem](deploy_nuvem.md).
