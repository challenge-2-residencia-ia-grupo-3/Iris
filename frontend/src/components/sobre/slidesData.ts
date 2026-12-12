export type SlideGroup =
  | "Abertura"
  | "1. Problema e Proposta"
  | "2. Arquitetura"
  | "3. Demonstração"
  | "4. Produção e Custos"
  | "5. Monitoramento e Drift"
  | "6. Avaliação e Resultados"
  | "7 & 8. Equipe e Tempo";

export interface SlideMeta {
  id: string;
  number: number;
  title: string;
  group: SlideGroup;
  criterionLabel: string;
  durationMin: number;
  speakerBlock: string;
}

export const SLIDES_META: SlideMeta[] = [
  {
    id: "capa",
    number: 1,
    title: "Plataforma Íris",
    group: "Abertura",
    criterionLabel: "Abertura · RES IA ELD UNB",
    durationMin: 0.5,
    speakerBlock: "Bloco 1",
  },
  {
    id: "problema-proposta",
    number: 2,
    title: "Problema, público-alvo e proposta de valor",
    group: "1. Problema e Proposta",
    criterionLabel: "Critério 1 · Problema e Proposta",
    durationMin: 1.5,
    speakerBlock: "Bloco 1",
  },
  {
    id: "criterios-ia",
    number: 3,
    title: "Por que ML/LLMs e critérios objetivos de sucesso",
    group: "1. Problema e Proposta",
    criterionLabel: "Critério 1 · Justificativa IA e Sucesso",
    durationMin: 1.0,
    speakerBlock: "Bloco 1",
  },
  {
    id: "arquitetura",
    number: 4,
    title: "Arquitetura da solução, fluxo de dados e ML/LLM",
    group: "2. Arquitetura",
    criterionLabel: "Critério 2 · Arquitetura e Fluxo",
    durationMin: 1.5,
    speakerBlock: "Bloco 2",
  },
  {
    id: "multiagentes-decisoes",
    number: 5,
    title: "Multiagentes, decisões arquiteturais e alternativas",
    group: "2. Arquitetura",
    criterionLabel: "Critério 2 · ADRs e Alternativas",
    durationMin: 1.5,
    speakerBlock: "Bloco 2",
  },
  {
    id: "demonstracao-fluxo",
    number: 6,
    title: "Demonstração em produção: jornada de 5 etapas",
    group: "3. Demonstração",
    criterionLabel: "Critério 3 · Evidências em Produção",
    durationMin: 2.0,
    speakerBlock: "Bloco 3",
  },
  {
    id: "demonstracao-andaime",
    number: 7,
    title: "Demonstração: calibração cirúrgica em 3 níveis",
    group: "3. Demonstração",
    criterionLabel: "Critério 3 · Andaime ao Vivo",
    durationMin: 1.5,
    speakerBlock: "Bloco 3",
  },
  {
    id: "producao-cicd",
    number: 8,
    title: "Deploy, containers, CI/CD e arquitetura operacional",
    group: "4. Produção e Custos",
    criterionLabel: "Critério 4 · Produção e Automação",
    durationMin: 1.0,
    speakerBlock: "Bloco 4",
  },
  {
    id: "custos-build-buy",
    number: 9,
    title: "Análise de custos e decisões construir vs. comprar",
    group: "4. Produção e Custos",
    criterionLabel: "Critério 4 · Custos e Build vs. Buy",
    durationMin: 1.0,
    speakerBlock: "Bloco 4",
  },
  {
    id: "monitoramento-drift",
    number: 10,
    title: "Observabilidade Zero-PII, drift e ciclo de atualização",
    group: "5. Monitoramento e Drift",
    criterionLabel: "Critério 5 · Monitoramento e Retreino",
    durationMin: 1.0,
    speakerBlock: "Bloco 4",
  },
  {
    id: "avaliacao-resultados",
    number: 11,
    title: "Resultados, baselines, análise de erros e limitações",
    group: "6. Avaliação e Resultados",
    criterionLabel: "Critério 6 · Avaliação e Baselines",
    durationMin: 2.0,
    speakerBlock: "Bloco 5",
  },
  {
    id: "encerramento-roteiro",
    number: 12,
    title: "Limitações críticas, roadmap e divisão da equipe",
    group: "7 & 8. Equipe e Tempo",
    criterionLabel: "Critérios 7 & 8 · Equipe e Tempo",
    durationMin: 0.5,
    speakerBlock: "Bloco 5",
  },
];

