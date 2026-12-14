export type SlideGroup =
  | "Abertura"
  | "1. Problema e Proposta"
  | "2. Arquitetura"
  | "3. Demonstração"
  | "4. Produção e Custos"
  | "5. Monitoramento e Drift"
  | "6. Avaliação e Resultados"
  | "Encerramento";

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
    id: "problema-contraste",
    number: 2,
    title: "O risco de adaptar com LLMs genéricos",
    group: "1. Problema e Proposta",
    criterionLabel: "1. Problema e Proposta",
    durationMin: 1.0,
    speakerBlock: "Bloco 1",
  },
  {
    id: "por-que-ia-metas",
    number: 3,
    title: "Por que ML + RAG + LLMs e critérios de sucesso",
    group: "1. Problema e Proposta",
    criterionLabel: "1. Justificativa IA e Metas",
    durationMin: 1.0,
    speakerBlock: "Bloco 1",
  },
  {
    id: "arquitetura-fluxo",
    number: 4,
    title: "Arquitetura end-to-end e fluxo Zero-Retention",
    group: "2. Arquitetura",
    criterionLabel: "2. Arquitetura e Fluxo",
    durationMin: 1.0,
    speakerBlock: "Bloco 2",
  },
  {
    id: "multiagentes",
    number: 5,
    title: "Orquestração sequencial de 4 agentes",
    group: "2. Arquitetura",
    criterionLabel: "2. Sistema Multiagentes",
    durationMin: 1.0,
    speakerBlock: "Bloco 2",
  },
  {
    id: "decisoes-adrs",
    number: 6,
    title: "Decisões arquiteturais e alternativas descartadas",
    group: "2. Arquitetura",
    criterionLabel: "2. ADRs e Alternativas",
    durationMin: 1.0,
    speakerBlock: "Bloco 2",
  },
  {
    id: "demo-producao",
    number: 7,
    title: "Jornada real em produção (5 etapas + A11y)",
    group: "3. Demonstração",
    criterionLabel: "3. Demonstração em Produção",
    durationMin: 1.5,
    speakerBlock: "Bloco 3",
  },
  {
    id: "demo-andaime",
    number: 8,
    title: "Calibração ao vivo do andaime em 3 níveis",
    group: "3. Demonstração",
    criterionLabel: "3. Andaime Cognitivo",
    durationMin: 1.5,
    speakerBlock: "Bloco 3",
  },
  {
    id: "producao-cicd",
    number: 9,
    title: "CI/CD, containers e deploy contínuo em nuvem",
    group: "4. Produção e Custos",
    criterionLabel: "4. Produção e Automação",
    durationMin: 1.0,
    speakerBlock: "Bloco 4",
  },
  {
    id: "custos-build-buy",
    number: 10,
    title: "Análise de custos e construir vs. comprar",
    group: "4. Produção e Custos",
    criterionLabel: "4. Custos e Build vs. Buy",
    durationMin: 1.0,
    speakerBlock: "Bloco 4",
  },
  {
    id: "monitoramento-logs",
    number: 11,
    title: "Observabilidade Zero-PII e resiliência fail-closed",
    group: "5. Monitoramento e Drift",
    criterionLabel: "5. Logs e Monitoramento",
    durationMin: 0.75,
    speakerBlock: "Bloco 4",
  },
  {
    id: "drift-retreino",
    number: 12,
    title: "Detecção de drift e ciclo de atualização",
    group: "5. Monitoramento e Drift",
    criterionLabel: "5. Drift e Retreino",
    durationMin: 0.75,
    speakerBlock: "Bloco 4",
  },
  {
    id: "avaliacao-baselines",
    number: 13,
    title: "Avaliação: comparação com baselines",
    group: "6. Avaliação e Resultados",
    criterionLabel: "6. Comparação com Baselines",
    durationMin: 1.0,
    speakerBlock: "Bloco 5",
  },
  {
    id: "avaliacao-rnf-erros",
    number: 14,
    title: "Resultados vs. metas (RNF) e análise de erros",
    group: "6. Avaliação e Resultados",
    criterionLabel: "6. Resultados e Erros",
    durationMin: 1.0,
    speakerBlock: "Bloco 5",
  },
  {
    id: "limitacoes-ancora",
    number: 15,
    title: "Âncora humana e limitações declaradas",
    group: "6. Avaliação e Resultados",
    criterionLabel: "6. Limitações e HITL",
    durationMin: 0.5,
    speakerBlock: "Bloco 5",
  },
  {
    id: "encerramento",
    number: 16,
    title: "Autonomia para o estudante, controle para o docente",
    group: "Encerramento",
    criterionLabel: "Encerramento e Perguntas",
    durationMin: 0.5,
    speakerBlock: "Bloco 5",
  },
  // Material de apoio: fora dos 15 minutos da fala (durationMin 0).
  {
    id: "glossario",
    number: 17,
    title: "Glossário de siglas",
    group: "Encerramento",
    criterionLabel: "Apoio · Glossário",
    durationMin: 0,
    speakerBlock: "Apoio",
  },
  {
    id: "quiz",
    number: 18,
    title: "Quiz: 5 perguntas sobre a Íris",
    group: "Encerramento",
    criterionLabel: "Apoio · Quiz",
    durationMin: 0,
    speakerBlock: "Apoio",
  },
];

