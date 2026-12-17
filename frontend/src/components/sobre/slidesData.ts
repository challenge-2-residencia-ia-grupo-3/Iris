export type SlideGroup =
  | "Abertura"
  | "1. Problema e Produto"
  | "2. Arquitetura e Decisões"
  | "3. Produção e Operação"
  | "4. Evidências e Limites"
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
    group: "1. Problema e Produto",
    criterionLabel: "1. Problema e Proposta",
    durationMin: 1.0,
    speakerBlock: "Bloco 1",
  },
  {
    id: "demo-andaime",
    number: 3,
    title: "Andaime cognitivo em 3 níveis (ao vivo)",
    group: "1. Problema e Produto",
    criterionLabel: "1. Andaime Cognitivo",
    durationMin: 1.5,
    speakerBlock: "Bloco 1",
  },
  {
    id: "demo-producao",
    number: 4,
    title: "Jornada docente em produção (5 etapas + A11y)",
    group: "1. Problema e Produto",
    criterionLabel: "1. Produto em Produção",
    durationMin: 1.5,
    speakerBlock: "Bloco 1",
  },
  {
    id: "arquitetura-fluxo",
    number: 5,
    title: "Arquitetura end-to-end e fluxo Zero-Retention",
    group: "2. Arquitetura e Decisões",
    criterionLabel: "2. Arquitetura e Fluxo",
    durationMin: 1.0,
    speakerBlock: "Bloco 2",
  },
  {
    id: "multiagentes",
    number: 6,
    title: "Orquestração sequencial de 4 agentes",
    group: "2. Arquitetura e Decisões",
    criterionLabel: "2. Sistema Multiagentes",
    durationMin: 1.0,
    speakerBlock: "Bloco 2",
  },
  {
    id: "decisoes-adrs",
    number: 7,
    title: "Decisões arquiteturais e trade-offs (ADRs)",
    group: "2. Arquitetura e Decisões",
    criterionLabel: "2. ADRs e Trade-offs",
    durationMin: 1.0,
    speakerBlock: "Bloco 2",
  },
  {
    id: "producao-cicd",
    number: 8,
    title: "CI/CD, containers e deploy contínuo",
    group: "3. Produção e Operação",
    criterionLabel: "3. Produção e Automação",
    durationMin: 1.0,
    speakerBlock: "Bloco 3",
  },
  {
    id: "custos-build-buy",
    number: 9,
    title: "Custos por cenário e construir vs. comprar",
    group: "3. Produção e Operação",
    criterionLabel: "3. Custos e Build vs. Buy",
    durationMin: 1.0,
    speakerBlock: "Bloco 3",
  },
  {
    id: "monitoramento-logs",
    number: 10,
    title: "Observabilidade Zero-PII e resiliência fail-closed",
    group: "3. Produção e Operação",
    criterionLabel: "3. Logs e Resiliência",
    durationMin: 0.75,
    speakerBlock: "Bloco 3",
  },
  {
    id: "drift-retreino",
    number: 11,
    title: "Detecção de drift e evolução sem fine-tuning",
    group: "3. Produção e Operação",
    criterionLabel: "3. Drift e Atualização",
    durationMin: 0.75,
    speakerBlock: "Bloco 3",
  },
  {
    id: "avaliacao-baselines",
    number: 12,
    title: "Avaliação controlada contra baselines",
    group: "4. Evidências e Limites",
    criterionLabel: "4. Baselines",
    durationMin: 1.25,
    speakerBlock: "Bloco 4",
  },
  {
    id: "avaliacao-rnf-erros",
    number: 13,
    title: "Metas de qualidade (RNF) e análise de erros",
    group: "4. Evidências e Limites",
    criterionLabel: "4. Metas RNF e Erros",
    durationMin: 1.25,
    speakerBlock: "Bloco 4",
  },
  {
    id: "limitacoes-ancora",
    number: 14,
    title: "Âncora humana (HITL) e limites declarados",
    group: "4. Evidências e Limites",
    criterionLabel: "4. Âncora Humana e Limites",
    durationMin: 0.75,
    speakerBlock: "Bloco 4",
  },
  {
    id: "encerramento",
    number: 15,
    title: "Autonomia para o estudante, controle para o docente",
    group: "Encerramento",
    criterionLabel: "Encerramento",
    durationMin: 0.75,
    speakerBlock: "Bloco 4",
  },
  // Material de apoio: fora dos 15 minutos da fala (durationMin 0).
  {
    id: "glossario",
    number: 16,
    title: "Glossário de siglas",
    group: "Encerramento",
    criterionLabel: "Apoio · Glossário",
    durationMin: 0,
    speakerBlock: "Apoio",
  },
  {
    id: "quiz",
    number: 17,
    title: "Quiz: 10 perguntas sobre a Íris",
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
    rejected: "Banco centralizado de perfis de alunos",
    why: "Atende à LGPD Art. 14 eliminando exposição de dados de menores.",
  },
  {
    adr: "ADR-12",
    topic: "Orquestração multiagente",
    chosen: "Fluxo sequencial (máx. 2 retentativas)",
    rejected: "LangGraph com checkpointer persistente",
    why: "Equivalência 30/30 nos testes sem criar estado persistido de aluno.",
  },
  {
    adr: "ADR-05 / 13",
    topic: "Busca vetorial e RAG",
    chosen: "pgvector (Qwen3 + mminilm) e BM25 em 512 MB",
    rejected: "ChromaDB como serviço paralelo",
    why: "Banco único com RLS no Supabase e modo leve no plano gratuito.",
  },
  {
    adr: "ADR-11",
    topic: "Governança de LLM externo",
    chosen: "Privacy by Default (off) + opt-in Claude Haiku",
    rejected: "API externa ativa por padrão ou só 8B local",
    why: "Exige consentimento explícito e preserva qualidade sob PII sanitizado.",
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
      "Troca escola, aluno e CPF por [ESCOLA], [ESTUDANTE] e [CPF] antes da IA.",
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
      "Marca só a barreira observada, transcreve áudio local ou importa .json.",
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
      "Fixa o verbo BNCC e os conceitos obrigatórios que a IA não pode remover.",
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
      "Exibe texto adaptado, painel de fontes [T1..T9] e aviso fail-closed.",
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
      "Aprovação questão a questão libera PDF neutro (89,8 KB) e DOCX editável.",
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
      "Alto contraste, daltonismo, fonte para dislexia e redução de movimento.",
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
      antiCrutchNote: "Dois comandos na mesma frase sobrecarregam a memória de trabalho.",
    },
    {
      level: 1,
      label: "Nível 1 — Leve",
      shortDesc: "Ênfase visual",
      rule: "Destaca verbos de comando preservando 100% do fraseado.",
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
      antiCrutchNote: "Segmentação máxima mantendo integralmente a habilidade BNCC.",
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
    role: "Identifica o verbo BNCC e termos intocáveis.",
    guardrail: "Soma travas manuais do docente + fallback léxico.",
    traceExample: 'verbo: "resolver" · trava: "2x + 6 = 14"',
  },
  {
    id: "estrategista",
    step: 2,
    name: "Estrategista RAG",
    module: "strategist_agent.py",
    role: "Busca estratégias DUA/MEC para a barreira ativa.",
    guardrail: "Veta diretivas sem citação [Tn] ou fora de escopo.",
    traceExample: "memoria_trabalho · 9 fontes [T1..T9]",
  },
  {
    id: "adaptador",
    step: 3,
    name: "Adaptador Pedagógico",
    module: "adapter_agent.py",
    role: "Reescreve apenas a apresentação no nível 1–3.",
    guardrail: "Valida ordem LCS + reserva determinística.",
    traceExample: "ordem LCS intacta · checklist N2",
  },
  {
    id: "auditor",
    step: 4,
    name: "Auditor Fail-Closed",
    module: "auditor.py",
    role: "Checa TRCC ≥ 95% e bloqueia entrega de gabarito.",
    guardrail: "Circuit breaker após 2 falhas → revisão docente.",
    traceExample: "retry 1 → retry 2 ok · TRCC 1,00",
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
    perExamCost: "~US$ 0,0035 / ativ.",
    ragMode: "BM25 (512 MB Render)",
    summary: "Vercel + Render Free + Supabase Free + Haiku (~40 s cold start).",
  },
  {
    id: "escala",
    label: "Escala Nuvem (≥ 4 GB)",
    infraCost: "Cloud Run / ARM",
    perExamCost: "~US$ 0,0035 / ativ.",
    ragMode: "Qwen3 + mminilm",
    summary: "Mesmo Dockerfile liga busca densa (+2,2× precisão) sem refatorar.",
  },
  {
    id: "local",
    label: "On-Premise Escolar",
    infraCost: "Docker local",
    perExamCost: "US$ 0 / ativ.",
    ragMode: "Qwen3 + OCR + Voz",
    summary: "100% offline com Ollama llama3.1:8b, sem tráfego a APIs externas.",
  },
];