export const TOTAL_PRESENTATION_MINUTES = SLIDES_META.reduce(
  (acc, slide) => acc + slide.durationMin,
  0
);

export interface SuccessCriterionRow {
  code: string;
  dimension: string;
  target: string;
  verification: string;
}

export const SUCCESS_CRITERIA_ROWS: SuccessCriterionRow[] = [
  {
    code: "RNF-01 / 02",
    dimension: "Privacidade de menores (LGPD Art. 14)",
    target: "0 tabelas de alunos + 0 PII enviado sem mascarar",
    verification: "Auditoria AST no CI + 416 casos PII",
  },
  {
    code: "RNF-04",
    dimension: "Preservação curricular (anti-muleta)",
    target: "TRCC ≥ 95% e 100% dos termos intocáveis",
    verification: "Agente Auditor fail-closed + Golden Benchmark",
  },
  {
    code: "RNF-05",
    dimension: "Redução de carga sintática",
    target: "Redução estatística de ΔASL nos Níveis 2 e 3",
    verification: "Bootstrap emparelhado (2.000 reamostras)",
  },
  {
    code: "RNF-06",
    dimension: "Fundamentação científica (RAG)",
    target: "Faithfulness ≥ 0,90 · CP ≥ 0,85 · AR ≥ 0,88",
    verification: "Juízes LLM + âncora humana (#108)",
  },
  {
    code: "RNF-07 / 08",
    dimension: "Eficiência operacional (5 questões)",
    target: "Latência ≤ 15 s (N1) / 40 s (N2–N3) · ≤ 8k tokens",
    verification: "Benchmark ponta a ponta + telemetria Zero-PII",
  },
  {
    code: "RNF-09",
    dimension: "Acessibilidade docente inclusiva",
    target: "WCAG 2.1 AA → 2.2 AA · alvos ≥ 44 px",
    verification: "axe-core automatizado + Central de Acessibilidade",
  },
];

export interface ArchitecturalDecision {
  adr: string;
  topic: string;
  chosen: string;
  alternatives: string;
  rationale: string;
}

export const ARCHITECTURAL_DECISIONS: ArchitecturalDecision[] = [
  {
    adr: "ADR-01 / 10",
    topic: "Persistência e LGPD",
    chosen: "Zero-DB de alunos + Perfil Portátil .json + schema docente.*",
    alternatives: "Banco relacional centralizado de alunos / apenas memória",
    rationale:
      "Elimina risco de vazamento de dados de menores (LGPD Art. 14) mantendo histórico docente sanitizado por privacy_gate.",
  },
  {
    adr: "ADR-12",
    topic: "Orquestração Multiagente",
    chosen: "Orquestrador sequencial em produção (max_retries = 2)",
    alternatives: "LangGraph com checkpointer/interrupt em produção",
    rationale:
      "Equivalência de 30/30 no protótipo LangGraph; checkpointer persistente atritaria com Zero-Database. Mantido isolado no grupo grafo.",
  },
  {
    adr: "ADR-05 / 13",
    topic: "Banco Vetorial & RAG",
    chosen: "PostgreSQL + pgvector (Qwen3+mminilm) e BM25 em 512 MB",
    alternatives: "ChromaDB dedicado / apenas busca lexical em todos os ambientes",
    rationale:
      "Banco único com RLS (Supabase). Qwen3+rerank50 elevou Recall@5 de 0,20 para 0,42; BM25 garante custo zero no Render Free.",
  },
  {
    adr: "ADR-11",
    topic: "Governança de LLM Externo",
    chosen: "Privacy by Default (false) + opt-in Claude Haiku 5.5",
    alternatives: "100% local (Llama 3.1 8B) vs. API aberta por padrão",
    rationale:
      "Haiku atingiu 0,97 vs 0,57 do Llama (270 pedidos) e achou 8/13 gabaritos vs 0/13, sob sanitização prévia e aviso docente.",
  },
];

export interface ProductionStepShot {
  id: string;
  stepLabel: string;
  title: string;
  caption: string;
  highlights: string[];
  imagePath: string;
  imageAlt: string;
  featuredInPrint: boolean;
}

