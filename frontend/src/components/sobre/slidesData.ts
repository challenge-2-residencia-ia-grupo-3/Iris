export type SlideGroup = "Abertura" | "Produto" | "Arquitetura de IA" | "Validação de IA" | "Encerramento";

export interface SlideMeta {
  id: string;
  number: number;
  title: string;
  group: SlideGroup;
}

export const SLIDES_META: SlideMeta[] = [
  { id: "capa", number: 1, title: "Plataforma Íris", group: "Abertura" },
  { id: "problema", number: 2, title: "O problema real na sala de aula", group: "Produto" },
  { id: "pilares", number: 3, title: "Três pilares inegociáveis do produto", group: "Produto" },
  { id: "jornada-demo", number: 4, title: "Jornada docente e andaime em 3 níveis", group: "Produto" },
  { id: "rag-cientifico", number: 5, title: "RAG científico e privacidade por padrão", group: "Arquitetura de IA" },
  { id: "multiagentes", number: 6, title: "Sistema multiagentes com auditoria fail-closed", group: "Arquitetura de IA" },
  { id: "validacao-curriculo", number: 7, title: "Validação: preservação curricular e sintaxe", group: "Validação de IA" },
  { id: "validacao-rag-juizes", number: 8, title: "Validação: RAG, juízes de IA e gargalos reais", group: "Validação de IA" },
  { id: "engenharia-producao", number: 9, title: "Engenharia E2E, LGPD e resiliência em nuvem", group: "Validação de IA" },
  { id: "encerramento", number: 10, title: "Íris em produção e demonstração ao vivo", group: "Encerramento" },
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
      antiCrutchNote: "Dois comandos encadeados em uma única frase exigem retenção simultânea na memória de trabalho.",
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
      antiCrutchNote: "Reduz o comprimento médio de frase (ΔASL = −5,50 palavras/frase) sem entregar x = 4.",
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
      antiCrutchNote: "ΔASL = −8,36 palavras/frase e ΔFlesch = +11,48 mantendo integralmente a habilidade avaliada.",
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
    inputs: "Enunciado sanitizado (sem PII), disciplina, ano escolar e travas manuais do docente.",
    outputs: "CurriculumInvariants: verbo BNCC no infinitivo, conceitos obrigatórios, termos intocáveis e alerta anti-muleta.",
    guardrail: "Injeta obrigatoriamente todas as travas manuais do professor e opera com fallback léxico se o LLM ficar indisponível.",
    traceExample: 'verbo_comando_bncc: "resolver" | intocaveis: ["equação", "2x + 6 = 14"]',
  },
  {
    id: "estrategista",
    step: 2,
    name: "Agente Estrategista RAG",
    role: "Recuperação de evidências científicas",
    module: "strategist_agent.py",
    inputs: "Características funcionais marcadas, nível (1–3), invariantes curriculares e enunciado.",
    outputs: "StrategyResult: diretiva psicopedagógica citada [T1..Tn] e lista de fontes DUA/MEC.",
    guardrail: "Filtro pré-prompt por barreira funcional; veta intervenções sem citação [Tn], acima de 40 palavras ou fora das características marcadas.",
    traceExample: "barreira: memoria_trabalho | 9 fontes recuperadas [T1..T9] | 0 citações sem lastro",
  },
  {
    id: "adaptador",
    step: 3,
    name: "Agente Adaptador Pedagógico",
    role: "Reescrita cirúrgica da apresentação",
    module: "adapter_agent.py",
    inputs: "Enunciado, nível calibrado, invariantes, diretiva RAG e eventual feedback do Auditor.",
    outputs: "AdaptationResult: texto adaptado, justificativas DUA e ScopeReport (isolamento de escopo).",
    guardrail: "Toda saída passa por verificar_escopo() (ordem via LCS e retenção da trava). Se reprovar, aciona saída de reserva determinística.",
    traceExample: "verificar_escopo(): aprovado | ordem LCS preservada | nível 2 em checklist numerada",
  },
  {
    id: "auditor",
    step: 4,
    name: "Agente Auditor de Integridade",
    role: "Validação e ciclo de auto-correção",
    module: "auditor.py",
    inputs: "Original, minuta adaptada, invariantes curriculares e características não selecionadas.",
    outputs: "RelatorioCiclo: aprovado, TRCC calculada, feedback corretivo ou requer_revisao_humana.",
    guardrail: "Exige TRCC ≥ 95%, 100% dos termos intocáveis e bloqueia gabarito/cálculo resolvido. Circuit breaker fail-closed após 2 retentativas.",
    traceExample: "Tentativa 1 reprovada (TRCC < 95%) → feedback enviado → Tentativa 2 aprovada (TRCC = 100%)",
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
    honestNote: "Garantido pelo Auditor fail-closed + saída de reserva (com llama3.1:8b, 55/90 saídas foram retidas no escopo).",
  },
  {
    code: "RNF-05",
    requirement: "Redução sintática (ΔASL / Flesch)",
    target: "Redução ASL N2 e N3",
    measured: "N2 −5,50 | N3 −8,36 pal./frase",
    status: "conforme",
    honestNote: "IC 95% bootstrap exclui zero; mede estrutura textual, ainda sem teste em sala com estudantes.",
  },
  {
    code: "RNF-06",
    requirement: "Qualidade do RAG (3 métricas)",
    target: "F ≥ 0,90 · CP ≥ 0,85 · AR ≥ 0,88",
    measured: "F 0,95 (Opus) · CP 0,33 · AR 0,68",
    status: "nao-conforme",
    honestNote: "Faithfulness atinge meta no Opus; Context Precision e Relevancy ficam abaixo (recusas penalizam AR).",
  },
  {
    code: "RNF-07",
    requirement: "Latência de prova (5 questões)",
    target: "≤ 15 s (N1) / ≤ 40 s (N2–N3)",
    measured: "236,9 s a 463,8 s (Ollama local)",
    status: "nao-conforme",
    honestNote: "Medido apenas em llama3.1:8b local; falta benchmark formal na API Claude Haiku 5.5 em produção.",
  },
  {
    code: "RNF-08",
    requirement: "Orçamento de tokens (5 questões)",
    target: "≤ 8.000 tokens / ciclo",
    measured: "31.517 a 31.957 tokens",
    status: "nao-conforme",
    honestNote: "Gargalo mapeado com precisão: ~19,8k tokens concentrados no prompt do Agente Estrategista RAG.",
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

export const TEAM_MEMBERS = [
  "Ian Costa Guimarães",
  "Maria Eduarda",
  "Matheus Rosa",
  "Samantha Yumi",
  "Sarah Gleice",
];