export const BUILD_VS_BUY_GROUPS: Array<{
  category: "Construir" | "Open-Source Local" | "Comprar / SaaS";
  items: string;
  reason: string;
}> = [
  {
    category: "Construir",
    items: "Orquestrador, Auditor TRCC, PII Scrubber, Catálogo SSOT e A11y",
    reason: "Núcleo pedagógico e compliance LGPD Art. 14.",
  },
  {
    category: "Open-Source Local",
    items: "Tesseract OCR, faster-whisper, Qwen3-0.6B e mminilm",
    reason: "Custo zero por chamada sem enviar áudio ou scans à nuvem.",
  },
  {
    category: "Comprar / SaaS",
    items: "Claude Haiku (opt-in), Supabase pgvector, Vercel e Render",
    reason: "Evita treinar LLM ou manter infra própria (~US$ 0,0007/etapa).",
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
  { code: "RNF-01/02 · LGPD", target: "0 DB aluno · 0 PII", measured: "0 violações (416 PII)", status: "conforme" },
  { code: "RNF-04 · TRCC", target: "≥ 95%", measured: "100% (90/90)", status: "conforme" },
  { code: "RNF-05 · ΔASL", target: "Redução N2/N3", measured: "−5,50 / −8,36", status: "conforme" },
  { code: "RNF-06 · RAG", target: "F 0,90 · CP 0,85", measured: "F 0,95 · CP 0,33", status: "nao-conforme" },
  { code: "RNF-07/08 · Tempo/Tok", target: "≤ 40 s · ≤ 8k tok", measured: "237–464 s · 31,7k", status: "nao-conforme" },
  { code: "RNF-09 · WCAG AA", target: "0 violações", measured: "354 testes axe-core", status: "conforme" },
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
    mitigation: "Reserva determinística (TRCC 100%) + opt-in Haiku (97%).",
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
      "Baixa concordância entre juízes LLM e pessoas prova empiricamente que a revisão docente (Etapa 5) é indispensável.",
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
    slides: "01–04",
    durationLabel: "4,5 min",
    focus: "Abertura, Problema × Proposta, Andaime Q13 ao vivo e 5 Etapas em Produção",
  },
  {
    block: "Bloco 2",
    slides: "05–07",
    durationLabel: "3,0 min",
    focus: "Arquitetura Zero-Retention, 4 Agentes e Decisões Arquiteturais (ADRs)",
  },
  {
    block: "Bloco 3",
    slides: "08–11",
    durationLabel: "3,5 min",
    focus: "CI/CD & Docker, Custos (Build vs. Buy), Logs Zero-PII e Drift/Evolução",
  },
  {
    block: "Bloco 4",
    slides: "12–15",
    durationLabel: "4,0 min",
    focus: "Baselines, Metas RNF & Erros, Âncora Humana, Limitações e Encerramento",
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
  { term: "ADR", expansion: "Architecture Decision Record", meaning: "Registro de uma escolha técnica, alternativa descartada e motivo." },
  { term: "API", expansion: "Application Programming Interface", meaning: "Interface pela qual o frontend conversa com o backend." },
  { term: "BM25", expansion: "Best Matching 25", meaning: "Busca lexical: encontra trechos pelos termos exatos da consulta." },
  { term: "BNCC", expansion: "Base Nacional Comum Curricular", meaning: "Habilidades oficiais de cada ano; o verbo é preservado." },
  { term: "CI/CD", expansion: "Integração e Entrega Contínuas", meaning: "Testes e deploy automáticos a cada mudança no código." },
  { term: "DUA", expansion: "Desenho Universal para a Aprendizagem", meaning: "Múltiplas formas de acesso sem baixar a exigência." },
  { term: "HITL", expansion: "Human in the Loop", meaning: "Revisão e aprovação docente obrigatória antes de exportar." },
  { term: "LGPD", expansion: "Lei Geral de Proteção de Dados", meaning: "Protege dados pessoais; o Art. 14 trata de menores." },
  { term: "LLM", expansion: "Large Language Model", meaning: "Modelo de linguagem gerador, como Claude Haiku ou Llama." },
  { term: "ML", expansion: "Machine Learning", meaning: "Modelos que aprendem padrões diretamente a partir de dados." },
  { term: "OCR", expansion: "Optical Character Recognition", meaning: "Extração de texto de imagens e PDFs escaneados." },
  { term: "PII", expansion: "Personally Identifiable Information", meaning: "Dado pessoal identificável: nome, CPF, e-mail, escola." },
  { term: "RAG", expansion: "Retrieval-Augmented Generation", meaning: "Geração ancorada em trechos científicos com fonte citada." },
  { term: "RNF", expansion: "Requisito Não Funcional", meaning: "Meta objetiva de qualidade: privacidade, tempo, acessibilidade." },
  { term: "TRCC", expansion: "Taxa de Retenção de Conceitos-Chave", meaning: "Fração de conceitos obrigatórios preservada (meta ≥ 95%)." },
  { term: "WCAG", expansion: "Web Content Accessibility Guidelines", meaning: "Diretrizes internacionais de acessibilidade para a web." },
];

export interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  slideRef: string;
}