export const PRODUCTION_DEMO_SHOTS: ProductionStepShot[] = [
  {
    id: "login-a11y",
    stepLabel: "Acesso + A11y",
    title: "Login, Modo Convidado e Central de Acessibilidade",
    caption:
      "Interface publicada na Vercel com login opcional (local/OAuth), Modo Convidado 100% em memória e Central de Acessibilidade transversal (PR #187).",
    highlights: [
      "Alto contraste independente dos temas claro e escuro",
      "Paletas de daltonismo (Protanopia, Deuteranopia, Tritanopia) sem filtrar imagens",
      "Fonte amigável à dislexia (Atkinson Hyperlegible / Lexend) e redução de movimento",
    ],
    imagePath: "/sobre/e2e_01_login.png",
    imageAlt:
      "Tela inicial da Plataforma Íris em produção na Vercel com opções de login docente, modo convidado e acessibilidade",
    featuredInPrint: false,
  },
  {
    id: "etapa1-pii",
    stepLabel: "Etapa 1 · Material",
    title: "Ingestão multimodal e mascaramento automático de PII",
    caption:
      "Aceita texto colado, PDF, DOCX e provas digitalizadas (Tesseract OCR). Antes da IA, o sanitizador descarta nome, escola e CPF sem tabela de retorno.",
    highlights: [
      "Substituição imediata por [ESCOLA], [ESTUDANTE] e [CPF] (Zero-Retention)",
      "Validação preventiva (< 50 caracteres → HTTP 422 TEXT_TOO_SHORT)",
      "Decomposição automática de questões e modo texto corrido (ProseStructure)",
    ],
    imagePath: "/sobre/e2e_02_etapa1_pii.png",
    imageAlt:
      "Etapa 1 em produção evidenciando detecção e substituição automática de escola, estudante e CPF antes do envio à IA",
    featuredInPrint: true,
  },
  {
    id: "etapa2-perfil",
    stepLabel: "Etapa 2 · Perfil",
    title: "Perfil funcional cirúrgico, voz local e Perfil Portátil",
    caption:
      "Docente marca apenas as barreiras observadas em sala (catálogo SSOT JSON), podendo ditar observações via faster-whisper ou importar perfil .json.",
    highlights: [
      "Foco em barreiras funcionais, nunca em rótulo clínico ou CID",
      "Áudio processado 100% em memória com confirmação docente (HITL)",
      "Continuidade entre bimestres via Perfil Pedagógico Portátil (.json / .pdf)",
    ],
    imagePath: "/sobre/e2e_03_etapa2_perfil.png",
    imageAlt:
      "Etapa 2 em produção exibindo seleção cirúrgica de características funcionais, observação por voz e perfil portátil",
    featuredInPrint: true,
  },
  {
    id: "etapa3-travas",
    stepLabel: "Etapa 3 · Travas",
    title: "Calibragem em 3 níveis e travas curriculares inegociáveis",
    caption:
      "Define a intensidade do andaime (Leve, Moderado ou Intensivo) e trava conceitos e verbos BNCC que o motor de IA é proibido de suprimir.",
    highlights: [
      "Extração prévia de termos técnicos e verbo de comando da BNCC",
      "Docente pode adicionar ou remover travas manualmente",
      "Alerta preventivo anti-muleta contra simplificações contraditórias",
    ],
    imagePath: "/sobre/e2e_04_etapa3_travas.png",
    imageAlt:
      "Etapa 3 em produção mostrando seleção do Nível 2 Moderado e conceitos-chave travados para preservação curricular",
    featuredInPrint: false,
  },
  {
    id: "etapa4-agentes",
    stepLabel: "Etapa 4 · IA + RAG",
    title: "Orquestração multiagente com fontes DUA e auditoria fail-closed",
    caption:
      "Exibe o texto adaptado em visão docente limpa, com painel expansível das 9 fontes científicas [T1..T9] e aviso transparente quando há fallback.",
    highlights: [
      "Extrator → Estrategista RAG → Adaptador ↔ Auditor (max_retries = 2)",
      "Citações científicas reais rastreáveis ao corpus DUA/MEC",
      "Sinalização explícita requer_revisao_humana quando aciona saída de reserva",
    ],
    imagePath: "/sobre/e2e_05_etapa4_agentes.png",
    imageAlt:
      "Etapa 4 em produção mostrando saída adaptada em checklist numerada, telemetria dos agentes e 9 fontes científicas",
    featuredInPrint: true,
  },
  {
    id: "etapa5-revisao",
    stepLabel: "Etapa 5 · HITL",
    title: "Revisão lado a lado, homologação e exportação PDF/DOCX",
    caption:
      "Comparativo Original × Adaptada editável em tempo real com prévia 'Como o aluno verá'. A exportação só desbloqueia após aprovação explícita.",
    highlights: [
      "Trava Human-in-the-Loop obrigatória questão a questão",
      "Cabeçalho escolar neutro em branco para impressão em sala",
      "Exportação PDF (89,8 KB no E2E) e DOCX editável + histórico sanitizado",
    ],
    imagePath: "/sobre/e2e_07_etapa5_exportacao.png",
    imageAlt:
      "Etapa 5 em produção com questões homologadas, justificativa DUA e botões desbloqueados de exportar PDF e DOCX",
    featuredInPrint: true,
  },
];

