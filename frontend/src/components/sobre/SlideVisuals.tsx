"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Container,
  Cpu,
  ExternalLink,
  GitBranch,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  ARCHITECTURAL_DECISIONS,
  BASELINE_BAR_METRICS,
  BUILD_VS_BUY_GROUPS,
  COST_SCENARIOS,
  ERROR_ANALYSIS_ITEMS,
  MULTI_AGENT_NODES,
  PRESENTATION_TIME_PLAN,
  PRODUCTION_DEMO_SHOTS,
  RAG_METRICS_DETAIL,
  RNF_VALIDATION_ROWS,
  SCAFFOLDING_DEMO_Q13,
  SUCCESS_CRITERIA_ITEMS,
  type AgentNodeSpec,
} from "./slidesData";

interface WidgetThemeProps {
  isDark: boolean;
  printMode?: boolean;
}

/**
 * Renderiza trechos com **negrito** simples sem dangerouslySetInnerHTML.
 */
function renderInlineBold(text: string, isDark: boolean): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong
          key={idx}
          className={`font-extrabold ${isDark ? "text-white" : "text-[#0D0221]"}`}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Slide 2 — Comparativo visual interativo: Chat Genérico vs. Plataforma Íris + print real de PII.
 */
export function ProblemComparisonStage({ isDark, printMode = false }: WidgetThemeProps) {
  const [mode, setMode] = useState<"iris" | "generico">("iris");

  const surface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/14";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/86" : "text-[#0D0221]/84";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  if (printMode) {
    return (
      <div className="grid grid-cols-12 gap-5 items-center">
        <div className="col-span-6 space-y-3">
          <div className={`rounded-2xl border p-4 space-y-1.5 ${surface}`}>
            <h2 className={`text-sm font-extrabold ${warmCls}`}>Chat genérico (Risco)</h2>
            <p className={`text-xs leading-relaxed ${bodyCls}`}>
              Resume o conteúdo, derruba a habilidade BNCC (efeito muleta) e expõe nome/laudo de menores (LGPD Art. 14).
            </p>
          </div>
          <div className={`rounded-2xl border p-4 space-y-1.5 ${surface}`}>
            <h2 className={`text-sm font-extrabold ${tealCls}`}>Plataforma Íris (Cirúrgica)</h2>
            <p className={`text-xs leading-relaxed ${bodyCls}`}>
              Adapta só a barreira funcional observada pelo docente/AEE, mantém TRCC ≥ 95% e opera em Zero-Database de alunos.
            </p>
          </div>
        </div>
        <div className="col-span-6">
          <div className="rounded-2xl overflow-hidden border border-black/20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/sobre/e2e_02_etapa1_pii.png"
              alt="Captura real da Etapa 1 da Plataforma Íris mascarando nome, escola e CPF"
              className="w-full h-56 object-cover object-top"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
      <div className="lg:col-span-6 space-y-5">
        <div
          role="tablist"
          aria-label="Comparar abordagem genérica com a Plataforma Íris"
          className="inline-flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "generico"}
            onClick={() => setMode("generico")}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              mode === "generico"
                ? "bg-[#C9411F] text-white"
                : isDark
                  ? "bg-white/8 text-[#F5EDF0] hover:bg-white/15"
                  : "bg-[#0D0221]/8 text-[#0D0221] hover:bg-[#0D0221]/14"
            }`}
          >
            LLM genérico (o risco)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "iris"}
            onClick={() => setMode("iris")}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              mode === "iris"
                ? isDark
                  ? "bg-[#9FD0DE] text-[#0D0221]"
                  : "bg-[#1D4E59] text-white"
                : isDark
                  ? "bg-white/8 text-[#F5EDF0] hover:bg-white/15"
                  : "bg-[#0D0221]/8 text-[#0D0221] hover:bg-[#0D0221]/14"
            }`}
          >
            Plataforma Íris (a proposta)
          </button>
        </div>

        {mode === "generico" ? (
          <div className={`rounded-2xl border p-6 space-y-4 ${surface}`}>
            <h2 className={`text-xl font-extrabold ${warmCls}`}>
              Pacote clínico + efeito muleta + risco LGPD
            </h2>
            <ul className={`space-y-3 text-base leading-relaxed list-disc pl-5 ${bodyCls}`}>
              <li>Infantiliza o vocabulário e entrega pistas que resolvem pelo aluno.</li>
              <li>Trata &ldquo;TDAH&rdquo; como molde único, ignorando autonomia real.</li>
              <li>Expõe nome, escola e laudo de menores em nuvem de terceiros.</li>
            </ul>
          </div>
        ) : (
          <div className={`rounded-2xl border p-6 space-y-4 ${surface}`}>
            <h2 className={`text-xl font-extrabold ${tealCls}`}>
              Intervenção cirúrgica para docentes e AEE
            </h2>
            <ul className={`space-y-3 text-base leading-relaxed list-disc pl-5 ${bodyCls}`}>
              <li>Adapta apenas a barreira funcional observada — sem exigir laudo.</li>
              <li>Calibra 3 níveis de andaime preservando <strong className="font-mono">TRCC ≥ 95%</strong>.</li>
              <li>Zero-Database de alunos + Perfil Portátil (<span className="font-mono">.json</span>) sob controle docente.</li>
            </ul>
          </div>
        )}

        <p className={`text-sm leading-relaxed ${bodyCls}`}>
          <strong className={titleCls}>Impacto esperado:</strong> menos sobrecarga docente, rigor curricular preservado e autonomia para estudantes com TDAH.
        </p>
      </div>

      <figure className="lg:col-span-6 space-y-2.5">
        <div className="rounded-2xl overflow-hidden border border-black/20 bg-[#0D0221] shadow-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={mode === "generico" ? "/sobre/e2e_02_etapa1_pii.png" : "/sobre/e2e_06_etapa5_revisao.png"}
            alt={
              mode === "generico"
                ? "Captura real da Etapa 1 mostrando o bloqueio e mascaramento de dados pessoais antes da IA"
                : "Captura real da Etapa 5 com revisão lado a lado entre prova original e adaptada"
            }
            className="w-full max-h-[340px] object-cover object-top"
          />
        </div>
        <figcaption className={`text-xs sm:text-sm font-medium ${tealCls}`}>
          {mode === "generico"
            ? "Na prática: a Etapa 1 intercepta escola, aluno e CPF antes de qualquer chamada ao LLM."
            : "Na prática: revisão lado a lado (Etapa 5) garante supervisão docente antes de exportar."}
        </figcaption>
      </figure>
    </div>
  );
}

/**
 * Slide 3 — Justificativa visual para ML/LLMs + seletor interativo dos critérios de sucesso.
 */