/**
 * Dez perguntas sobre a apresentação (slide "quiz").
 * As quatro alternativas de cada questão têm extensão equilibrada para evitar viés de tamanho.
 */
export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "efeito-muleta",
    topic: "Problema",
    question: "Qual é o principal risco de adaptar uma atividade escolar usando um chat de IA genérico?",
    options: [
      "Aumentar o tempo de revisão ao exigir ajuste manual de margens",
      "Simplificar demais o texto, dar a resposta e expor dados do aluno",
      "Recusar enunciados de matemática por falta de regras locais",
      "Alterar a fonte do documento e bloquear a exportação final em PDF",
    ],
    correctIndex: 1,
    explanation:
      "Sem travas curriculares nem filtro de PII, chats genéricos entregam o gabarito (efeito muleta) e expõem dados de menores.",
    slideRef: "Slide 2 · Problema e proposta",
  },
  {
    id: "nivel-2",
    topic: "Andaime cognitivo",
    question: "Na questão 2x + 6 = 14, o que muda quando o docente escolhe o Nível 2 (Moderado)?",
    options: [
      "Os dois comandos viram etapas numeradas com caixas de conferência",
      "A etapa de verificação é retirada para encurtar o enunciado",
      "O valor de x aparece como pista para aliviar a memória de trabalho",
      "A equação original é trocada por uma operação mais simples de resolver",
    ],
    correctIndex: 0,
    explanation:
      "Muda apenas a organização visual em etapas; a habilidade BNCC permanece intacta e o gabarito nunca é revelado.",
    slideRef: "Slide 3 · Andaime em 3 níveis",
  },
  {
    id: "pii",
    topic: "Privacidade",
    question: "O que acontece com o nome do aluno, a escola e o CPF enviados na Etapa 1 da Íris?",
    options: [
      "Ficam criptografados no histórico para reuso do professor",
      "Seguem para a IA apenas para personalizar o tom da questão",
      "Viram [ESTUDANTE], [ESCOLA] e [CPF] antes de qualquer IA",
      "Permanecem visíveis até o docente aceitar o termo da LGPD",
    ],
    correctIndex: 2,
    explanation:
      "O filtro local substitui dados pessoais por marcadores genéricos antes de qualquer envio à IA, sem reter dados de alunos.",
    slideRef: "Slide 4 · Jornada em produção",
  },
  {
    id: "zero-db",
    topic: "Arquitetura",
    question: "O que o banco PostgreSQL (Supabase) da Plataforma Íris efetivamente armazena?",
    options: [
      "Laudos clínicos anônimos e PDFs exportados pela escola",
      "Perfis de alunos com código único e logs dos enunciados",
      "Apenas os arquivos JSON portáteis criados pelos docentes",
      "A base científica do RAG e o histórico docente sob RLS",
    ],
    correctIndex: 3,
    explanation:
      "O banco guarda somente o corpus científico (public.iris_trechos) e o histórico sanitizado do docente (docente.*), nunca dados de alunos.",
    slideRef: "Slides 5 e 7 · Arquitetura e ADRs",
  },
  {
    id: "auditor",
    topic: "Multiagentes",
    question: "O que acontece se o Auditor reprovar a minuta adaptada duas vezes seguidas?",
    options: [
      "O sistema troca para um modelo maior sem avisar o docente",
      "Ativa a reserva determinística e trava a exportação para revisão",
      "O texto original é descartado e o RAG refaz toda a consulta",
      "A prova sai como rascunho em PDF com alerta no rodapé",
    ],
    correctIndex: 1,
    explanation:
      "O circuit breaker fail-closed interrompe o ciclo após 2 falhas, aplica a reserva segura e exige homologação docente na Etapa 5.",
    slideRef: "Slide 6 · Cadeia de agentes",
  },
  {
    id: "bm25",
    topic: "Custos e escala",
    question: "Por que a produção gratuita usa busca por palavras (BM25) em vez da busca densa?",
    options: [
      "A busca por palavras superou a semântica em precisão no teste",
      "A LGPD proíbe o uso de vetores semânticos em nuvem pública",
      "Os modelos de embedding excedem os 512 MB do plano gratuito",
      "O Supabase gratuito não habilita a extensão pgvector no banco",
    ],
    correctIndex: 2,
    explanation:
      "A busca densa (Qwen3 + mminilm) tem 2,2× mais precisão, mas exige ≥ 4 GB de RAM; o mesmo código a ativa ao escalar o servidor.",
    slideRef: "Slides 7 e 9 · ADRs e custos",
  },
  {
    id: "fail-closed",
    topic: "Resiliência",
    question: "Quando a API externa devolveu erro HTTP 401 em produção, como a Íris reagiu?",
    options: [
      "Exibiu erro 500 na tela e pediu o reenvio do arquivo",
      "Repetiu a chamada sem pausa até a chave voltar a funcionar",
      "Salvou o texto completo no log para depuração posterior",
      "Acionou a reserva com 9 fontes RAG e travou a exportação",
    ],
    correctIndex: 3,
    explanation:
      "No trace 73c2798f4f29, o orquestrador evitou erro 500, manteve logs Zero-PII e entregou adaptação de reserva sujeita à revisão humana.",
    slideRef: "Slide 10 · Observabilidade",
  },
  {
    id: "sem-finetuning",
    topic: "Evolução",
    question: "Como a Íris evolui para novos perfis (TEA, Dislexia) sem fazer fine-tuning de LLM?",
    options: [
      "Reindexando fontes no RAG e ampliando o catálogo modular JSON",
      "Usando provas de alunos para retreinar o LLM todo bimestre",
      "Criando prompts fixos separados por diagnóstico clínico",
      "Trocando os quatro agentes por um modelo único na nuvem",
    ],
    correctIndex: 0,
    explanation:
      "Atualizar o corpus científico e o catálogo SSOT evita custo de treino, respeita a LGPD e dispensa mudanças no código dos agentes.",
    slideRef: "Slide 11 · Drift e evolução",
  },
  {
    id: "rag-vs-llm",
    topic: "Evidências",
    question: "No experimento controlado da Semana 3, qual foi o efeito de acoplar RAG ao LLM?",
    options: [
      "A latência caiu pela metade, mantendo a taxa de alucinação",
      "Frases sustentadas foram de 44% a 77% e invenções a 0%",
      "O Llama 8B local superou o Claude Haiku nos 270 pedidos",
      "A precisão chegou a 100% e dispensou o uso de reranker",
    ],
    correctIndex: 1,
    explanation:
      "Com o RAG acoplado, a sustentação subiu +33 pontos percentuais (IC 95% exclui zero) e os fatos inventados caíram de 32% para 0%.",
    slideRef: "Slide 12 · Baselines",
  },
  {
    id: "ancora",
    topic: "Âncora humana",
    question: "O que a baixa concordância entre juízes LLM e pessoas (κ de −0,12 a 0,13) comprova?",
    options: [
      "O Auditor falhou em sustentar a meta mínima de 95% no TRCC",
      "A base científica traz conflitos entre MEC e diretrizes DUA",
      "Juiz de IA não substitui a aprovação docente na Etapa 5",
      "Modelos menores eliminam o viés ao julgar frases longas",
    ],
    correctIndex: 2,
    explanation:
      "A divergência empírica entre juízes automáticos e avaliadores humanos reforça que o controle final (HITL) precisa ser do professor.",
    slideRef: "Slide 14 · Âncora humana",
  },
];