export interface ScaffoldingDemoVariant {
  level: 0 | 1 | 2 | 3;
  label: string;
  shortDesc: string;
  rule: string;
  lines: string[];
  preservedLock: string[];
  antiCrutchNote: string;
}

export const SCAFFOLDING_DEMO_Q13: {
  discipline: string;
  bnccVerb: string;
  selectedBarrier: string;
  variants: ScaffoldingDemoVariant[];
} = {
  discipline: "Matemática — 7º ano (Golden Benchmark Q13)",
  bnccVerb: "resolver",
  selectedBarrier: "Sobrecarga de memória de trabalho em comandos múltiplos",
  variants: [
    {
      level: 0,
      label: "Original",
      shortDesc: "Enunciado sem adaptação",
      rule: "Texto bruto enviado pelo docente na Etapa 1.",
      lines: [
        "Resolva a equação 2x + 6 = 14 e, em seguida, verifique se o valor encontrado está correto substituindo-o na expressão inicial.",
      ],
      preservedLock: ["equação", "2x + 6 = 14", "verificar valor"],
      antiCrutchNote:
        "Dois comandos encadeados em uma única frase exigem retenção simultânea na memória de trabalho.",
    },
    {
      level: 1,
      label: "Nível 1 — Leve",
      shortDesc: "Organização visual sem alterar estrutura",
      rule: "Destaca verbos de comando e termos-chave mantendo 100% da complexidade e fraseado.",
      lines: [
        "**Resolva** a equação **2x + 6 = 14** e, em seguida, **verifique** se o valor encontrado está correto substituindo-o na expressão inicial.",
      ],
      preservedLock: ["equação", "2x + 6 = 14", "verificar valor"],
      antiCrutchNote: "TRCC = 100%. Nenhuma pista de cálculo ou passo resolvido.",
    },
    {
      level: 2,
      label: "Nível 2 — Moderado",
      shortDesc: "Checklist passo a passo (chunking)",
      rule: "Separa comandos múltiplos em etapas explícitas com caixas de verificação.",
      lines: [
        "1. [ ] **Resolva** a equação **2x + 6 = 14**.",
        "2. [ ] **Verifique** se o valor encontrado para x torna a igualdade verdadeira.",
      ],
      preservedLock: ["equação", "2x + 6 = 14", "verificar valor"],
      antiCrutchNote:
        "Reduz o comprimento médio de frase (ΔASL = −5,50 palavras/frase) sem entregar x = 4.",
    },
    {
      level: 3,
      label: "Nível 3 — Intensivo",
      shortDesc: "Uma etapa por vez + autorregulação",
      rule: "Segmentação máxima com pausa de conferência e espaço estruturado de resposta.",
      lines: [
        "Etapa A — **Resolva** a equação **2x + 6 = 14** no espaço abaixo.",
        "Pausa rápida: releia o valor de x que você encontrou antes de avançar.",
        "Etapa B — **Substitua** esse valor na equação original e **verifique** se os dois lados ficam iguais.",
      ],
      preservedLock: ["equação", "2x + 6 = 14", "verificar valor"],
      antiCrutchNote:
        "ΔASL = −8,36 palavras/frase e ΔFlesch = +11,48 mantendo integralmente a habilidade avaliada.",
    },
  ],
};

export interface AgentNodeSpec {
  id: "extrator" | "estrategista" | "adaptador" | "auditor";
  step: number;
  name: string;
  role: string;
  module: string;
  inputs: string;
  outputs: string;
  guardrail: string;
  traceExample: string;
}

