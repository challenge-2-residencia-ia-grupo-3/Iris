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
    criterionLabel: "Abertura",
    durationMin: 0.5,
    speakerBlock: "Bloco 1",
  },
  {
    id: "problema-proposta",
    number: 2,
    title: "Problema, público-alvo e proposta",
    group: "1. Problema e Proposta",
    criterionLabel: "1. Problema e Proposta",
    durationMin: 1.5,
    speakerBlock: "Bloco 1",
  },
  {
    id: "criterios-ia",
    number: 3,
    title: "Por que ML/LLMs e critérios de sucesso",
    group: "1. Problema e Proposta",
    criterionLabel: "1. Justificativa IA e Metas",
    durationMin: 1.0,
    speakerBlock: "Bloco 1",
  },
  {
    id: "arquitetura",
    number: 4,
    title: "Arquitetura end-to-end e fluxo de dados",
    group: "2. Arquitetura",
    criterionLabel: "2. Arquitetura e Fluxo",
    durationMin: 1.5,
    speakerBlock: "Bloco 2",
  },
  {
    id: "multiagentes-decisoes",
    number: 5,
    title: "Multiagentes e decisões arquiteturais",
    group: "2. Arquitetura",
    criterionLabel: "2. Agentes e Alternativas",
    durationMin: 1.5,
    speakerBlock: "Bloco 2",
  },
  {
    id: "demonstracao-fluxo",
    number: 6,
    title: "Demonstração em produção (5 etapas)",
    group: "3. Demonstração",
    criterionLabel: "3. Demonstração ao Vivo",
    durationMin: 2.0,
    speakerBlock: "Bloco 3",
  },
  {
    id: "demonstracao-andaime",
    number: 7,
    title: "Calibração ao vivo em 3 níveis",
    group: "3. Demonstração",
    criterionLabel: "3. Andaime Cognitivo",
    durationMin: 1.5,
    speakerBlock: "Bloco 3",
  },
  {
    id: "producao-cicd",
    number: 8,
    title: "Deploy, containers e CI/CD",
    group: "4. Produção e Custos",
    criterionLabel: "4. Produção e Automação",
    durationMin: 1.0,
    speakerBlock: "Bloco 4",
  },
  {
    id: "custos-build-buy",
    number: 9,
    title: "Custos e construir vs. comprar",
    group: "4. Produção e Custos",
    criterionLabel: "4. Custos e Build vs. Buy",
    durationMin: 1.0,
    speakerBlock: "Bloco 4",
  },
  {
    id: "monitoramento-drift",
    number: 10,
    title: "Logs Zero-PII, drift e atualização",
    group: "5. Monitoramento e Drift",
    criterionLabel: "5. Monitoramento e Drift",
    durationMin: 1.0,
    speakerBlock: "Bloco 4",
  },
  {
    id: "avaliacao-resultados",
    number: 11,
    title: "Baselines, resultados e análise de erros",
    group: "6. Avaliação e Resultados",
    criterionLabel: "6. Avaliação e Resultados",
    durationMin: 2.0,
    speakerBlock: "Bloco 5",
  },
  {
    id: "encerramento-roteiro",
    number: 12,
    title: "Limitações, roadmap e divisão (15 min)",
    group: "7 & 8. Equipe e Tempo",
    criterionLabel: "7 & 8. Equipe e Tempo",
    durationMin: 0.5,
    speakerBlock: "Bloco 5",
  },
];

export const TOTAL_PRESENTATION_MINUTES = SLIDES_META.reduce(
  (acc, slide) => acc + slide.durationMin,
  0
);

export interface SuccessCriterionItem {
  id: string;
  code: string;
  shortTitle: string;
  metric: string;
  target: string;
  verification: string;
}