export function CriteriaInteractivePanel({ isDark, printMode = false }: WidgetThemeProps) {
  const [selectedId, setSelectedId] = useState<string>("trcc");
  const active =
    SUCCESS_CRITERIA_ITEMS.find((item) => item.id === selectedId) ??
    SUCCESS_CRITERIA_ITEMS[0];

  const surface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/14";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/84";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  if (printMode) {
    return (
      <div className="grid grid-cols-12 gap-5 items-start">
        <div className="col-span-5 space-y-3">
          <div className={`rounded-2xl border p-4 space-y-2 ${surface}`}>
            <h2 className={`text-base font-extrabold ${titleCls}`}>Por que ML + RAG + LLMs?</h2>
            <p className={`text-xs leading-relaxed ${bodyCls}`}>
              Regras fixas não capturam verbos BNCC nem reescrevem enunciados diversos. LLM puro inventou fatos em <strong>32%</strong> das respostas (vs. <strong>0%</strong> com RAG). ML local (OCR, Whisper, Qwen3, mminilm) processa mídia e evidências sem vazar dados.
            </p>
          </div>
        </div>
        <div className="col-span-7 grid grid-cols-2 gap-3">
          {SUCCESS_CRITERIA_ITEMS.map((c) => (
            <div key={c.id} className={`rounded-xl border p-3 ${surface}`}>
              <p className={`font-mono text-xs font-bold ${tealCls}`}>
                {c.code} · {c.metric}
              </p>
              <p className={`text-xs font-extrabold mt-0.5 ${titleCls}`}>{c.shortTitle}</p>
              <p className={`text-[11px] mt-0.5 ${bodyCls}`}>{c.target}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Por que ML + RAG + LLM em 3 contrastes visuais limpos (sem cards repetitivos) */}
      <div
        className={`grid grid-cols-1 md:grid-cols-3 gap-6 pb-6 border-b ${
          isDark ? "border-white/12" : "border-[#0D0221]/12"
        }`}
      >
        <div className="space-y-1.5">
          <p className={`font-mono text-2xl sm:text-3xl font-extrabold ${warmCls}`}>32% → 0%</p>
          <h2 className={`text-base font-extrabold ${titleCls}`}>Fatos inventados com RAG</h2>
          <p className={`text-sm leading-snug ${bodyCls}`}>
            LLMs compreendem sintaxe escolar, mas só o RAG ancora cada adaptação no DUA/MEC.
          </p>
        </div>

        <div className="space-y-1.5">
          <p className={`font-mono text-2xl sm:text-3xl font-extrabold ${tealCls}`}>OCR + Voz</p>
          <h2 className={`text-base font-extrabold ${titleCls}`}>ML local sem nuvem externa</h2>
          <p className={`text-sm leading-snug ${bodyCls}`}>
            Tesseract, faster-whisper, Qwen3 e mminilm processam provas e áudio em memória.
          </p>
        </div>

        <div className="space-y-1.5">
          <p className={`font-mono text-2xl sm:text-3xl font-extrabold ${titleCls}`}>TRCC ≥ 95%</p>
          <h2 className={`text-base font-extrabold ${titleCls}`}>Auditoria determinística</h2>
          <p className={`text-sm leading-snug ${bodyCls}`}>
            Regras LCS + Auditor fail-closed impedem que o LLM entregue a resposta ao aluno.
          </p>
        </div>
      </div>

      {/* Seletor interativo de critérios de sucesso */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div
          role="tablist"
          aria-label="Critérios objetivos de sucesso adotados"
          className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2.5"
        >
          {SUCCESS_CRITERIA_ITEMS.map((item) => {
            const selected = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setSelectedId(item.id)}
                className={`min-h-[68px] text-left rounded-xl px-4 py-3 border transition-colors ${
                  selected
                    ? "bg-[#C9411F] text-white border-[#C9411F]"
                    : isDark
                      ? "bg-[#160A30] text-[#F5EDF0] border-white/14 hover:border-[#9FD0DE]"
                      : "bg-white text-[#0D0221] border-[#0D0221]/14 hover:border-[#1D4E59]"
                }`}
              >
                <p
                  className={`font-mono text-xs font-bold ${
                    selected ? "text-white/90" : tealCls
                  }`}
                >
                  {item.code}
                </p>
                <p className="text-sm font-extrabold mt-0.5 leading-snug">{item.shortTitle}</p>
              </button>
            );
          })}
        </div>

        <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-2.5 ${surface}`}>
          <div className="flex items-baseline justify-between gap-2">
            <span className={`font-mono text-xs font-bold ${tealCls}`}>{active.code}</span>
            <span className={`font-mono text-lg font-extrabold ${warmCls}`}>{active.metric}</span>
          </div>
          <h2 className={`text-lg font-extrabold ${titleCls}`}>{active.shortTitle}</h2>
          <p className={`text-sm sm:text-base leading-relaxed ${bodyCls}`}>{active.target}</p>
          <p className={`text-xs sm:text-sm font-medium pt-2 border-t ${isDark ? "border-white/12" : "border-[#0D0221]/12"} ${tealCls}`}>
            Verificado por: {active.verification}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 4 — Diagrama vetorial real da arquitetura (SVG) + toggle interativo para ML × LLM.
 */
export function ArchitectureVisualStage({ isDark, printMode = false }: WidgetThemeProps) {
  const [view, setView] = useState<"diagrama" | "ml-llm">("diagrama");

  const surface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/14";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/86" : "text-[#0D0221]/84";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  if (printMode) {
    return (
      <div className="space-y-3">
        <div className="rounded-2xl overflow-hidden border border-black/15 bg-white p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/sobre/e2e_arquitetura_producao.svg"
            alt="Diagrama da arquitetura end-to-end da Plataforma Íris em produção e Docker local"
            className="w-full max-h-[380px] object-contain mx-auto"
          />
        </div>
        <div className="grid grid-cols-2 gap-4 text-xs">
          <p className={bodyCls}>
            <strong className={tealCls}>ML Local:</strong> Tesseract OCR, faster-whisper (voz), Qwen3-Embedding-0.6B + mminilm reranker (Docker) e BM25 em 512 MB.
          </p>
          <p className={bodyCls}>
            <strong className={warmCls}>LLMs + Guardrails:</strong> Claude Haiku 5.5 (opt-in ADR-11) ou Ollama 8B nos 4 agentes com sanitizador PII e Auditor fail-closed.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Alternar entre diagrama completo e papéis de ML e LLM"
          className="inline-flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === "diagrama"}
            onClick={() => setView("diagrama")}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              view === "diagrama"
                ? "bg-[#C9411F] text-white"
                : isDark
                  ? "bg-white/8 text-[#F5EDF0] hover:bg-white/15"
                  : "bg-[#0D0221]/8 text-[#0D0221] hover:bg-[#0D0221]/14"
            }`}
          >
            Diagrama End-to-End &amp; Fluxo
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "ml-llm"}
            onClick={() => setView("ml-llm")}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              view === "ml-llm"
                ? isDark
                  ? "bg-[#9FD0DE] text-[#0D0221]"
                  : "bg-[#1D4E59] text-white"
                : isDark
                  ? "bg-white/8 text-[#F5EDF0] hover:bg-white/15"
                  : "bg-[#0D0221]/8 text-[#0D0221] hover:bg-[#0D0221]/14"
            }`}
          >
            Papel de ML × LLM
          </button>
        </div>

        <p className={`font-mono text-xs sm:text-sm font-semibold ${tealCls}`}>
          Stateless para alunos · Zero-Retention PII
        </p>
      </div>

      {view === "diagrama" ? (
        <figure className="space-y-2">
          <div className="rounded-2xl overflow-hidden border border-black/15 bg-white p-2 sm:p-3 shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/sobre/e2e_arquitetura_producao.svg"
              alt="Diagrama vetorial da arquitetura end-to-end da Plataforma Íris conectando Vercel, FastAPI no Render, multiagentes, Supabase pgvector e Anthropic Claude"
              className="w-full max-h-[400px] object-contain mx-auto"
            />
          </div>
        </figure>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-2">
          <div className={`rounded-2xl border p-6 space-y-4 ${surface}`}>
            <h2 className={`text-xl font-extrabold flex items-center gap-2.5 ${titleCls}`}>
              <Cpu className={`w-6 h-6 ${tealCls}`} aria-hidden="true" />
              Modelos de ML locais (sem nuvem externa)
            </h2>
            <ul className={`space-y-3 text-base leading-relaxed list-disc pl-5 ${bodyCls}`}>
              <li>
                <strong className={titleCls}>Visão &amp; OCR:</strong> Tesseract (<span className="font-mono">por</span>) + densidade visual em provas digitalizadas.
              </li>
              <li>
                <strong className={titleCls}>Voz em memória:</strong> <span className="font-mono">faster-whisper</span> para observações docentes (HITL).
              </li>
              <li>
                <strong className={titleCls}>Busca científica:</strong> <span className="font-mono">Qwen3-Embedding-0.6B</span> + reranker <span className="font-mono">mminilm</span> (Docker) ou <span className="font-mono">BM25</span> (512 MB).
              </li>
            </ul>
          </div>

          <div className={`rounded-2xl border p-6 space-y-4 ${surface}`}>
            <h2 className={`text-xl font-extrabold flex items-center gap-2.5 ${titleCls}`}>
              <Sparkles className={`w-6 h-6 ${warmCls}`} aria-hidden="true" />
              LLMs + travas determinísticas
            </h2>
            <ul className={`space-y-3 text-base leading-relaxed list-disc pl-5 ${bodyCls}`}>
              <li>
                <strong className={titleCls}>Provedor híbrido (ADR-11):</strong> <span className="font-mono">claude-haiku-5-5</span> (opt-in) ou <span className="font-mono">llama3.1:8b</span> local.
              </li>
              <li>
                <strong className={titleCls}>Contratos Pydantic:</strong> entradas e saídas tipadas em cada um dos 4 agentes.
              </li>
              <li>
                <strong className={titleCls}>Fail-closed real:</strong> <span className="font-mono">verificar_escopo()</span> + reserva determinística garantem <span className="font-mono">TRCC ≥ 95%</span>.
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Slide 5 — Explorador visual dos 4 agentes + decisões arquiteturais (ADRs).
 */
export function MultiAgentExplorer({ isDark, printMode = false }: WidgetThemeProps) {
  const [view, setView] = useState<"agentes" | "adrs">("agentes");
  const [selectedId, setSelectedId] = useState<AgentNodeSpec["id"]>("auditor");
  const active =
    MULTI_AGENT_NODES.find((node) => node.id === selectedId) ?? MULTI_AGENT_NODES[0];

  const surface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/14";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/88" : "text-[#0D0221]/85";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  if (printMode) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-4 gap-3">
          {MULTI_AGENT_NODES.map((node) => (
            <div key={node.id} className={`rounded-xl border p-3.5 space-y-1 ${surface}`}>
              <p className={`font-mono text-xs font-bold ${tealCls}`}>
                0{node.step} · {node.module}
              </p>
              <h2 className={`text-sm font-extrabold ${titleCls}`}>{node.name}</h2>
              <p className={`text-xs leading-snug ${bodyCls}`}>{node.guardrail}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          {ARCHITECTURAL_DECISIONS.map((item) => (
            <div key={item.adr} className={`rounded-xl border p-3 space-y-1 ${surface}`}>
              <p className={`font-bold ${titleCls}`}>
                <span className={`font-mono mr-1.5 ${warmCls}`}>{item.adr}</span>
                {item.topic}: {item.chosen}
              </p>
              <p className={bodyCls}>
                Descartada: {item.rejected} — {item.why}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Alternar entre pipeline de agentes e decisões arquiteturais"
        className="inline-flex flex-wrap gap-2"
      >
        {[
          { id: "agentes" as const, label: "Pipeline dos 4 agentes (ADR-12)" },
          { id: "adrs" as const, label: "Decisões arquiteturais e alternativas (ADRs)" },
        ].map((tabItem) => {
          const activeTab = view === tabItem.id;
          return (
            <button
              key={tabItem.id}
              type="button"
              role="tab"
              aria-selected={activeTab}
              onClick={() => setView(tabItem.id)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
                activeTab
                  ? "bg-[#C9411F] text-white"
                  : isDark
                    ? "bg-white/8 text-[#F5EDF0] hover:bg-white/15"
                    : "bg-[#0D0221]/8 text-[#0D0221] hover:bg-[#0D0221]/14"
              }`}
            >
              {tabItem.label}
            </button>
          );
        })}
      </div>

      {view === "agentes" ? (
        <div className="space-y-4">
          <div
            role="tablist"
            aria-label="Agentes do pipeline multiagente Íris"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            {MULTI_AGENT_NODES.map((node, index) => {
              const isSelected = node.id === selectedId;
              return (
                <button
                  key={node.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedId(node.id)}
                  className={`min-h-[84px] text-left rounded-xl p-4 border transition-colors ${
                    isSelected
                      ? isDark
                        ? "bg-[#C9411F] text-white border-[#C9411F]"
                        : "bg-[#0D0221] text-[#F5EDF0] border-[#0D0221]"
                      : isDark
                        ? "bg-[#160A30] text-[#F5EDF0] border-white/14 hover:border-[#9FD0DE]"
                        : "bg-white text-[#0D0221] border-[#0D0221]/14 hover:border-[#1D4E59]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`font-mono text-xs font-bold ${
                        isSelected ? (isDark ? "text-white" : "text-[#F28C6B]") : tealCls
                      }`}
                    >
                      0{node.step}
                    </span>
                    {index < MULTI_AGENT_NODES.length - 1 ? (
                      <ArrowRight
                        className={`w-4 h-4 ${
                          isSelected ? "text-white/85" : isDark ? "text-white/35" : "text-[#0D0221]/35"
                        }`}
                        aria-hidden="true"
                      />
                    ) : (
                      <RotateCcw
                        className={`w-4 h-4 ${isSelected ? "text-white" : warmCls}`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="text-base font-extrabold leading-snug">{node.name}</p>
                  <p
                    className={`text-xs sm:text-sm mt-0.5 ${
                      isSelected ? "text-white/88" : isDark ? "text-[#F5EDF0]/72" : "text-[#0D0221]/72"
                    }`}
                  >
                    {node.role}
                  </p>
                </button>
              );
            })}
          </div>

          <div className={`rounded-2xl border p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center ${surface}`}>
            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className={`text-xl font-extrabold ${titleCls}`}>{active.name}</h2>
                <span className={`font-mono text-sm font-semibold ${tealCls}`}>{active.module}</span>
              </div>
              <p className={`text-base leading-relaxed ${bodyCls}`}>
                <strong className={titleCls}>Contrato:</strong> {active.contract}
              </p>
              <p className={`text-base leading-relaxed ${bodyCls}`}>
                <strong className={warmCls}>Guardrail:</strong> {active.guardrail}
              </p>
            </div>

            <div className="lg:col-span-5">
              <div
                className={`rounded-xl px-4 py-3.5 font-mono text-xs sm:text-sm leading-relaxed ${
                  isDark ? "bg-black/45 text-[#9FD0DE]" : "bg-[#0D0221] text-[#F5EDF0]"
                }`}
              >
                {active.traceExample}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ARCHITECTURAL_DECISIONS.map((item) => (
            <div key={item.adr} className={`rounded-2xl border p-5 space-y-2 ${surface}`}>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className={`text-lg font-extrabold ${titleCls}`}>{item.topic}</h2>
                <span className={`font-mono text-xs font-bold ${warmCls}`}>{item.adr}</span>
              </div>
              <p className={`text-sm font-bold ${tealCls}`}>✓ {item.chosen}</p>
              <p className={`text-xs sm:text-sm ${bodyCls}`}>
                ✕ Alternativa: {item.rejected} — {item.why}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Slide 6 — Galeria visual em tela larga com prints reais de produção.
 */
export function ProductionDemoGallery({ isDark, printMode = false }: WidgetThemeProps) {
  const [selectedId, setSelectedId] = useState<string>("etapa4-agentes");
  const current =
    PRODUCTION_DEMO_SHOTS.find((shot) => shot.id === selectedId) ??
    PRODUCTION_DEMO_SHOTS[0];

  const surface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/14";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/84";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";

  if (printMode) {
    const featured = PRODUCTION_DEMO_SHOTS.filter((s) => s.featuredInPrint);
    return (
      <div className="grid grid-cols-2 gap-4">
        {featured.map((shot) => (
          <figure key={shot.id} className={`rounded-xl border p-2.5 space-y-1.5 ${surface}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shot.imagePath}
              alt={shot.imageAlt}
              className="w-full h-40 object-cover object-top rounded-lg border border-black/15"
            />
            <figcaption className="flex items-baseline justify-between gap-2">
              <span className={`text-xs font-extrabold ${titleCls}`}>{shot.stepLabel}</span>
              <span className={`text-[11px] font-mono ${tealCls}`}>{shot.badge}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Selecionar captura real de tela da jornada em produção"
        className="flex flex-wrap gap-2"
      >
        {PRODUCTION_DEMO_SHOTS.map((shot) => {
          const active = shot.id === selectedId;
          return (
            <button
              key={shot.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedId(shot.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                active
                  ? "bg-[#C9411F] text-white"
                  : isDark
                    ? "bg-[#160A30] text-[#F5EDF0] border border-white/14 hover:border-[#9FD0DE]"
                    : "bg-white text-[#0D0221] border border-[#0D0221]/14 hover:border-[#1D4E59]"
              }`}
            >
              {shot.stepLabel}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8">
          <div className="rounded-2xl overflow-hidden border border-black/20 bg-[#0D0221] shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.imagePath}
              alt={current.imageAlt}
              className="w-full max-h-[370px] object-contain mx-auto"
            />
          </div>
        </div>

        <div className="lg:col-span-4 space-y-3">
          <span className={`inline-block font-mono text-xs font-bold px-3 py-1 rounded-md ${isDark ? "bg-white/10 text-[#9FD0DE]" : "bg-[#335C67]/12 text-[#1D4E59]"}`}>
            {current.badge}
          </span>
          <h2 className={`text-xl sm:text-2xl font-extrabold leading-snug ${titleCls}`}>
            {current.title}
          </h2>
          <p className={`text-base leading-relaxed ${bodyCls}`}>{current.oneLiner}</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 7 — Simulador ao vivo dos 3 níveis de andaime cognitivo sobre Q13.
 */
export function ScaffoldingDemoWidget({ isDark, printMode = false }: WidgetThemeProps) {
  const [activeLevel, setActiveLevel] = useState<0 | 1 | 2 | 3>(2);
  const current =
    SCAFFOLDING_DEMO_Q13.variants.find((v) => v.level === activeLevel) ??
    SCAFFOLDING_DEMO_Q13.variants[0];

  if (printMode) {
    return (
      <div className="grid grid-cols-2 gap-4">
        {SCAFFOLDING_DEMO_Q13.variants.map((variant) => (
          <div
            key={variant.level}
            className={`rounded-xl border p-4 space-y-2 ${
              isDark ? "bg-[#160A30] border-white/14" : "bg-white border-[#0D0221]/14"
            }`}
          >
            <div className="flex items-baseline justify-between gap-2">
              <p className={`text-sm font-extrabold ${isDark ? "text-white" : "text-[#0D0221]"}`}>
                {variant.label}
              </p>
              <span className={`font-mono text-xs font-bold ${isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]"}`}>
                {variant.deltaAsl}
              </span>
            </div>
            <div className="space-y-1 text-xs leading-relaxed">
              {variant.lines.map((line, i) => (
                <p key={i}>{renderInlineBold(line, isDark)}</p>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border overflow-hidden ${
        isDark ? "bg-[#160A30] border-white/14" : "bg-white border-[#0D0221]/14"
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b ${
          isDark ? "border-white/12 bg-white/[0.03]" : "border-[#0D0221]/10 bg-[#0D0221]/[0.025]"
        }`}
      >
        <div>
          <p className={`text-sm sm:text-base font-bold ${isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]"}`}>
            {SCAFFOLDING_DEMO_Q13.discipline}
          </p>
          <p className={`text-xs sm:text-sm ${isDark ? "text-[#F5EDF0]/75" : "text-[#0D0221]/75"}`}>
            Barreira ativa: {SCAFFOLDING_DEMO_Q13.selectedBarrier}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Selecionar nível de andaime cognitivo"
          className="inline-flex flex-wrap gap-2"
        >
          {SCAFFOLDING_DEMO_Q13.variants.map((variant) => {
            const selected = variant.level === activeLevel;
            return (
              <button
                key={variant.level}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveLevel(variant.level)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
                  selected
                    ? "bg-[#C9411F] text-white"
                    : isDark
                      ? "bg-white/10 text-[#F5EDF0] hover:bg-white/18"
                      : "bg-[#0D0221]/6 text-[#0D0221] hover:bg-[#0D0221]/12"
                }`}
              >
                {variant.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className={`text-sm sm:text-base font-semibold ${isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]"}`}>
              {current.rule}
            </p>
            <span className={`font-mono text-xs sm:text-sm font-bold ${isDark ? "text-[#F28C6B]" : "text-[#B33717]"}`}>
              {current.deltaAsl}
            </span>
          </div>
          <div
            className={`rounded-xl border p-5 space-y-2.5 text-base sm:text-lg leading-relaxed ${
              isDark
                ? "bg-[#0D0221]/70 border-white/12 text-[#F5EDF0]"
                : "bg-[#F5EDF0]/70 border-[#0D0221]/10 text-[#0D0221]"
            }`}
          >
            {current.lines.map((line, i) => (
              <p key={i}>{renderInlineBold(line, isDark)}</p>
            ))}
          </div>
        </div>

        <div
          className={`lg:col-span-5 space-y-4 lg:border-l lg:pl-6 ${
            isDark ? "lg:border-white/12" : "lg:border-[#0D0221]/10"
          }`}
        >
          <div>
            <p className={`text-sm sm:text-base font-bold flex items-center gap-2 mb-2.5 ${isDark ? "text-white" : "text-[#0D0221]"}`}>
              <ShieldCheck className={`w-5 h-5 ${isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]"}`} aria-hidden="true" />
              Trava curricular preservada
            </p>
            <div className="flex flex-wrap gap-2">
              <span className={`font-mono text-xs sm:text-sm px-3 py-1.5 rounded-md font-semibold ${isDark ? "bg-[#335C67]/35 text-[#CDE9F0]" : "bg-[#335C67]/12 text-[#1D3B44]"}`}>
                BNCC: {SCAFFOLDING_DEMO_Q13.bnccVerb}
              </span>
              {current.preservedLock.map((term) => (
                <span key={term} className={`font-mono text-xs sm:text-sm px-3 py-1.5 rounded-md font-medium ${isDark ? "bg-white/10 text-[#F5EDF0]" : "bg-[#0D0221]/8 text-[#0D0221]"}`}>
                  {term}
                </span>
              ))}
            </div>
          </div>

          <p className={`text-sm sm:text-base leading-relaxed ${isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/85"}`}>
            {current.antiCrutchNote}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 8 — Pipeline interativo de CI/CD, Containers e Deploy em Nuvem.
 */
export function ProductionPipelineVisual({ isDark, printMode = false }: WidgetThemeProps) {
  const [stage, setStage] = useState<"cicd" | "containers" | "deploy">("cicd");

  const surface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/14";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/86" : "text-[#0D0221]/84";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  const stages = [
    {
      id: "cicd" as const,
      title: "1. CI/CD (GitHub Actions)",
      short: "4 jobs em todo PR + rotina noturna",
      icon: GitBranch,
      highlights: [
        "Backend: uv lock --check + auditoria AST Zero-DB (0 violações) + 1.678 pytest",
        "Integração real: pgvector:pg16 validando auth, histórico e busca vetorial",
        "Frontend & E2E: tsc, 353 testes Vitest/axe-core, Playwright Chromium + OCR/Voz",
      ],
      metric: "2.031+ testes automáticos",
    },
    {
      id: "containers" as const,
      title: "2. Containers (Docker)",
      short: "Compose full-stack + imagens enxutas",
      icon: Container,
      highlights: [
        "docker-compose.yml: pgvector:pg16, backend FastAPI, frontend Next.js e perfil ollama",
        "backend/Dockerfile: python:3.12-slim + uv, non-root UID 1000, INSTALL_TORCH_CPU (evita 3,5 GB CUDA)",
        "frontend/Dockerfile: multi-stage node:24-alpine em modo standalone com healthcheck",
      ],
      metric: "make up em 1 comando",
    },
    {
      id: "deploy" as const,
      title: "3. Deploy Contínuo (ADR-13)",
      short: "Promoção protegida dev → main",
      icon: ExternalLink,
      highlights: [
        "enforce-pr-source.yml bloqueia push direto na main; PRs na dev geram Preview Vercel",
        "Vercel Hobby (Next.js) + Render Free (FastAPI + uv + BM25, /api/v1/health)",
        "Supabase Postgres 17 + pgvector (sa-east-1, Session Pooler :5432, RLS em 5 tabelas)",
      ],
      metric: "Vercel · Render · Supabase",
    },
  ];

  const active = stages.find((s) => s.id === stage) ?? stages[0];

  if (printMode) {
    return (
      <div className="grid grid-cols-3 gap-4 text-xs">
        {stages.map((s) => (
          <div key={s.id} className={`rounded-xl border p-4 space-y-2 ${surface}`}>
            <h2 className={`text-sm font-extrabold ${titleCls}`}>{s.title}</h2>
            <p className={`font-mono font-bold ${tealCls}`}>{s.metric}</p>
            <ul className={`space-y-1.5 list-disc pl-4 ${bodyCls}`}>
              {s.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Estágios do pipeline de produção e automação"
        className="grid grid-cols-1 md:grid-cols-3 gap-3"
      >
        {stages.map((s, idx) => {
          const Icon = s.icon;
          const selected = s.id === stage;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setStage(s.id)}
              className={`min-h-[84px] text-left rounded-xl p-4 border transition-colors flex flex-col justify-between gap-2 ${
                selected
                  ? "bg-[#C9411F] text-white border-[#C9411F]"
                  : isDark
                    ? "bg-[#160A30] text-[#F5EDF0] border-white/14 hover:border-[#9FD0DE]"
                    : "bg-white text-[#0D0221] border-[#0D0221]/14 hover:border-[#1D4E59]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Icon className="w-5 h-5" aria-hidden="true" />
                {idx < stages.length - 1 && (
                  <ArrowRight className="w-4 h-4 opacity-60" aria-hidden="true" />
                )}
              </div>
              <div>
                <p className="text-base font-extrabold">{s.title}</p>
                <p className={`text-xs sm:text-sm ${selected ? "text-white/90" : isDark ? "text-[#F5EDF0]/70" : "text-[#0D0221]/70"}`}>
                  {s.short}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className={`rounded-2xl border p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center ${surface}`}>
        <div className="lg:col-span-8 space-y-3">
          <h2 className={`text-xl font-extrabold ${titleCls}`}>{active.title}</h2>
          <ul className={`space-y-2.5 text-base leading-relaxed list-disc pl-5 ${bodyCls}`}>
            {active.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-4 flex flex-col items-start lg:items-end justify-center gap-2">
          <p className={`font-mono text-2xl sm:text-3xl font-extrabold ${warmCls}`}>
            {active.metric}
          </p>
          <p className={`text-xs sm:text-sm ${tealCls}`}>
            nightly-quality.yml · 04:00 UTC · GitHub Pages
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 9 — Seletor visual de cenários de custo + mapa Construir vs. Comprar.
 */
export function CostAndBuildBuyWidget({ isDark, printMode = false }: WidgetThemeProps) {
  const [scenarioId, setScenarioId] = useState<"mvp" | "escala" | "local">("mvp");
  const current = COST_SCENARIOS.find((s) => s.id === scenarioId) ?? COST_SCENARIOS[0];

  const surface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/14";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/84";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  return (
    <div className="space-y-5">
      {/* Parte 1: Simulador de custos */}
      <div className={`rounded-2xl border p-5 space-y-4 ${surface}`}>
        {!printMode && (
          <div
            role="tablist"
            aria-label="Selecionar cenário operacional e de custos"
            className="flex flex-wrap gap-2"
          >
            {COST_SCENARIOS.map((sc) => {
              const selected = sc.id === scenarioId;
              return (
                <button
                  key={sc.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setScenarioId(sc.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
                    selected
                      ? "bg-[#C9411F] text-white"
                      : isDark
                        ? "bg-white/8 text-[#F5EDF0] hover:bg-white/15"
                        : "bg-[#0D0221]/8 text-[#0D0221] hover:bg-[#0D0221]/14"
                  }`}
                >
                  {sc.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-5 flex flex-wrap gap-6 font-mono tabular-nums">
            <div>
              <p className={`font-sans text-xs ${isDark ? "text-[#F5EDF0]/70" : "text-[#0D0221]/70"}`}>
                Infraestrutura
              </p>
              <p className={`text-2xl sm:text-3xl font-extrabold ${tealCls}`}>{current.infraCost}</p>
            </div>
            <div>
              <p className={`font-sans text-xs ${isDark ? "text-[#F5EDF0]/70" : "text-[#0D0221]/70"}`}>
                Inferência LLM
              </p>
              <p className={`text-2xl sm:text-3xl font-extrabold ${warmCls}`}>
                {current.perExamCost}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-1 text-sm sm:text-base">
            <p className={`font-bold ${titleCls}`}>{current.stack}</p>
            <p className={bodyCls}>
              <span className={`font-mono font-semibold ${tealCls}`}>{current.ragMode}</span> —{" "}
              {current.tradeoff}
            </p>
          </div>
        </div>
      </div>

      {/* Parte 2: Mapa Construir vs. Open-Source vs. Comprar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {BUILD_VS_BUY_GROUPS.map((grp) => (
          <div
            key={grp.category}
            className={`pt-4 border-t space-y-2 ${
              isDark ? "border-white/16" : "border-[#0D0221]/16"
            }`}
          >
            <h2
              className={`text-base font-extrabold ${
                grp.category === "Construir"
                  ? warmCls
                  : grp.category === "Open-Source Local"
                    ? tealCls
                    : titleCls
              }`}
            >
              {grp.category}
            </h2>
            <ul className={`space-y-1 text-sm font-semibold ${titleCls}`}>
              {grp.items.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
            <p className={`text-xs sm:text-sm ${bodyCls}`}>{grp.reason}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Slide 10 — Print real de observabilidade em produção + abas curtas de Logs, Drift e Retreino.
 */
export function MonitoringDriftStage({ isDark, printMode = false }: WidgetThemeProps) {
  const [tab, setTab] = useState<"logs" | "drift" | "retreino">("logs");

  const surface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/14";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/86" : "text-[#0D0221]/84";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  const panels = {
    logs: {
      title: "Telemetria Zero-PII em operação",
      points: [
        "Logger iris.operational 100% em memória com X-Trace-Id e filtro SENSITIVE_PAYLOAD_KEYS.",
        "Registra status, latência, tokens, trcc_mean e rerank_top1_score sem salvar enunciados.",
        "Resiliência provada ao vivo: HTTP 401 acionou reserva fail-closed (trace 73c2798f4f29).",
      ],
    },
    drift: {
      title: "Detecção de drift sem dados de alunos",
      points: [
        "Drift de geração: alta na reprovação do Auditor (TRCC < 0,95) ou na taxa de fallback.",
        "Drift de domínio: queda em rerank_top1_score e aumento de consultas fora do corpus.",
        "Drift de custo/latência: desvio em inference_ms e tokens (dashboard externo no roadmap).",
      ],
    },
    retreino: {
      title: "Atualização e ciclo de retreino",
      points: [
        "Sem fine-tuning no MVP: reduz custo e elimina risco LGPD com materiais escolares.",
        "Atualização do conhecimento via reindexação RAG (banco_pg.py) e catálogo JSON SSOT (TEA/Dislexia).",
        "Gate obrigatório: rodar iris.eval.bateria_final + âncora humana antes de trocar prompt ou LLM.",
      ],
    },
  };

  if (printMode) {
    return (
      <div className="grid grid-cols-12 gap-5 items-center">
        <div className="col-span-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/sobre/e2e_08_observabilidade.png"
            alt="Captura real de observabilidade em produção com healthcheck, HTTP 422 e log operacional Zero-PII"
            className="w-full rounded-xl border border-black/20"
          />
        </div>
        <div className="col-span-6 space-y-2.5 text-xs">
          {(["logs", "drift", "retreino"] as const).map((key) => (
            <div key={key} className={`rounded-xl border p-3 ${surface}`}>
              <h2 className={`text-xs font-extrabold ${key === "drift" ? warmCls : tealCls}`}>
                {panels[key].title}
              </h2>
              <p className={`mt-1 leading-snug ${bodyCls}`}>{panels[key].points.join(" ")}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
      <figure className="lg:col-span-7 space-y-2">
        <div className="rounded-2xl overflow-hidden border border-black/25 bg-[#0D0221] shadow-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/sobre/e2e_08_observabilidade.png"
            alt="Evidência real de produção: GET /api/v1/health, erro estruturado HTTP 422 e log operacional Zero-PII com trace 73c2798f4f29"
            className="w-full max-h-[370px] object-contain mx-auto"
          />
        </div>
        <figcaption className={`font-mono text-xs ${tealCls}`}>
          Evidência real em produção · healthcheck + HTTP 422 + fallback fail-closed (trace 73c2798f4f29)
        </figcaption>
      </figure>

      <div className="lg:col-span-5 space-y-4">
        <div
          role="tablist"
          aria-label="Selecionar frente de monitoramento, drift ou retreino"
          className="flex flex-wrap gap-2"
        >
          {[
            { id: "logs" as const, label: "Logs & Alertas" },
            { id: "drift" as const, label: "Drift" },
            { id: "retreino" as const, label: "Atualização" },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
                  active
                    ? "bg-[#C9411F] text-white"
                    : isDark
                      ? "bg-white/8 text-[#F5EDF0] hover:bg-white/15"
                      : "bg-[#0D0221]/8 text-[#0D0221] hover:bg-[#0D0221]/14"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className={`rounded-2xl border p-5 space-y-3 ${surface}`}>
          <h2 className={`text-lg sm:text-xl font-extrabold ${titleCls}`}>{panels[tab].title}</h2>
          <ul className={`space-y-2.5 text-sm sm:text-base leading-relaxed list-disc pl-5 ${bodyCls}`}>
            {panels[tab].points.map((pt) => (
              <li key={pt}>{pt}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 11 — Painel visual de Avaliação: gráficos de barras para Baselines, RNF, Erros e Âncora Humana.
 */
export function ValidationMetricsPanel({ isDark, printMode = false }: WidgetThemeProps) {
  const [tab, setTab] = useState<"baselines" | "resumo" | "erros" | "limitacoes">("baselines");

  const cardSurface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/14";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/84";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  if (printMode) {
    return (
      <div className="grid grid-cols-12 gap-4 text-xs">
        <div className={`col-span-7 rounded-xl border p-4 space-y-3 ${cardSurface}`}>
          <h2 className={`text-sm font-extrabold ${titleCls}`}>Comparação com baselines</h2>
          {BASELINE_BAR_METRICS.map((m) => (
            <div key={m.id} className="space-y-1">
              <div className="flex justify-between font-semibold">
                <span className={titleCls}>{m.label}</span>
                <span className={`font-mono ${tealCls}`}>
                  {m.baselineDisplay} → {m.irisDisplay}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className={`h-2 rounded-full overflow-hidden ${isDark ? "bg-white/10" : "bg-[#0D0221]/10"}`}>
                  <div className="h-full bg-[#64748B]" style={{ width: `${m.baselinePct}%` }} />
                </div>
                <div className={`h-2 rounded-full overflow-hidden ${isDark ? "bg-white/10" : "bg-[#0D0221]/10"}`}>
                  <div className="h-full bg-[#C9411F]" style={{ width: `${m.irisPct}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="col-span-5 space-y-3">
          <div className={`rounded-xl border p-3.5 space-y-1 ${cardSurface}`}>
            <h2 className={`text-sm font-extrabold ${titleCls}`}>Critérios RNF-04 a RNF-08</h2>
            {RNF_VALIDATION_ROWS.map((r) => (
              <p key={r.code} className={bodyCls}>
                <strong className={`font-mono ${titleCls}`}>{r.code}</strong> ({r.status === "conforme" ? "OK" : "Aberto"}): {r.measured}
              </p>
            ))}
          </div>
          <div className={`rounded-xl border p-3.5 space-y-1 ${cardSurface}`}>
            <h2 className={`text-sm font-extrabold ${warmCls}`}>Erros &amp; âncora humana (#108)</h2>
            <p className={bodyCls}>
              55/90 saídas 8B retidas no escopo; 68% abstenção fora da base; ~19,8k tokens no Estrategista;{" "}
              <strong className="font-mono">{RAG_METRICS_DETAIL.humanAnchor.kappaRange}</strong>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Detalhamento da avaliação, baselines, erros e limitações"
        className="inline-flex flex-wrap gap-2"
      >
        {[
          { id: "baselines" as const, label: "Gráfico de Baselines" },
          { id: "resumo" as const, label: "Metas RNF-04..08" },
          { id: "erros" as const, label: "Análise de Erros" },
          { id: "limitacoes" as const, label: "Âncora Humana (#108)" },
        ].map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
                active
                  ? "bg-[#C9411F] text-white"
                  : isDark
                    ? "bg-[#160A30] text-[#F5EDF0] border border-white/14 hover:border-[#9FD0DE]"
                    : "bg-white text-[#0D0221] border border-[#0D0221]/14 hover:border-[#1D4E59]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "baselines" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {BASELINE_BAR_METRICS.map((m) => (
            <div key={m.id} className={`rounded-2xl border p-5 space-y-3 ${cardSurface}`}>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className={`text-base font-extrabold ${titleCls}`}>{m.label}</h2>
                <span className={`font-mono text-xs ${tealCls}`}>{m.context}</span>
              </div>

              <div className="space-y-2.5">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span className={bodyCls}>{m.baselineLabel}</span>
                    <span className={`font-mono font-bold ${bodyCls}`}>{m.baselineDisplay}</span>
                  </div>
                  <div className={`h-2.5 rounded-full overflow-hidden ${isDark ? "bg-white/10" : "bg-[#0D0221]/10"}`}>
                    <div
                      className={`h-full rounded-full ${isDark ? "bg-white/40" : "bg-[#0D0221]/35"}`}
                      style={{ width: `${m.baselinePct}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span className={`font-bold ${titleCls}`}>{m.irisLabel}</span>
                    <span className={`font-mono font-extrabold ${warmCls}`}>{m.irisDisplay}</span>
                  </div>
                  <div className={`h-2.5 rounded-full overflow-hidden ${isDark ? "bg-white/10" : "bg-[#0D0221]/10"}`}>
                    <div
                      className="h-full rounded-full bg-[#C9411F]"
                      style={{ width: `${m.irisPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <p className={`text-xs sm:text-sm font-semibold ${tealCls}`}>{m.note}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "resumo" && (
        <div className={`rounded-2xl border divide-y ${cardSurface} ${isDark ? "divide-white/10" : "divide-[#0D0221]/10"}`}>
          {RNF_VALIDATION_ROWS.map((row) => (
            <div
              key={row.code}
              className="px-5 py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 items-center text-sm"
            >
              <span className={`md:col-span-2 font-mono font-extrabold ${titleCls}`}>
                {row.code}
              </span>
              <span className={`md:col-span-3 font-mono font-bold ${titleCls}`}>
                {row.measured}
              </span>
              <span className="md:col-span-2">
                {row.status === "conforme" ? (
                  <span className={`inline-flex items-center gap-1 font-bold ${isDark ? "text-[#7CE0AE]" : "text-[#1E5E42]"}`}>
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Conforme
                  </span>
                ) : (
                  <span className={`inline-flex items-center gap-1 font-bold ${warmCls}`}>
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                    Aberto
                  </span>
                )}
              </span>
              <span className={`md:col-span-5 text-xs sm:text-sm ${bodyCls}`}>
                {row.honestNote}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === "erros" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 space-y-3">
            {ERROR_ANALYSIS_ITEMS.map((err) => (
              <div key={err.title} className={`rounded-2xl border p-4 space-y-1 ${cardSurface}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className={`text-base font-extrabold ${titleCls}`}>{err.title}</h2>
                  <span className={`font-mono text-sm font-extrabold ${warmCls}`}>{err.stat}</span>
                </div>
                <p className={`text-sm ${bodyCls}`}>
                  {err.cause} <strong className={tealCls}>→ {err.action}</strong>
                </p>
              </div>
            ))}
          </div>

          <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-3.5 ${cardSurface}`}>
            <h2 className={`text-base font-extrabold ${titleCls}`}>
              Onde vão os ~31,7k tokens (meta 8k)
            </h2>
            {[
              { name: "Estrategista RAG", tokens: "19,8k (63%)", pct: 63, hot: true },
              { name: "Auditor", tokens: "6,7k (21%)", pct: 21, hot: false },
              { name: "Extrator", tokens: "5,2k (16%)", pct: 16, hot: false },
            ].map((bar) => (
              <div key={bar.name} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className={`font-semibold ${titleCls}`}>{bar.name}</span>
                  <span className={`font-mono ${bodyCls}`}>{bar.tokens}</span>
                </div>
                <div className={`h-2.5 rounded-full overflow-hidden ${isDark ? "bg-white/10" : "bg-[#0D0221]/10"}`}>
                  <div
                    className={`h-full rounded-full ${bar.hot ? "bg-[#C9411F]" : isDark ? "bg-[#9FD0DE]" : "bg-[#1D4E59]"}`}
                    style={{ width: `${bar.pct}%` }}
                  />
                </div>
              </div>
            ))}
            <p className={`text-xs sm:text-sm pt-2 border-t ${isDark ? "border-white/12" : "border-[#0D0221]/12"} ${bodyCls}`}>
              Latência local (RNF-07): 236,9 s a 463,8 s no llama3.1:8b; pendente medição oficial na API Haiku.
            </p>
          </div>
        </div>
      )}

      {tab === "limitacoes" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div
            className={`lg:col-span-6 rounded-2xl p-6 space-y-4 border ${
              isDark
                ? "bg-[#160A30] border-white/14 text-[#F5EDF0]"
                : "bg-[#0D0221] border-[#0D0221] text-[#F5EDF0]"
            }`}
          >
            <h2 className="text-xl font-extrabold text-white">Âncora humana (#108)</h2>
            <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
              <div className="rounded-xl bg-white/8 p-4">
                <p className="text-xs font-sans text-[#F5EDF0]/75">Amostra rotulada</p>
                <p className="text-2xl font-extrabold text-white mt-1">
                  {RAG_METRICS_DETAIL.humanAnchor.labeled}
                </p>
              </div>
              <div className="rounded-xl bg-white/8 p-4">
                <p className="text-xs font-sans text-[#F5EDF0]/75">Cohen&apos;s Kappa</p>
                <p className="text-2xl font-extrabold text-[#F28C6B] mt-1">
                  {RAG_METRICS_DETAIL.humanAnchor.kappaRange}
                </p>
              </div>
            </div>
            <p className="text-sm sm:text-base leading-relaxed text-[#F5EDF0]/88">
              {RAG_METRICS_DETAIL.humanAnchor.conclusion}
            </p>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <h2 className={`text-lg font-extrabold ${titleCls}`}>Limitações assumidas</h2>
            <ul className={`space-y-2.5 text-sm sm:text-base list-disc pl-5 leading-relaxed ${bodyCls}`}>
              <li><strong className={titleCls}>ΔASL mede forma:</strong> não substitui teste de compreensão leitora com alunos reais.</li>
              <li><strong className={titleCls}>Gabarito RAG:</strong> teto de precisão em 0,821 e Answer Relevancy penalizada por recusas corretas.</li>
              <li><strong className={titleCls}>A11y assistiva:</strong> falta validação manual completa com NVDA e VoiceOver.</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Slide 12 — Barra proporcional interativa de 15 minutos entre os 5 integrantes.
 */
export function TeamTimelinePacer({ isDark, printMode = false }: WidgetThemeProps) {
  const [selectedId, setSelectedId] = useState<string>("b1");
  const active =
    PRESENTATION_TIME_PLAN.find((b) => b.id === selectedId) ?? PRESENTATION_TIME_PLAN[0];

  const surface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/14";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/84";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  if (printMode) {
    return (
      <div className="space-y-2 text-xs">
        {PRESENTATION_TIME_PLAN.map((slot) => (
          <div key={slot.id} className="flex items-baseline justify-between gap-3">
            <span className={`font-bold ${titleCls}`}>
              {slot.block} ({slot.slides})
            </span>
            <span className={`font-mono font-bold ${warmCls}`}>{slot.durationLabel}</span>
            <span className={`flex-1 text-right ${bodyCls}`}>{slot.focus}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Distribuição dos 15 minutos entre os 5 integrantes"
        className="grid grid-cols-5 gap-2"
      >
        {PRESENTATION_TIME_PLAN.map((slot) => {
          const selected = slot.id === selectedId;
          return (
            <button
              key={slot.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setSelectedId(slot.id)}
              className={`min-h-[56px] rounded-xl px-2.5 py-2 border text-center transition-colors ${
                selected
                  ? "bg-[#C9411F] text-white border-[#C9411F]"
                  : isDark
                    ? "bg-[#160A30] text-[#F5EDF0] border-white/14 hover:border-[#9FD0DE]"
                    : "bg-white text-[#0D0221] border-[#0D0221]/14 hover:border-[#1D4E59]"
              }`}
            >
              <p className="font-mono text-xs sm:text-sm font-extrabold">{slot.durationLabel}</p>
              <p className="text-[11px] font-semibold truncate opacity-85">{slot.slides}</p>
            </button>
          );
        })}
      </div>

      <div className={`rounded-2xl border p-4 flex flex-wrap items-baseline justify-between gap-2 ${surface}`}>
        <div>
          <p className={`text-sm font-extrabold ${titleCls}`}>
            {active.block} · <span className={`font-mono ${tealCls}`}>Slides {active.slides}</span>
          </p>
          <p className={`text-sm mt-0.5 ${bodyCls}`}>{active.focus}</p>
        </div>
        <span className={`font-mono text-base font-extrabold ${warmCls}`}>
          {active.durationLabel}
        </span>
      </div>
    </div>
  );
}