export const MULTI_AGENT_NODES: AgentNodeSpec[] = [
  {
    id: "extrator",
    step: 1,
    name: "Agente Extrator Curricular",
    role: "Análise de invariantes pedagógicos",
    module: "curriculum_extractor.py",
    inputs:
      "Enunciado sanitizado (sem PII), disciplina, ano escolar e travas manuais do docente.",
    outputs:
      "CurriculumInvariants: verbo BNCC no infinitivo, conceitos obrigatórios, termos intocáveis e alerta anti-muleta.",
    guardrail:
      "Injeta obrigatoriamente todas as travas manuais do professor e opera com fallback léxico se o LLM ficar indisponível.",
    traceExample:
      'verbo_comando_bncc: "resolver" | intocaveis: ["equação", "2x + 6 = 14"]',
  },
  {
    id: "estrategista",
    step: 2,
    name: "Agente Estrategista RAG",
    role: "Recuperação de evidências científicas",
    module: "strategist_agent.py",
    inputs:
      "Características funcionais marcadas, nível (1–3), invariantes curriculares e enunciado.",
    outputs:
      "StrategyResult: diretiva psicopedagógica citada [T1..Tn] e lista de fontes DUA/MEC.",
    guardrail:
      "Filtro pré-prompt por barreira funcional; veta intervenções sem citação [Tn], acima de 40 palavras ou fora das características marcadas.",
    traceExample:
      "barreira: memoria_trabalho | 9 fontes recuperadas [T1..T9] | 0 citações sem lastro",
  },
  {
    id: "adaptador",
    step: 3,
    name: "Agente Adaptador Pedagógico",
    role: "Reescrita cirúrgica da apresentação",
    module: "adapter_agent.py",
    inputs:
      "Enunciado, nível calibrado, invariantes, diretiva RAG e eventual feedback do Auditor.",
    outputs:
      "AdaptationResult: texto adaptado, justificativas DUA e ScopeReport (isolamento de escopo).",
    guardrail:
      "Toda saída passa por verificar_escopo() (ordem via LCS e retenção da trava). Se reprovar, aciona saída de reserva determinística.",
    traceExample:
      "verificar_escopo(): aprovado | ordem LCS preservada | nível 2 em checklist numerada",
  },
  {
    id: "auditor",
    step: 4,
    name: "Agente Auditor de Integridade",
    role: "Validação e ciclo de auto-correção",
    module: "auditor.py",
    inputs:
      "Original, minuta adaptada, invariantes curriculares e características não selecionadas.",
    outputs:
      "RelatorioCiclo: aprovado, TRCC calculada, feedback corretivo ou requer_revisao_humana.",
    guardrail:
      "Exige TRCC ≥ 95%, 100% dos termos intocáveis e bloqueia gabarito/cálculo resolvido. Circuit breaker fail-closed após 2 retentativas.",
    traceExample:
      "Tentativa 1 reprovada (TRCC < 95%) → feedback enviado → Tentativa 2 aprovada (TRCC = 100%)",
  },
];

export interface BuildVsBuyRow {
  capability: string;
  decision: "Construir" | "Comprar / SaaS" | "Open-Source Local";
  solution: string;
  reason: string;
}

export const BUILD_VS_BUY_ROWS: BuildVsBuyRow[] = [
  {
    capability: "Orquestração, Auditor TRCC e PII Scrubber",
    decision: "Construir",
    solution: "Módulos Python sob medida + AST Zero-DB",
    reason: "Núcleo pedagógico e jurídico (LGPD Art. 14); exige controle determinístico fail-closed.",
  },
  {
    capability: "Catálogo DUA e Central de Acessibilidade",
    decision: "Construir",
    solution: "SSOT JSON modular + WCAG 2.1/2.2 AA",
    reason: "Expansão sem reindexar vetores (TDAH → TEA/Dislexia) e acessibilidade sem filtros destrutivos.",
  },
  {
    capability: "LLM de geração e auditoria",
    decision: "Comprar / SaaS",
    solution: "Anthropic Claude Haiku 5.5 (opt-in) / Ollama",
    reason: "Inviável treinar LLM próprio; ~US$ 0,0007/adaptação com salto de 0,57 → 0,97 sobre 8B local.",
  },
  {
    capability: "Hospedagem, Banco Vetorial e CI/CD",
    decision: "Comprar / SaaS",
    solution: "Vercel + Render + Supabase pgvector + GH Actions",
    reason: "Custo R$ 0/mês no MVP, TLS/RLS prontos e portabilidade imediata via Dockerfiles.",
  },
  {
    capability: "OCR, Voz e Embeddings/Reranker",
    decision: "Open-Source Local",
    solution: "Tesseract, faster-whisper, Qwen3-0.6B, mminilm",
    reason: "Zero custo por chamada e processamento local em memória, sem enviar áudio ou scans a terceiros.",
  },
];