export const SUCCESS_CRITERIA_ITEMS: SuccessCriterionItem[] = [
  {
    id: "lgpd",
    code: "RNF-01/02",
    shortTitle: "Privacidade LGPD",
    metric: "0 tabelas de alunos",
    target: "Zero-Database + 0 PII enviado sem mascarar",
    verification: "Auditoria AST no CI + 416 casos PII",
  },
  {
    id: "trcc",
    code: "RNF-04",
    shortTitle: "Rigor curricular",
    metric: "TRCC ≥ 95%",
    target: "100% dos termos intocáveis preservados, sem gabarito",
    verification: "Auditor fail-closed no Golden Benchmark",
  },
  {
    id: "sintaxe",
    code: "RNF-05",
    shortTitle: "Carga sintática",
    metric: "ΔASL < 0",
    target: "Redução estatística nos Níveis 2 e 3",
    verification: "Bootstrap emparelhado (2.000 reamostras)",
  },
  {
    id: "rag",
    code: "RNF-06",
    shortTitle: "Lastro científico",
    metric: "F ≥ 0,90",
    target: "Faithfulness ≥ 0,90 · CP ≥ 0,85 · AR ≥ 0,88",
    verification: "Juízes LLM + âncora humana (#108)",
  },
  {
    id: "eficiencia",
    code: "RNF-07/08",
    shortTitle: "Latência e tokens",
    metric: "≤ 40 s · ≤ 8k",
    target: "Prova de 5 questões: ≤ 15 s (N1) / 40 s (N2–N3)",
    verification: "Benchmark ponta a ponta + telemetria",
  },
  {
    id: "wcag",
    code: "RNF-09",
    shortTitle: "Acessibilidade",
    metric: "WCAG AA",
    target: "WCAG 2.1 → 2.2 AA · alvos ≥ 44 px",
    verification: "353 testes Vitest/axe-core + Central A11y",
  },
];

export interface ArchitecturalDecision {
  adr: string;
  topic: string;
  chosen: string;
  rejected: string;
  why: string;
}

export const ARCHITECTURAL_DECISIONS: ArchitecturalDecision[] = [
  {
    adr: "ADR-01/10",
    topic: "Dados de alunos",
    chosen: "Zero-DB + Perfil .json + docente.*",
    rejected: "Banco centralizado de estudantes",
    why: "LGPD Art. 14: elimina vazamento de perfis de menores mantendo histórico docente sanitizado.",
  },
  {
    adr: "ADR-12",
    topic: "Orquestração",
    chosen: "Sequencial (max_retries = 2)",
    rejected: "LangGraph com checkpointer em produção",
    why: "Equivalência 30/30 no benchmark; checkpointer persistente atritaria com Zero-DB.",
  },
  {
    adr: "ADR-05/13",
    topic: "Busca RAG",
    chosen: "pgvector (Qwen3+mminilm) + BM25 (512 MB)",
    rejected: "ChromaDB dedicado",
    why: "Banco único com RLS no Supabase; Recall@5 saltou de 0,20 para 0,42; BM25 cabe no Render Free.",
  },
  {
    adr: "ADR-11",
    topic: "LLM externo",
    chosen: "Privacy by Default (false) + opt-in Haiku",
    rejected: "API externa aberta por padrão / só 8B local",
    why: "Haiku fez 0,97 vs 0,57 do Llama (270 pedidos) e achou 8/13 gabaritos vs 0/13.",
  },
];

export interface ProductionStepShot {
  id: string;
  stepLabel: string;
  title: string;
  oneLiner: string;
  badge: string;
  imagePath: string;
  imageAlt: string;
  featuredInPrint: boolean;
}