export const TOTAL_PRESENTATION_MINUTES = SLIDES_META.reduce(
  (acc, slide) => acc + slide.durationMin,
  0
);

export interface SuccessCriterionItem {
  code: string;
  shortTitle: string;
  metric: string;
  verification: string;
}

export const SUCCESS_CRITERIA_ITEMS: SuccessCriterionItem[] = [
  {
    code: "RNF-01/02",
    shortTitle: "Privacidade LGPD",
    metric: "0 tabelas de aluno · 0 PII",
    verification: "Só docente.* e RAG · AST + 416 PII",
  },
  {
    code: "RNF-04",
    shortTitle: "Rigor curricular",
    metric: "TRCC ≥ 95%",
    verification: "Auditor fail-closed",
  },
  {
    code: "RNF-05",
    shortTitle: "Carga sintática",
    metric: "ΔASL < 0 (N2/N3)",
    verification: "Bootstrap 2.000×",
  },
  {
    code: "RNF-06",
    shortTitle: "Lastro RAG",
    metric: "F ≥ 0,90 · CP 0,85",
    verification: "Juízes LLM + âncora",
  },
  {
    code: "RNF-07/08",
    shortTitle: "Eficiência (5q)",
    metric: "≤ 40 s · ≤ 8k tok",
    verification: "Benchmark ponta a ponta",
  },
  {
    code: "RNF-09",
    shortTitle: "Acessibilidade",
    metric: "WCAG 2.1/2.2 AA",
    verification: "354 testes axe-core",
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
    adr: "ADR-01 / 10",
    topic: "Dados de estudantes",
    chosen: "Zero-DB de alunos + Perfil .json + docente.*",
    rejected: "Banco relacional centralizado de alunos",
    why: "Cumpre LGPD Art. 14 eliminando risco de vazamento de perfis de menores.",
  },
  {
    adr: "ADR-12",
    topic: "Orquestração multiagente",
    chosen: "Sequencial em produção (max_retries = 2)",
    rejected: "LangGraph com checkpointer persistente",
    why: "Equivalência 30/30 no benchmark; checkpointer atritaria com Zero-DB.",
  },
  {
    adr: "ADR-05 / 13",
    topic: "Busca vetorial & RAG",
    chosen: "pgvector (Qwen3+mminilm) + BM25 em 512 MB",
    rejected: "ChromaDB separado",
    why: "Banco único com RLS no Supabase; Recall@5 foi de 0,20 → 0,42; BM25 cabe no plano gratuito.",
  },
  {
    adr: "ADR-11",
    topic: "Governança de LLM externo",
    chosen: "Privacy by Default (false) + opt-in Claude Haiku",
    rejected: "API externa ligada por padrão / só 8B local",
    why: "Haiku fez 0,97 vs. 0,57 do Llama (270 pedidos) e achou 8/13 gabaritos vs. 0/13.",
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
    id: "etapa1-pii",
    stepLabel: "1. Material + PII",
    title: "Ingestão multimodal e mascaramento de PII",
    oneLiner:
      "Detecta e troca escola, aluno e CPF por [ESCOLA], [ESTUDANTE] e [CPF] antes da IA.",
    badge: "Zero-Retention · OCR",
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
      "Marca apenas a barreira observada, transcreve áudio (faster-whisper) ou importa .json.",
    badge: "Sem laudo clínico · SSOT",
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
      "Trava verbo BNCC e conceitos obrigatórios que o adaptador não pode remover.",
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
      "Saída limpa para o docente, painel expansível de fontes [T1..T9] e aviso fail-closed.",
    badge: "9 fontes DUA · Fail-closed",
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
  {
    id: "login-a11y",
    stepLabel: "Acesso + A11y",
    title: "Login, Modo Convidado e Central de Acessibilidade",
    oneLiner:
      "Alto contraste independente, daltonismo, fonte para dislexia e redução de movimento.",
    badge: "Vercel · WCAG 2.1/2.2 AA",
    imagePath: "/sobre/e2e_01_login.png",
    imageAlt:
      "Tela inicial da Plataforma Íris em produção com login docente, modo convidado e acessibilidade",
    featuredInPrint: false,
  },
];

export interface ScaffoldingLine {
  text: string;
  checkbox?: boolean;
  stepNumber?: string;
}

export interface ScaffoldingDemoVariant {
  level: 0 | 1 | 2 | 3;
  label: string;
  shortDesc: string;
  rule: string;
  lines: ScaffoldingLine[];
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
      rule: "Enunciado bruto enviado pelo docente na Etapa 1.",
      lines: [
        {
          text: "Resolva a equação 2x + 6 = 14 e, em seguida, verifique se o valor encontrado está correto substituindo-o na expressão inicial.",
        },
      ],
      preservedLock: ["equação", "2x + 6 = 14", "verificar valor"],
      deltaAsl: "Original",
      antiCrutchNote: "Dois comandos encadeados na mesma frase sobrecarregam a memória de trabalho.",
    },
    {
      level: 1,
      label: "Nível 1 — Leve",
      shortDesc: "Ênfase visual",
      rule: "Destaca verbos de comando mantendo 100% do fraseado original.",
      lines: [
        {
          text: "**Resolva** a equação **2x + 6 = 14** e, em seguida, **verifique** se o valor encontrado está correto substituindo-o na expressão inicial.",
        },
      ],
      preservedLock: ["equação", "2x + 6 = 14", "verificar valor"],
      deltaAsl: "TRCC 100%",
      antiCrutchNote: "Nenhuma pista de cálculo ou passo resolvido.",
    },
    {
      level: 2,
      label: "Nível 2 — Moderado",
      shortDesc: "Checklist",
      rule: "Quebra comandos múltiplos em etapas com caixas de conferência.",
      lines: [
        {
          stepNumber: "1.",
          checkbox: true,
          text: "**Resolva** a equação **2x + 6 = 14**.",
        },
        {
          stepNumber: "2.",
          checkbox: true,
          text: "**Verifique** se o valor encontrado para x torna a igualdade verdadeira.",
        },
      ],
      preservedLock: ["equação", "2x + 6 = 14", "verificar valor"],
      deltaAsl: "ΔASL −5,50",
      antiCrutchNote: "Reduz carga de leitura sem entregar x = 4.",
    },
    {
      level: 3,
      label: "Nível 3 — Intensivo",
      shortDesc: "Passo + pausa",
      rule: "Uma etapa por vez com pausa explícita de autorregulação.",
      lines: [
        {
          stepNumber: "A.",
          checkbox: true,
          text: "**Resolva** a equação **2x + 6 = 14** no espaço abaixo.",
        },
        {
          text: "Pausa rápida: releia o valor de x que você encontrou antes de avançar.",
        },
        {
          stepNumber: "B.",
          checkbox: true,
          text: "**Substitua** esse valor na equação original e **verifique** se os dois lados ficam iguais.",
        },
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
  module: string;
  role: string;
  guardrail: string;
  traceExample: string;
}

export const MULTI_AGENT_NODES: AgentNodeSpec[] = [
  {
    id: "extrator",
    step: 1,
    name: "Extrator Curricular",
    module: "curriculum_extractor.py",
    role: "Extrai verbo BNCC e termos intocáveis.",
    guardrail: "Injeta travas manuais do docente + fallback léxico.",
    traceExample: 'verbo: "resolver" · intocaveis: ["2x + 6 = 14"]',
  },
  {
    id: "estrategista",
    step: 2,
    name: "Estrategista RAG",
    module: "strategist_agent.py",
    role: "Busca diretivas DUA/MEC para a barreira ativa.",
    guardrail: "Veta intervenções sem citação [Tn] ou fora do escopo.",
    traceExample: "memoria_trabalho · 9 fontes [T1..T9]",
  },
  {
    id: "adaptador",
    step: 3,
    name: "Adaptador Pedagógico",
    module: "adapter_agent.py",
    role: "Reescreve apenas a apresentação no nível 1–3.",
    guardrail: "verificar_escopo() valida LCS + reserva determinística.",
    traceExample: "ordem LCS preservada · checklist N2",
  },
  {
    id: "auditor",
    step: 4,
    name: "Auditor Fail-Closed",
    module: "auditor.py",
    role: "Valida TRCC ≥ 95% e bloqueia entrega de gabarito.",
    guardrail: "Circuit breaker após 2 retries → requer revisão humana.",
    traceExample: "retry 1 → retry 2 aprovado · TRCC 1,00",
  },
];

export interface CostScenario {
  id: "mvp" | "escala" | "local";
  label: string;
  infraCost: string;
  perExamCost: string;
  ragMode: string;
  summary: string;
}

export const COST_SCENARIOS: CostScenario[] = [
  {
    id: "mvp",
    label: "Produção Atual (Free)",
    infraCost: "R$ 0 / mês",
    perExamCost: "~US$ 0,0035 / atividade",
    ragMode: "BM25 (512 MB Render)",
    summary: "Vercel + Render Free + Supabase Free + Claude Haiku (~40 s cold start).",
  },
  {
    id: "escala",
    label: "Escala Nuvem (≥ 4 GB)",
    infraCost: "Cloud Run / Oracle ARM",
    perExamCost: "~US$ 0,0035 / atividade",
    ragMode: "Qwen3 + mminilm",
    summary: "Mesmo Dockerfile ativa busca densa (+2,2× precisão) sem reescrever código.",
  },
  {
    id: "local",
    label: "On-Premise Escolar",
    infraCost: "Docker local",
    perExamCost: "US$ 0 / atividade",
    ragMode: "Qwen3 + OCR + Voz",
    summary: "100% offline com Ollama llama3.1:8b; sem envio a APIs externas.",
  },
];

export const BUILD_VS_BUY_GROUPS: Array<{
  category: "Construir" | "Open-Source Local" | "Comprar / SaaS";
  items: string;
  reason: string;
}> = [
  {
    category: "Construir",
    items: "Orquestrador, Auditor TRCC, PII Scrubber, Catálogo SSOT e Central A11y",
    reason: "Núcleo pedagógico e compliance LGPD Art. 14.",
  },
  {
    category: "Open-Source Local",
    items: "Tesseract OCR, faster-whisper, Qwen3-0.6B e cross-encoder mminilm",
    reason: "Custo zero por chamada sem enviar áudio ou scans a terceiros.",
  },
  {
    category: "Comprar / SaaS",
    items: "Anthropic Claude Haiku (opt-in), Supabase pgvector, Vercel, Render e GH Actions",
    reason: "Evita treinar LLM/infra do zero (~US$ 0,0007 por adaptação).",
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
  ceilingPct?: number;
  ceilingLabel?: string;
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
    context: "Semana 3 · menor é melhor",
    baselineLabel: "LLM Puro (A)",
    baselinePct: 32,
    baselineDisplay: "32%",
    irisLabel: "RAG + LLM (C)",
    irisPct: 0,
    irisDisplay: "0%",
    betterDirection: "lower",
    note: "Zero fatos inventados no conjunto testado",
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
    note: "Gabaritos detectados: 8/13 vs. 0/13",
  },
  {
    id: "precisao-rag",
    label: "Precisão de contexto",
    context: "ADR-05 · teto do gabarito = 82%",
    baselineLabel: "BM25 (512 MB)",
    baselinePct: 14.7,
    baselineDisplay: "0,147",
    irisLabel: "Qwen3 + Rerank50",
    irisPct: 32.6,
    irisDisplay: "0,326",
    betterDirection: "higher",
    ceilingPct: 82.1,
    ceilingLabel: "Teto 0,821",
    note: "+2,2× precisão · Recall@5 0,20 → 0,42",
  },
];

export interface RnfSummaryRow {
  code: string;
  target: string;
  measured: string;
  status: "conforme" | "nao-conforme";
}

export const RNF_VALIDATION_ROWS: RnfSummaryRow[] = [
  { code: "RNF-04 · TRCC", target: "≥ 95%", measured: "100% (90/90)", status: "conforme" },
  { code: "RNF-05 · ΔASL", target: "Redução N2/N3", measured: "−5,50 / −8,36", status: "conforme" },
  { code: "RNF-06 · RAG", target: "F 0,90 · CP 0,85", measured: "F 0,95 · CP 0,33", status: "nao-conforme" },
  { code: "RNF-07 · Latência", target: "≤ 15 s / 40 s", measured: "237–464 s (local)", status: "nao-conforme" },
  { code: "RNF-08 · Tokens", target: "≤ 8.000", measured: "~31.700 tok", status: "nao-conforme" },
];

export interface ErrorAnalysisItem {
  title: string;
  stat: string;
  mitigation: string;
}

export const ERROR_ANALYSIS_ITEMS: ErrorAnalysisItem[] = [
  {
    title: "Escopo no Llama 8B local",
    stat: "55 / 90 retidas",
    mitigation: "Auditor ativa reserva (TRCC 100%) + opt-in Haiku (0,97).",
  },
  {
    title: "Abstenção fora da base",
    stat: "68% (25 perg.)",
    mitigation: "AUC 0,91 no escore + bloqueio clínico (RNF-03) + HITL.",
  },
  {
    title: "Tokens no Estrategista",
    stat: "19,8k / 31,7k",
    mitigation: "Comprimir contexto RAG repetido (−60% tokens).",
  },
];

export const RAG_METRICS_DETAIL = {
  humanAnchor: {
    labeled: "32 / 86 frases",
    kappaRange: "κ = −0,118 a 0,133",
    conclusion:
      "Baixa concordância entre juízes LLM e avaliação humana prova empiricamente que a revisão docente (Etapa 5) é indispensável.",
  },
};

export interface PresentationBlockPlan {
  block: string;
  slides: string;
  durationLabel: string;
  focus: string;
}

export const PRESENTATION_TIME_PLAN: PresentationBlockPlan[] = [
  {
    block: "Bloco 1",
    slides: "01–03",
    durationLabel: "2,5 min",
    focus: "Abertura, Problema × Proposta, Justificativa ML/LLMs e Critérios",
  },
  {
    block: "Bloco 2",
    slides: "04–06",
    durationLabel: "3,0 min",
    focus: "Arquitetura End-to-End, 4 Agentes e Decisões Arquiteturais (ADRs)",
  },
  {
    block: "Bloco 3",
    slides: "07–08",
    durationLabel: "3,0 min",
    focus: "Demonstração em Produção (5 Etapas + A11y) e Andaime ao Vivo (Q13)",
  },
  {
    block: "Bloco 4",
    slides: "09–12",
    durationLabel: "3,5 min",
    focus: "CI/CD, Containers, Custos (Build vs. Buy), Logs Zero-PII, Drift e Retreino",
  },
  {
    block: "Bloco 5",
    slides: "13–16",
    durationLabel: "3,0 min",
    focus: "Baselines, RNF & Erros, Âncora Humana, Limitações e Encerramento",
  },
];

export const TEAM_MEMBERS = [
  "Ian Costa Guimarães",
  "Maria Eduarda",
  "Matheus Rosa",
  "Samantha Yumi",
  "Sarah Gleice",
];

export interface GlossaryItem {
  term: string;
  expansion: string;
  meaning: string;
}

/** Siglas usadas na apresentação, em ordem alfabética (slide "glossario"). */
export const GLOSSARY_ITEMS: GlossaryItem[] = [
  { term: "ADR", expansion: "Architecture Decision Record", meaning: "Registro de uma escolha técnica, da alternativa descartada e do motivo." },
  { term: "API", expansion: "Application Programming Interface", meaning: "Porta pela qual a tela conversa com o servidor da Íris." },
  { term: "BM25", expansion: "Best Matching 25", meaning: "Busca por palavra: acha trechos da base que repetem os termos da pergunta." },
  { term: "BNCC", expansion: "Base Nacional Comum Curricular", meaning: "Habilidades oficiais de cada ano; a Íris preserva o verbo da habilidade." },
  { term: "CI/CD", expansion: "Integração e Entrega Contínuas", meaning: "Testes e publicação automáticos a cada mudança no código." },
  { term: "DUA", expansion: "Desenho Universal para a Aprendizagem", meaning: "Várias formas de acesso ao mesmo conteúdo, sem baixar a exigência." },
  { term: "HITL", expansion: "Human in the Loop", meaning: "O professor revisa e aprova antes de qualquer exportação." },
  { term: "LGPD", expansion: "Lei Geral de Proteção de Dados", meaning: "Protege dados pessoais; o Art. 14 trata de crianças e adolescentes." },
  { term: "LLM", expansion: "Large Language Model", meaning: "Modelo que gera texto, como o Claude Haiku ou o Llama." },
  { term: "ML", expansion: "Machine Learning", meaning: "Modelos que aprendem padrões a partir de dados." },
  { term: "OCR", expansion: "Optical Character Recognition", meaning: "Leitura do texto que está dentro de uma imagem ou de um PDF escaneado." },
  { term: "PII", expansion: "Personally Identifiable Information", meaning: "Dado pessoal: nome, CPF, e-mail, escola." },
  { term: "RAG", expansion: "Retrieval-Augmented Generation", meaning: "Resposta apoiada em trechos buscados numa base científica, com a fonte citada." },
  { term: "RNF", expansion: "Requisito Não Funcional", meaning: "Meta de qualidade do sistema: tempo, privacidade, acessibilidade." },
  { term: "TRCC", expansion: "Taxa de Retenção de Conceitos-Chave", meaning: "Parte dos conceitos obrigatórios mantida no texto adaptado; meta de 95% ou mais." },
  { term: "WCAG", expansion: "Web Content Accessibility Guidelines", meaning: "Diretrizes internacionais de acessibilidade para páginas web." },
];

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  slideRef: string;
}

/** Cinco perguntas sobre a apresentação (slide "quiz"); cada uma remete ao slide de onde sai a resposta. */
export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "pii",
    question: "O que a Íris faz com o nome do aluno, a escola e o CPF antes de enviar o material para a IA?",
    options: [
      "Guarda no banco, para o histórico do professor",
      "Troca por marcadores como [ESTUDANTE], [ESCOLA] e [CPF]",
      "Envia para a IA, para personalizar a adaptação",
      "Pede autorização ao responsável do aluno",
    ],
    correctIndex: 1,
    explanation:
      "Os dados pessoais são trocados antes de qualquer processamento; nenhum dado de aluno é guardado.",
    slideRef: "Slide 7 · Etapa 1",
  },
  {
    id: "nivel-2",
    question: "Na questão 2x + 6 = 14, o que muda no Nível 2 (Moderado)?",
    options: [
      "A resposta x = 4 aparece como dica",
      "A verificação é retirada para simplificar",
      "Os dois comandos viram uma lista de etapas com caixas de conferência",
      "A equação é trocada por uma mais fácil",
    ],
    correctIndex: 2,
    explanation: "Muda a forma; o conteúdo e a habilidade avaliada ficam iguais, e o gabarito nunca é entregue.",
    slideRef: "Slide 8 · Andaime",
  },
  {
    id: "auditor",
    question: "Qual é o papel do Auditor na cadeia de agentes?",
    options: [
      "Buscar as fontes científicas da base",
      "Transcrever a observação do professor por voz",
      "Conferir se ao menos 95% dos conceitos-chave continuam no texto e, se falhar, pedir revisão humana",
      "Escolher o nível de suporte do aluno",
    ],
    correctIndex: 2,
    explanation:
      "O Auditor é o freio da cadeia: depois de duas novas tentativas sem aprovação, o texto vai para revisão do professor.",
    slideRef: "Slide 5 · Agentes",
  },
  {
    id: "bm25",
    question: "Por que a versão em produção usa a busca por palavra (BM25), e não a busca por sentido?",
    options: [
      "A busca por palavra acha mais trechos certos",
      "A LGPD proíbe a busca por sentido",
      "A busca por sentido não cabe nos 512 MB de memória do servidor gratuito",
      "A busca por sentido não funciona em português",
    ],
    correctIndex: 2,
    explanation:
      "A busca por sentido teve 2,2 vezes mais precisão, mas exige mais memória; o mesmo código a liga num servidor maior.",
    slideRef: "Slides 6 e 10 · Decisões e custos",
  },
  {
    id: "ancora",
    question:
      "A concordância entre os juízes de IA e a avaliação humana foi baixa (kappa entre −0,12 e 0,13). O que isso indica?",
    options: [
      "Os juízes de IA podem substituir o professor",
      "A revisão do professor na Etapa 5 continua indispensável",
      "A base científica tem fontes inventadas",
      "A meta de retenção de conceitos não foi cumprida",
    ],
    correctIndex: 1,
    explanation: "Sem concordância com pessoas, nota de juiz de IA não basta como aprovação; quem decide é o docente.",
    slideRef: "Slide 15 · Âncora humana",
  },
];