export interface BaselineComparisonRow {
  experiment: string;
  baseline: string;
  irisApproach: string;
  delta: string;
  reading: string;
}

export const BASELINE_COMPARISON_ROWS: BaselineComparisonRow[] = [
  {
    experiment: "Semana 3 · Frases sustentadas pela base (40 perg.)",
    baseline: "LLM Puro (A): 44% [31–58%]",
    irisApproach: "RAG + LLM (C): 77% [69–84%]",
    delta: "+33 p.p.",
    reading: "IC 95% exclui zero (Holm significativo)",
  },
  {
    experiment: "Semana 3 · Fatos ou fontes inventadas",
    baseline: "LLM Puro (A): 32% [18–46%]",
    irisApproach: "RAG + LLM (C): 0%",
    delta: "−32 p.p.",
    reading: "Elimina alucinação de fonte no conjunto testado",
  },
  {
    experiment: "Semana 3 · Utilidade para o professor",
    baseline: "LLM Puro (A): 16% · Busca B3: 33%",
    irisApproach: "RAG + LLM (C): 50% [35–65%]",
    delta: "+34 p.p. vs A",
    reading: "85% útil ou parcialmente útil (C e B3)",
  },
  {
    experiment: "ADR-05 · Recuperação RAG (Precisão / Recall@5)",
    baseline: "BM25 (512 MB): CP 0,147 · R@5 0,20",
    irisApproach: "Qwen3 + Rerank50: CP 0,326 · R@5 0,42",
    delta: "+2,2× CP",
    reading: "Teto do gabarito = 0,821; 87% consultas cobertas",
  },
  {
    experiment: "ADR-11 · Qualidade e detecção de gabarito (270 ped.)",
    baseline: "Llama 3.1 8B: 0,57 · 0/13 gabaritos",
    irisApproach: "Claude Haiku (low): 0,97 · 8/13 gabaritos",
    delta: "+40 p.p.",
    reading: "Medido por juiz LLM (~US$ 0,0007/adaptação)",
  },
];

export interface RnfSummaryRow {
  code: string;
  requirement: string;
  target: string;
  measured: string;
  status: "conforme" | "nao-conforme";
  honestNote: string;
}

export const RNF_VALIDATION_ROWS: RnfSummaryRow[] = [
  {
    code: "RNF-04",
    requirement: "Retenção de conceitos-chave (TRCC)",
    target: "TRCC ≥ 95%",
    measured: "100% (90/90 saídas)",
    status: "conforme",
    honestNote:
      "Garantido pelo Auditor fail-closed + saída de reserva (com llama3.1:8b, 55/90 saídas foram retidas no escopo).",
  },
  {
    code: "RNF-05",
    requirement: "Redução sintática (ΔASL / Flesch)",
    target: "Redução ASL N2 e N3",
    measured: "N2 −5,50 | N3 −8,36 pal./frase",
    status: "conforme",
    honestNote:
      "IC 95% bootstrap exclui zero; mede estrutura textual na reserva, ainda sem teste em sala com estudantes.",
  },
  {
    code: "RNF-06",
    requirement: "Qualidade do RAG (3 métricas)",
    target: "F ≥ 0,90 · CP ≥ 0,85 · AR ≥ 0,88",
    measured: "F 0,95 (Opus) · CP 0,33 · AR 0,68",
    status: "nao-conforme",
    honestNote:
      "Faithfulness atinge meta no Opus (0,905 no Haiku); Context Precision e Relevancy ficam abaixo (recusas penalizam AR).",
  },
  {
    code: "RNF-07",
    requirement: "Latência de prova (5 questões)",
    target: "≤ 15 s (N1) / ≤ 40 s (N2–N3)",
    measured: "236,9 s a 463,8 s (Ollama local)",
    status: "nao-conforme",
    honestNote:
      "Medido apenas em llama3.1:8b local; falta benchmark formal na API Claude Haiku 5.5 em produção.",
  },
  {
    code: "RNF-08",
    requirement: "Orçamento de tokens (5 questões)",
    target: "≤ 8.000 tokens / ciclo",
    measured: "31.517 a 31.957 tokens",
    status: "nao-conforme",
    honestNote:
      "Gargalo mapeado: ~19,8k tokens (63%) concentrados no prompt do Agente Estrategista RAG.",
  },
];