export const PRODUCTION_DEMO_SHOTS: ProductionStepShot[] = [
  {
    id: "login-a11y",
    stepLabel: "Acesso + A11y",
    title: "Login, Convidado e Central de Acessibilidade",
    oneLiner:
      "Alto contraste independente, daltonismo, fonte para dislexia e redução de movimento (PR #187).",
    badge: "Vercel · WCAG 2.1/2.2 AA",
    imagePath: "/sobre/e2e_01_login.png",
    imageAlt:
      "Tela inicial da Plataforma Íris em produção com login docente, modo convidado e acessibilidade",
    featuredInPrint: false,
  },
  {
    id: "etapa1-pii",
    stepLabel: "1. Material + PII",
    title: "OCR, texto e descarte imediato de PII",
    oneLiner:
      "Detecta e troca nome, escola e CPF por [ESTUDANTE], [ESCOLA] e [CPF] antes da IA.",
    badge: "Zero-Retention · HTTP 422",
    imagePath: "/sobre/e2e_02_etapa1_pii.png",
    imageAlt:
      "Etapa 1 em produção evidenciando substituição automática de escola, estudante e CPF antes do envio à IA",
    featuredInPrint: true,
  },
  {
    id: "etapa2-perfil",
    stepLabel: "2. Perfil + Voz",
    title: "Barreiras cirúrgicas, voz local e Perfil Portátil",
    oneLiner:
      "Seleciona só a barreira observada, transcreve áudio com faster-whisper ou importa .json.",
    badge: "Sem rótulo clínico · SSOT",
    imagePath: "/sobre/e2e_03_etapa2_perfil.png",
    imageAlt:
      "Etapa 2 em produção exibindo seleção cirúrgica de características funcionais, voz e perfil portátil",
    featuredInPrint: true,
  },
  {
    id: "etapa3-travas",
    stepLabel: "3. Nível + Travas",
    title: "Andaime em 3 níveis e travas curriculares",
    oneLiner:
      "Trava verbo BNCC e conceitos obrigatórios que a IA é proibida de remover ou simplificar.",
    badge: "TRCC ≥ 95% · Anti-muleta",
    imagePath: "/sobre/e2e_04_etapa3_travas.png",
    imageAlt:
      "Etapa 3 em produção mostrando Nível 2 Moderado e conceitos-chave travados",
    featuredInPrint: false,
  },
  {
    id: "etapa4-agentes",
    stepLabel: "4. IA + RAG",
    title: "Multiagentes com 9 fontes DUA e auditoria",
    oneLiner:
      "Saída limpa para o docente com painel expansível das citações [T1..T9] e aviso fail-closed.",
    badge: "9 fontes [T1..T9] · Fail-closed",
    imagePath: "/sobre/e2e_05_etapa4_agentes.png",
    imageAlt:
      "Etapa 4 em produção mostrando exercício em checklist numerada, agentes e 9 fontes científicas",
    featuredInPrint: true,
  },
  {
    id: "etapa5-revisao",
    stepLabel: "5. Revisão + PDF",
    title: "Revisão lado a lado e exportação liberada",
    oneLiner:
      "Aprovação docente questão a questão desbloqueia PDF neutro (89,8 KB) e DOCX editável.",
    badge: "HITL obrigatório · PDF/DOCX",
    imagePath: "/sobre/e2e_07_etapa5_exportacao.png",
    imageAlt:
      "Etapa 5 em produção com questões homologadas, justificativa DUA e botões de exportar PDF e DOCX",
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
  deltaAsl: string;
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
  selectedBarrier: "Comandos múltiplos em memória de trabalho",
  variants: [
    {
      level: 0,
      label: "Original",
      shortDesc: "Sem adaptação",
      rule: "Enunciado bruto enviado na Etapa 1.",
      lines: [
        "Resolva a equação 2x + 6 = 14 e, em seguida, verifique se o valor encontrado está correto substituindo-o na expressão inicial.",
      ],
      preservedLock: ["equação", "2x + 6 = 14", "verificar valor"],
      deltaAsl: "Base",
      antiCrutchNote: "Dois comandos encadeados em uma única frase longa.",
    },
    {
      level: 1,
      label: "Nível 1 — Leve",
      shortDesc: "Ênfase visual",
      rule: "Destaca verbos de comando mantendo 100% da frase original.",
      lines: [
        "**Resolva** a equação **2x + 6 = 14** e, em seguida, **verifique** se o valor encontrado está correto substituindo-o na expressão inicial.",
      ],
      preservedLock: ["equação", "2x + 6 = 14", "verificar valor"],
      deltaAsl: "TRCC 100%",
      antiCrutchNote: "Nenhuma pista de cálculo ou passo resolvido.",
    },
    {
      level: 2,
      label: "Nível 2 — Moderado",
      shortDesc: "Checklist",
      rule: "Quebra comandos múltiplos em etapas com caixas de verificação.",
      lines: [
        "1. [ ] **Resolva** a equação **2x + 6 = 14**.",
        "2. [ ] **Verifique** se o valor encontrado para x torna a igualdade verdadeira.",
      ],
      preservedLock: ["equação", "2x + 6 = 14", "verificar valor"],
      deltaAsl: "ΔASL −5,50",
      antiCrutchNote: "Reduz carga de leitura sem entregar x = 4.",
    },
    {
      level: 3,
      label: "Nível 3 — Intensivo",
      shortDesc: "Passo + pausa",
      rule: "Uma etapa por vez com pausa de autorregulação.",
      lines: [
        "Etapa A — **Resolva** a equação **2x + 6 = 14** no espaço abaixo.",
        "Pausa rápida: releia o valor de x que você encontrou antes de avançar.",
        "Etapa B — **Substitua** esse valor na equação original e **verifique** se os dois lados ficam iguais.",
      ],
      preservedLock: ["equação", "2x + 6 = 14", "verificar valor"],
      deltaAsl: "ΔASL −8,36 · ΔFlesch +11,48",
      antiCrutchNote: "Segmentação máxima preservando integralmente a habilidade BNCC.",
    },
  ],
};

export interface AgentNodeSpec {
  id: "extrator" | "estrategista" | "adaptador" | "auditor";
  step: number;
  name: string;
  role: string;
  module: string;
  contract: string;
  guardrail: string;
  traceExample: string;
}

export const MULTI_AGENT_NODES: AgentNodeSpec[] = [
  {
    id: "extrator",
    step: 1,
    name: "Extrator Curricular",
    role: "Invariantes BNCC",
    module: "curriculum_extractor.py",
    contract: "CurriculumInvariants: verbo BNCC + termos intocáveis + alerta anti-muleta.",
    guardrail: "Injeta todas as travas manuais do docente e tem fallback léxico.",
    traceExample: 'verbo: "resolver" | intocaveis: ["equação", "2x + 6 = 14"]',
  },
  {
    id: "estrategista",
    step: 2,
    name: "Estrategista RAG",
    role: "Evidências DUA/MEC",
    module: "strategist_agent.py",
    contract: "StrategyResult: diretiva psicopedagógica citada [T1..Tn].",
    guardrail: "Filtra por barreira ativa; veta trechos sem citação [Tn] ou fora do escopo.",
    traceExample: "barreira: memoria_trabalho | 9 fontes [T1..T9] | 0 sem lastro",
  },
  {
    id: "adaptador",
    step: 3,
    name: "Adaptador Pedagógico",
    role: "Reescrita cirúrgica",
    module: "adapter_agent.py",
    contract: "AdaptationResult: texto adaptado + justificativas DUA + ScopeReport.",
    guardrail: "verificar_escopo() checa ordem LCS e trava; reprovado aciona reserva.",
    traceExample: "verificar_escopo(): aprovado | ordem LCS ok | checklist N2",
  },
  {
    id: "auditor",
    step: 4,
    name: "Auditor Fail-Closed",
    role: "TRCC ≥ 95% · 2 retries",
    module: "auditor.py",
    contract: "RelatorioCiclo: aprovado, TRCC, feedback ou requer_revisao_humana.",
    guardrail: "Bloqueia entrega de gabarito; circuit breaker após 2 retentativas.",
    traceExample: "Tentativa 1 reprovada → retry → Tentativa 2 aprovada (TRCC 1,00)",
  },
];

export interface CostScenario {
  id: "mvp" | "escala" | "local";
  label: string;
  infraCost: string;
  perExamCost: string;
  stack: string;
  ragMode: string;
  tradeoff: string;
}

export const COST_SCENARIOS: CostScenario[] = [
  {
    id: "mvp",
    label: "Produção Atual (Free)",
    infraCost: "R$ 0 / mês",
    perExamCost: "~US$ 0,0035 / prova (5q)",
    stack: "Vercel Hobby + Render Free (512 MB) + Supabase Free + Claude Haiku",
    ragMode: "BM25 em memória (1.881 chunks)",
    tradeoff: "Cold start ~40 s após 15 min inativo; zero cartão para hospedar.",
  },
  {
    id: "escala",
    label: "Escala Nuvem (≥ 4 GB)",
    infraCost: "Cloud Run / Oracle ARM",
    perExamCost: "~US$ 0,0035 / prova (5q)",
    stack: "Mesmo backend/Dockerfile + Supabase pgvector HNSW + Claude Haiku",
    ragMode: "Qwen3-Embedding-0.6B + mminilm reranker",
    tradeoff: "Sem reescrita de código; ativa busca densa (+2,2× precisão de contexto).",
  },
  {
    id: "local",
    label: "On-Premise Escolar",
    infraCost: "Hardware local (Docker)",
    perExamCost: "US$ 0 / prova",
    stack: "make up (pgvector:pg16 + FastAPI + Next.js + Ollama llama3.1:8b)",
    ragMode: "Qwen3 + mminilm + OCR + Whisper local",
    tradeoff: "100% offline e zero API externa; menor taxa de aprovação em N2/N3.",
  },
];

export const BUILD_VS_BUY_GROUPS: Array<{
  category: "Construir" | "Open-Source Local" | "Comprar / SaaS";
  items: string[];
  reason: string;
}> = [
  {
    category: "Construir",
    items: ["Orquestrador & Auditor TRCC", "PII Scrubber Zero-Retention", "Catálogo SSOT & Central A11y"],
    reason: "Core pedagógico e compliance LGPD Art. 14.",
  },
  {
    category: "Open-Source Local",
    items: ["Tesseract OCR (pt-BR)", "faster-whisper (voz em memória)", "Qwen3-0.6B & mminilm"],
    reason: "Custo zero por chamada sem vazar áudio ou scans.",
  },
  {
    category: "Comprar / SaaS",
    items: ["Anthropic Claude Haiku (opt-in)", "Supabase Postgres + pgvector", "Vercel · Render · GH Actions"],
    reason: "Evita treinar LLM/infra do zero (~US$ 0,0007/adaptação).",
  },
];

export interface BaselineBarMetric {
  id: string;
  label: string;
  context: string;
  baselineLabel: string;
  baselinePct: number;
  baselineDisplay: string;
  irisLabel: string;
  irisPct: number;
  irisDisplay: string;
  betterDirection: "higher" | "lower";
  note: string;
}

export const BASELINE_BAR_METRICS: BaselineBarMetric[] = [
  {
    id: "sustentadas",
    label: "Frases sustentadas pela base",
    context: "Semana 3 · 40 perguntas",
    baselineLabel: "LLM Puro (A)",
    baselinePct: 44,
    baselineDisplay: "44%",
    irisLabel: "RAG + LLM (C)",
    irisPct: 77,
    irisDisplay: "77%",
    betterDirection: "higher",
    note: "+33 p.p. (IC 95% exclui zero)",
  },
  {
    id: "alucinacao",
    label: "Fatos ou fontes inventadas",
    context: "Semana 3 · 40 perguntas",
    baselineLabel: "LLM Puro (A)",
    baselinePct: 32,
    baselineDisplay: "32%",
    irisLabel: "RAG + LLM (C)",
    irisPct: 2,
    irisDisplay: "0%",
    betterDirection: "lower",
    note: "Zero fatos inventados com RAG",
  },
  {
    id: "qualidade-llm",
    label: "Adaptações aprovadas (juiz)",
    context: "ADR-11 · 270 pedidos",
    baselineLabel: "Llama 3.1 8B local",
    baselinePct: 57,
    baselineDisplay: "57%",
    irisLabel: "Claude Haiku (low)",
    irisPct: 97,
    irisDisplay: "97%",
    betterDirection: "higher",
    note: "Gabaritos bloqueados: 8/13 vs 0/13",
  },
  {
    id: "precisao-rag",
    label: "Precisão de contexto (teto 82%)",
    context: "ADR-05 · Recuperação",
    baselineLabel: "BM25 (512 MB)",
    baselinePct: 15,
    baselineDisplay: "0,147",
    irisLabel: "Qwen3 + Rerank50",
    irisPct: 33,
    irisDisplay: "0,326",
    betterDirection: "higher",
    note: "+2,2× precisão · Recall@5 0,20 → 0,42",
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
    requirement: "TRCC (Retenção curricular)",
    target: "≥ 95%",
    measured: "100% (90/90)",
    status: "conforme",
    honestNote: "Garantido pelo Auditor fail-closed + reserva determinística.",
  },
  {
    code: "RNF-05",
    requirement: "Redução sintática (ΔASL)",
    target: "Redução N2/N3",
    measured: "N2 −5,50 · N3 −8,36",
    status: "conforme",
    honestNote: "IC 95% exclui zero; falta teste de leitura com estudantes.",
  },
  {
    code: "RNF-06",
    requirement: "Qualidade RAG",
    target: "F 0,90 · CP 0,85 · AR 0,88",
    measured: "F 0,95 · CP 0,33 · AR 0,68",
    status: "nao-conforme",
    honestNote: "Faithfulness atinge meta no Opus (0,905 Haiku); CP/AR abaixo.",
  },
  {
    code: "RNF-07",
    requirement: "Latência (5 questões)",
    target: "≤ 15 s / 40 s",
    measured: "236,9 s – 463,8 s",
    status: "nao-conforme",
    honestNote: "Medido só em llama3.1:8b local; falta benchmark na API Haiku.",
  },
  {
    code: "RNF-08",
    requirement: "Tokens (5 questões)",
    target: "≤ 8.000",
    measured: "~31.700 tokens",
    status: "nao-conforme",
    honestNote: "63% (~19,8k) concentrados no prompt do Estrategista RAG.",
  },
];

export const RAG_METRICS_DETAIL = {
  humanAnchor: {
    labeled: "32 / 86 frases",
    kappaRange: "κ = −0,118 a 0,133",
    conclusion:
      "Baixa concordância humano × juiz LLM comprova que a revisão docente (Etapa 5) é insubstituível.",
  },
};

export interface ErrorAnalysisItem {
  title: string;
  stat: string;
  cause: string;
  action: string;
}

export const ERROR_ANALYSIS_ITEMS: ErrorAnalysisItem[] = [
  {
    title: "Escopo no Llama 8B local",
    stat: "55 / 90 retidas",
    cause: "8B perde travas em N2/N3.",
    action: "Auditor ativa reserva + opt-in Haiku (0,97).",
  },
  {
    title: "Abstenção fora da base",
    stat: "68% (25 perg.)",
    cause: "AUC 0,91 no escore, mas deixou passar dose médica.",
    action: "Bloqueio clínico (RNF-03) + revisão HITL.",
  },
  {
    title: "Estouro no Estrategista",
    stat: "19,8k / 31,7k tok",
    cause: "Contexto RAG longo repetido por questão.",
    action: "Comprimir/deduplicar contexto (−60% tokens).",
  },
];

export interface PresentationBlockPlan {
  id: string;
  block: string;
  slides: string;
  durationMin: number;
  durationLabel: string;
  focus: string;
}

export const PRESENTATION_TIME_PLAN: PresentationBlockPlan[] = [
  {
    id: "b1",
    block: "Integrante 1",
    slides: "01–03",
    durationMin: 3.0,
    durationLabel: "3,0 min",
    focus: "Problema, proposta, justificativa ML/LLM e metas de sucesso",
  },
  {
    id: "b2",
    block: "Integrante 2",
    slides: "04–05",
    durationMin: 3.0,
    durationLabel: "3,0 min",
    focus: "Arquitetura end-to-end, fluxo de dados, multiagentes e ADRs",
  },
  {
    id: "b3",
    block: "Integrante 3",
    slides: "06–07",
    durationMin: 3.5,
    durationLabel: "3,5 min",
    focus: "Demonstração em produção (5 etapas + A11y) e andaime ao vivo",
  },
  {
    id: "b4",
    block: "Integrante 4",
    slides: "08–10",
    durationMin: 3.0,
    durationLabel: "3,0 min",
    focus: "Deploy, containers, CI/CD, custos (Build vs. Buy), logs e drift",
  },
  {
    id: "b5",
    block: "Integrante 5",
    slides: "11–12",
    durationMin: 2.5,
    durationLabel: "2,5 min",
    focus: "Baselines, resultados, análise de erros, limitações e fechamento",
  },
];

export const TEAM_MEMBERS = [
  "Ian Costa Guimarães",
  "Maria Eduarda",
  "Matheus Rosa",
  "Samantha Yumi",
  "Sarah Gleice",
];