export const RAG_METRICS_DETAIL = {
  faithfulness: [
    { model: "Claude Opus", mean: "0,950", ci: "[0,922; 0,978]", n: 35, reading: "Atinge meta ≥ 0,90" },
    { model: "Claude Haiku", mean: "0,905", ci: "[0,858; 0,947]", n: 38, reading: "Na fronteira da meta" },
  ],
  contextPrecision: [
    { method: "BM25 (Render 512 MB)", score: "0,147", ci: "[0,089; 0,221]", ceiling: "0,821" },
    { method: "Qwen3 + Rerank50 (Docker)", score: "0,326", ci: "[0,258; 0,395]", ceiling: "0,821" },
  ],
  humanAnchor: {
    labeled: "32 de 86 frases",
    minRequired: "20 frases",
    kappaRange: "κ = −0,118 a 0,133",
    conclusion:
      "Juízes de IA divergem do olhar humano em nuances pedagógicas — prova empírica de que a revisão docente (Etapa 5) é indispensável.",
  },
};

export interface ErrorAnalysisItem {
  title: string;
  evidence: string;
  rootCause: string;
  mitigation: string;
}

export const ERROR_ANALYSIS_ITEMS: ErrorAnalysisItem[] = [
  {
    title: "Reprovação de escopo em 8B local",
    evidence: "55/90 saídas do llama3.1:8b retidas (2 N1, 23 N2, 30 N3)",
    rootCause: "Modelos menores reescrevem termos travados ou alteram ordem lógica sob instruções densas.",
    mitigation: "Auditor fail-closed + saída de reserva garante TRCC = 100% e opt-in Claude Haiku eleva qualidade para 0,97.",
  },
  {
    title: "Abstenção imperfeita fora da base",
    evidence: "68% de abstenção em 25 perguntas fora do corpus (IC 48–84%)",
    rootCause: "Sem corte calibrado, LLM tenta responder; escore de busca tem AUC 0,91 mas deixou passar dose de medicamento.",
    mitigation: "Bloqueio de termos clínicos (RNF-03) + aviso de revisão docente obrigatória antes da exportação.",
  },
  {
    title: "Excesso de tokens no Estrategista",
    evidence: "~19.831 de ~31.700 tokens/ciclo (63% do total) no Estrategista",
    rootCause: "Envio de contexto amplo do corpus RAG repetido por questão no ciclo de 5 questões.",
    mitigation: "Comprimir/deduplicar trechos por barreira ativa (redução estimada de ~60% dos tokens).",
  },
];

export interface PresentationBlockPlan {
  block: string;
  slides: string;
  duration: string;
  focus: string;
}

export const PRESENTATION_TIME_PLAN: PresentationBlockPlan[] = [
  {
    block: "Integrante 1",
    slides: "Slides 01–03",
    duration: "3,0 min",
    focus: "Abertura, Problema, Proposta, Justificativa ML/LLMs e Critérios de Sucesso",
  },
  {
    block: "Integrante 2",
    slides: "Slides 04–05",
    duration: "3,0 min",
    focus: "Arquitetura, Fluxo de Dados, Componentes ML/LLM, Multiagentes e ADRs",
  },
  {
    block: "Integrante 3",
    slides: "Slides 06–07",
    duration: "3,5 min",
    focus: "Demonstração em Produção (5 Etapas + Acessibilidade) e Andaime ao Vivo",
  },
  {
    block: "Integrante 4",
    slides: "Slides 08–10",
    duration: "3,0 min",
    focus: "Deploy, Containers, CI/CD, Custos (Build vs. Buy), Monitoramento, Drift e Retreino",
  },
  {
    block: "Integrante 5",
    slides: "Slides 11–12",
    duration: "2,5 min",
    focus: "Avaliação, Baselines, Análise de Erros, Limitações Críticas e Encerramento",
  },
];

export const TEAM_MEMBERS = [
  "Ian Costa Guimarães",
  "Maria Eduarda",
  "Matheus Rosa",
  "Samantha Yumi",
  "Sarah Gleice",
];
