"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  FileCheck2,
  Layers,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  ARCHITECTURAL_DECISIONS,
  BASELINE_COMPARISON_ROWS,
  ERROR_ANALYSIS_ITEMS,
  MULTI_AGENT_NODES,
  PRODUCTION_DEMO_SHOTS,
  RAG_METRICS_DETAIL,
  RNF_VALIDATION_ROWS,
  SCAFFOLDING_DEMO_Q13,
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
 * Slide 4 — Diagrama visual de arquitetura, fluxo de dados ponta a ponta e divisão ML vs. LLM.
 */
export function ArchitectureFlowDiagram({ isDark }: WidgetThemeProps) {
  const surface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/12";
  const subSurface = isDark ? "bg-white/6" : "bg-[#F5EDF0]/75";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/82";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#335C67]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  const stages = [
    {
      step: "01",
      title: "Interface Docente",
      tech: "Next.js 14 · Vercel",
      detail: "5 etapas, WCAG 2.1/2.2 AA, Central de Acessibilidade e sessionStorage.",
      icon: Layers,
    },
    {
      step: "02",
      title: "Ingestão + PII Gate",
      tech: "OCR · Whisper · Scrubber",
      detail: "PDF/DOCX/scan + voz local em memória; descarte imediato de PII (Zero-Retention).",
      icon: ShieldCheck,
    },
    {
      step: "03",
      title: "Motor Multiagente",
      tech: "FastAPI · 4 Agentes",
      detail: "Extrator → Estrategista RAG → Adaptador ↔ Auditor fail-closed (max 2 retries).",
      icon: Sparkles,
    },
    {
      step: "04",
      title: "Dados & Evidências",
      tech: "Supabase pgvector · BM25",
      detail: "1.881 chunks DUA/MEC (public.iris_trechos) + histórico sanitizado (docente.*).",
      icon: Database,
    },
    {
      step: "05",
      title: "HITL & Portabilidade",
      tech: "PDF · DOCX · Perfil .json",
      detail: "Revisão lado a lado obrigatória, cabeçalho neutro e Perfil Portátil local.",
      icon: FileCheck2,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Fluxo de dados ponta a ponta */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <div
              key={stage.step}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-2.5 ${surface}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`font-mono text-xs font-bold ${tealCls}`}>
                  {stage.step}
                </span>
                <div className="flex items-center gap-1.5">
                  <Icon className={`w-4 h-4 ${warmCls}`} aria-hidden="true" />
                  {idx < stages.length - 1 && (
                    <ArrowRight
                      className={`hidden lg:inline w-3.5 h-3.5 ${
                        isDark ? "text-white/35" : "text-[#0D0221]/30"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </div>
              </div>
              <div>
                <h2 className={`text-sm sm:text-base font-extrabold leading-snug ${titleCls}`}>
                  {stage.title}
                </h2>
                <p className={`font-mono text-[11px] sm:text-xs font-semibold mt-0.5 ${tealCls}`}>
                  {stage.tech}
                </p>
              </div>
              <p className={`text-xs sm:text-sm leading-snug ${bodyCls}`}>{stage.detail}</p>
            </div>
          );
        })}
      </div>

      {/* Papel dos componentes de ML e LLM */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className={`lg:col-span-6 rounded-2xl border p-5 space-y-3 ${surface}`}>
          <h2 className={`text-base sm:text-lg font-extrabold flex items-center gap-2 ${titleCls}`}>
            <Cpu className={`w-5 h-5 ${tealCls}`} aria-hidden="true" />
            Componentes de ML &amp; Processamento Local
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            <div className={`rounded-xl p-3 ${subSurface}`}>
              <dt className={`font-bold ${tealCls}`}>Embeddings &amp; Reranking</dt>
              <dd className={`mt-1 leading-snug ${bodyCls}`}>
                <span className="font-mono">Qwen3-Embedding-0.6B</span> (1024d HNSW) + cross-encoder{" "}
                <span className="font-mono">mminilm</span> no Docker; <span className="font-mono">BM25</span> em 512 MB.
              </dd>
            </div>
            <div className={`rounded-xl p-3 ${subSurface}`}>
              <dt className={`font-bold ${tealCls}`}>Multimodalidade &amp; Segurança</dt>
              <dd className={`mt-1 leading-snug ${bodyCls}`}>
                <span className="font-mono">Tesseract OCR</span> (scans + densidade visual),{" "}
                <span className="font-mono">faster-whisper</span> (voz em memória) e sanitizador PII/clínico.
              </dd>
            </div>
          </dl>
        </div>

        <div className={`lg:col-span-6 rounded-2xl border p-5 space-y-3 ${surface}`}>
          <h2 className={`text-base sm:text-lg font-extrabold flex items-center gap-2 ${titleCls}`}>
            <Sparkles className={`w-5 h-5 ${warmCls}`} aria-hidden="true" />
            Papel dos LLMs &amp; Guardrails Determinísticos
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            <div className={`rounded-xl p-3 ${subSurface}`}>
              <dt className={`font-bold ${warmCls}`}>Provedor Híbrido (ADR-11)</dt>
              <dd className={`mt-1 leading-snug ${bodyCls}`}>
                <span className="font-mono">claude-haiku-5-5</span> (esforço <span className="font-mono">low</span>, opt-in) ou{" "}
                <span className="font-mono">llama3.1:8b</span> local via Ollama; contratos Pydantic estritos.
              </dd>
            </div>
            <div className={`rounded-xl p-3 ${subSurface}`}>
              <dt className={`font-bold ${warmCls}`}>Trava Determinística</dt>
              <dd className={`mt-1 leading-snug ${bodyCls}`}>
                <span className="font-mono">verificar_escopo()</span> (LCS + trava) e Auditor fail-closed garantem{" "}
                <span className="font-mono">TRCC ≥ 95%</span> mesmo se o LLM falhar.
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 5 — Explorador interativo dos 4 agentes + quadro de decisões arquiteturais (ADRs).
 */
export function MultiAgentExplorer({ isDark, printMode = false }: WidgetThemeProps) {
  const [view, setView] = useState<"agentes" | "adrs">("agentes");
  const [selectedId, setSelectedId] = useState<AgentNodeSpec["id"]>("auditor");
  const active =
    MULTI_AGENT_NODES.find((node) => node.id === selectedId) ?? MULTI_AGENT_NODES[0];

  const surface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/12";
  const subSurface = isDark ? "bg-white/6" : "bg-[#F5EDF0]/65";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/88" : "text-[#0D0221]/85";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#335C67]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  if (printMode) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-4 gap-3">
          {MULTI_AGENT_NODES.map((node) => (
            <div key={node.id} className={`rounded-xl border p-3.5 space-y-1.5 ${surface}`}>
              <p className={`font-mono text-xs font-bold ${tealCls}`}>
                0{node.step} · {node.module}
              </p>
              <h2 className={`text-sm font-extrabold leading-snug ${titleCls}`}>{node.name}</h2>
              <p className={`text-xs leading-snug ${bodyCls}`}>{node.guardrail}</p>
            </div>
          ))}
        </div>
        <div className={`rounded-xl border p-4 ${surface}`}>
          <h2 className={`text-sm font-extrabold mb-2 ${titleCls}`}>
            Principais decisões arquiteturais e alternativas consideradas
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            {ARCHITECTURAL_DECISIONS.map((item) => (
              <div key={item.adr} className={`rounded-lg p-2.5 ${subSurface}`}>
                <p className={`font-bold ${titleCls}`}>
                  <span className={`font-mono mr-1.5 ${warmCls}`}>{item.adr}</span>
                  {item.topic}: {item.chosen}
                </p>
                <p className={`mt-0.5 ${bodyCls}`}>
                  <strong>Alternativa:</strong> {item.alternatives}. {item.rationale}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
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
              className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                activeTab
                  ? isDark
                    ? "bg-[#C9411F] text-white"
                    : "bg-[#0D0221] text-white"
                  : isDark
                    ? "bg-[#160A30] text-[#F5EDF0] border border-white/16 hover:border-[#9FD0DE]"
                    : "bg-white text-[#0D0221] border border-[#0D0221]/15 hover:border-[#335C67]"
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
                  className={`min-h-[44px] text-left rounded-xl p-4 border transition-colors ${
                    isSelected
                      ? isDark
                        ? "bg-[#C9411F] text-white border-[#C9411F]"
                        : "bg-[#0D0221] text-[#F5EDF0] border-[#0D0221]"
                      : isDark
                        ? "bg-[#160A30] text-[#F5EDF0] border-white/14 hover:border-[#9FD0DE]"
                        : "bg-white text-[#0D0221] border-[#0D0221]/14 hover:border-[#335C67]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className={`font-mono text-sm font-bold ${
                        isSelected
                          ? isDark
                            ? "text-white"
                            : "text-[#F28C6B]"
                          : tealCls
                      }`}
                    >
                      0{node.step}
                    </span>
                    {index < MULTI_AGENT_NODES.length - 1 ? (
                      <ArrowRight
                        className={`w-4 h-4 ${
                          isSelected
                            ? "text-white/80"
                            : isDark
                              ? "text-white/40"
                              : "text-[#0D0221]/35"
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
                    className={`text-sm mt-1 leading-snug ${
                      isSelected
                        ? "text-white/88"
                        : isDark
                          ? "text-[#F5EDF0]/75"
                          : "text-[#0D0221]/75"
                    }`}
                  >
                    {node.role}
                  </p>
                </button>
              );
            })}
          </div>

          <div
            className={`rounded-2xl border p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 ${surface}`}
          >
            <div className="lg:col-span-7 space-y-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className={`text-lg sm:text-xl font-extrabold ${titleCls}`}>
                  {active.name}
                </h2>
                <span className={`font-mono text-sm font-semibold ${tealCls}`}>
                  {active.module}
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm leading-relaxed">
                <div className={`rounded-xl p-3.5 ${subSurface}`}>
                  <dt className={`font-bold mb-1 ${tealCls}`}>Entradas</dt>
                  <dd className={bodyCls}>{active.inputs}</dd>
                </div>
                <div className={`rounded-xl p-3.5 ${subSurface}`}>
                  <dt className={`font-bold mb-1 ${tealCls}`}>Contrato Pydantic</dt>
                  <dd className={bodyCls}>{active.outputs}</dd>
                </div>
              </dl>
            </div>

            <div
              className={`lg:col-span-5 lg:border-l lg:pl-5 flex flex-col justify-between gap-3.5 ${
                isDark ? "lg:border-white/12" : "lg:border-[#0D0221]/10"
              }`}
            >
              <div>
                <p className={`text-sm font-bold mb-1 ${warmCls}`}>
                  Guardrail determinístico
                </p>
                <p className={`text-sm leading-relaxed ${bodyCls}`}>{active.guardrail}</p>
              </div>
              <div
                className={`rounded-lg px-3.5 py-2.5 font-mono text-xs sm:text-sm leading-relaxed ${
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
            <div key={item.adr} className={`rounded-2xl border p-5 space-y-2.5 ${surface}`}>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className={`text-base sm:text-lg font-extrabold ${titleCls}`}>
                  {item.topic}
                </h2>
                <span className={`font-mono text-xs sm:text-sm font-bold ${warmCls}`}>
                  {item.adr}
                </span>
              </div>
              <p className={`text-sm font-bold ${tealCls}`}>Escolha: {item.chosen}</p>
              <p className={`text-xs sm:text-sm ${bodyCls}`}>
                <strong className={titleCls}>Alternativas descartadas:</strong> {item.alternatives}
              </p>
              <p className={`text-xs sm:text-sm leading-relaxed ${bodyCls}`}>
                <strong className={titleCls}>Justificativa:</strong> {item.rationale}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Slide 6 — Galeria interativa de evidências reais capturadas em produção (prints E2E).
 */
export function ProductionDemoGallery({ isDark, printMode = false }: WidgetThemeProps) {
  const [selectedId, setSelectedId] = useState<string>("etapa4-agentes");
  const current =
    PRODUCTION_DEMO_SHOTS.find((shot) => shot.id === selectedId) ??
    PRODUCTION_DEMO_SHOTS[0];

  const surface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/12";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/82";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#335C67]";

  if (printMode) {
    const featured = PRODUCTION_DEMO_SHOTS.filter((s) => s.featuredInPrint);
    return (
      <div className="grid grid-cols-2 gap-4">
        {featured.map((shot) => (
          <figure key={shot.id} className={`rounded-xl border p-3 space-y-2 ${surface}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={shot.imagePath}
              alt={shot.imageAlt}
              className="w-full h-40 object-cover object-top rounded-lg border border-black/15"
            />
            <figcaption className="space-y-0.5">
              <p className={`text-xs font-mono font-bold ${tealCls}`}>{shot.stepLabel}</p>
              <p className={`text-xs font-extrabold ${titleCls}`}>{shot.title}</p>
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
              className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                active
                  ? "bg-[#C9411F] text-white"
                  : isDark
                    ? "bg-[#160A30] text-[#F5EDF0] border border-white/16 hover:border-[#9FD0DE]"
                    : "bg-white text-[#0D0221] border border-[#0D0221]/14 hover:border-[#335C67]"
              }`}
            >
              {shot.stepLabel}
            </button>
          );
        })}
      </div>

      <div className={`rounded-2xl border p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center ${surface}`}>
        <div className="lg:col-span-7">
          <div className="rounded-xl overflow-hidden border border-black/20 bg-[#0D0221]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.imagePath}
              alt={current.imageAlt}
              className="w-full max-h-[340px] object-contain mx-auto"
            />
          </div>
        </div>

        <div className="lg:col-span-5 space-y-3.5">
          <p className={`font-mono text-xs sm:text-sm font-bold ${tealCls}`}>
            {current.stepLabel} · Produção Vercel + Render
          </p>
          <h2 className={`text-xl font-extrabold leading-snug ${titleCls}`}>
            {current.title}
          </h2>
          <p className={`text-sm sm:text-base leading-relaxed ${bodyCls}`}>
            {current.caption}
          </p>
          <ul className={`space-y-2 text-sm list-disc pl-5 leading-snug ${bodyCls}`}>
            {current.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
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
              isDark
                ? "bg-[#160A30] border-white/14"
                : "bg-white border-[#0D0221]/12"
            }`}
          >
            <p
              className={`text-sm font-extrabold ${
                variant.level === 0
                  ? isDark
                    ? "text-[#9FD0DE]"
                    : "text-[#335C67]"
                  : isDark
                    ? "text-[#F28C6B]"
                    : "text-[#B33717]"
              }`}
            >
              {variant.label} — {variant.shortDesc}
            </p>
            <div className="space-y-1 text-xs leading-relaxed">
              {variant.lines.map((line, i) => (
                <p key={i}>{renderInlineBold(line, isDark)}</p>
              ))}
            </div>
            <p
              className={`text-[11px] font-mono ${
                isDark ? "text-[#9FD0DE]" : "text-[#335C67]"
              }`}
            >
              {variant.antiCrutchNote}
            </p>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border overflow-hidden ${
        isDark
          ? "bg-[#160A30] border-white/14"
          : "bg-white border-[#0D0221]/12"
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b ${
          isDark
            ? "border-white/12 bg-white/[0.03]"
            : "border-[#0D0221]/10 bg-[#0D0221]/[0.025]"
        }`}
      >
        <div>
          <p
            className={`text-sm sm:text-base font-bold ${
              isDark ? "text-[#9FD0DE]" : "text-[#335C67]"
            }`}
          >
            {SCAFFOLDING_DEMO_Q13.discipline}
          </p>
          <p
            className={`text-xs sm:text-sm ${
              isDark ? "text-[#F5EDF0]/75" : "text-[#0D0221]/75"
            }`}
          >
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
                className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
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
        <div className="lg:col-span-7 space-y-3.5">
          <p
            className={`text-sm sm:text-base font-semibold ${
              isDark ? "text-[#9FD0DE]" : "text-[#335C67]"
            }`}
          >
            {current.rule}
          </p>
          <div
            className={`rounded-xl border p-5 space-y-3 text-base sm:text-lg leading-relaxed ${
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
            <p
              className={`text-sm sm:text-base font-bold flex items-center gap-2 mb-2.5 ${
                isDark ? "text-white" : "text-[#0D0221]"
              }`}
            >
              <ShieldCheck
                className={`w-5 h-5 ${isDark ? "text-[#9FD0DE]" : "text-[#335C67]"}`}
                aria-hidden="true"
              />
              Trava curricular preservada
            </p>
            <div className="flex flex-wrap gap-2">
              <span
                className={`font-mono text-xs sm:text-sm px-3 py-1.5 rounded-md font-semibold ${
                  isDark
                    ? "bg-[#335C67]/35 text-[#CDE9F0]"
                    : "bg-[#335C67]/12 text-[#1D3B44]"
                }`}
              >
                BNCC: {SCAFFOLDING_DEMO_Q13.bnccVerb}
              </span>
              {current.preservedLock.map((term) => (
                <span
                  key={term}
                  className={`font-mono text-xs sm:text-sm px-3 py-1.5 rounded-md font-medium ${
                    isDark
                      ? "bg-white/10 text-[#F5EDF0]"
                      : "bg-[#0D0221]/8 text-[#0D0221]"
                  }`}
                >
                  {term}
                </span>
              ))}
            </div>
          </div>

          <p
            className={`text-sm sm:text-base leading-relaxed pt-1 ${
              isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/85"
            }`}
          >
            {current.antiCrutchNote}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 11 — Painel consolidado de Avaliação: Baselines, RNF-04..08, Análise de Erros e Limitações.
 */
export function ValidationMetricsPanel({ isDark, printMode = false }: WidgetThemeProps) {
  const [tab, setTab] = useState<"baselines" | "resumo" | "erros" | "limitacoes">("baselines");

  const cardSurface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/12";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/82";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#335C67]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  if (printMode) {
    return (
      <div className="grid grid-cols-12 gap-4 text-xs">
        <div className={`col-span-7 rounded-xl border p-4 space-y-2 ${cardSurface}`}>
          <h2 className={`text-sm font-extrabold ${titleCls}`}>
            Comparação com baselines (Semana 3, ADR-05 e ADR-11)
          </h2>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={`border-b ${isDark ? "border-white/14" : "border-[#0D0221]/12"} ${tealCls}`}>
                <th className="py-1 font-bold">Experimento</th>
                <th className="py-1 font-bold">Baseline</th>
                <th className="py-1 font-bold">Íris</th>
                <th className="py-1 font-bold text-right">Ganho</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? "divide-white/10" : "divide-[#0D0221]/8"} ${bodyCls}`}>
              {BASELINE_COMPARISON_ROWS.map((row) => (
                <tr key={row.experiment}>
                  <td className={`py-1.5 font-semibold ${titleCls}`}>{row.experiment}</td>
                  <td className="py-1.5">{row.baseline}</td>
                  <td className="py-1.5 font-semibold">{row.irisApproach}</td>
                  <td className={`py-1.5 text-right font-mono font-bold ${warmCls}`}>{row.delta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="col-span-5 space-y-3">
          <div className={`rounded-xl border p-3.5 space-y-1.5 ${cardSurface}`}>
            <h2 className={`text-sm font-extrabold ${titleCls}`}>Critérios RNF-04 a RNF-08</h2>
            {RNF_VALIDATION_ROWS.map((r) => (
              <p key={r.code} className={bodyCls}>
                <strong className={`font-mono ${titleCls}`}>{r.code}</strong> ({r.status === "conforme" ? "OK" : "Aberto"}): {r.measured}
              </p>
            ))}
          </div>
          <div className={`rounded-xl border p-3.5 space-y-1 ${cardSurface}`}>
            <h2 className={`text-sm font-extrabold ${warmCls}`}>
              Análise de erros &amp; âncora humana (#108)
            </h2>
            <p className={bodyCls}>
              55/90 saídas do Llama 8B retidas no escopo (protegidas pelo Auditor); abstenção de 68% fora da base; ~19,8k tokens no Estrategista; concordância humano × juiz LLM{" "}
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
          { id: "baselines" as const, label: "Comparação com Baselines" },
          { id: "resumo" as const, label: "Resultados vs. Critérios (RNF)" },
          { id: "erros" as const, label: "Análise de Erros e Gargalos" },
          { id: "limitacoes" as const, label: "RAG, Juízes e Limitações (#108)" },
        ].map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                active
                  ? isDark
                    ? "bg-[#C9411F] text-white"
                    : "bg-[#0D0221] text-white"
                  : isDark
                    ? "bg-[#160A30] text-[#F5EDF0] border border-white/16 hover:border-[#9FD0DE]"
                    : "bg-white text-[#0D0221] border border-[#0D0221]/15 hover:border-[#335C67]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "baselines" && (
        <div className={`rounded-2xl border overflow-x-auto ${cardSurface}`}>
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr
                className={`border-b ${
                  isDark
                    ? "border-white/14 bg-white/[0.04] text-[#9FD0DE]"
                    : "border-[#0D0221]/12 bg-[#0D0221]/[0.03] text-[#335C67]"
                }`}
              >
                <th className="px-4 py-3 font-bold">Experimento controlado</th>
                <th className="px-4 py-3 font-bold">Baseline</th>
                <th className="px-4 py-3 font-bold">Solução Íris</th>
                <th className="px-4 py-3 font-bold text-right">Diferença</th>
                <th className="px-4 py-3 font-bold">Leitura estatística</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y ${
                isDark ? "divide-white/10" : "divide-[#0D0221]/10"
              }`}
            >
              {BASELINE_COMPARISON_ROWS.map((row) => (
                <tr key={row.experiment}>
                  <td className={`px-4 py-3 font-semibold ${titleCls}`}>{row.experiment}</td>
                  <td className={`px-4 py-3 ${bodyCls}`}>{row.baseline}</td>
                  <td className={`px-4 py-3 font-semibold ${titleCls}`}>{row.irisApproach}</td>
                  <td className={`px-4 py-3 text-right font-mono font-bold whitespace-nowrap ${warmCls}`}>
                    {row.delta}
                  </td>
                  <td className={`px-4 py-3 text-xs sm:text-sm ${bodyCls}`}>{row.reading}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "resumo" && (
        <div className={`rounded-2xl border overflow-x-auto ${cardSurface}`}>
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr
                className={`border-b ${
                  isDark
                    ? "border-white/14 bg-white/[0.04] text-[#9FD0DE]"
                    : "border-[#0D0221]/12 bg-[#0D0221]/[0.03] text-[#335C67]"
                }`}
              >
                <th className="px-4 py-3 font-bold">RNF</th>
                <th className="px-4 py-3 font-bold">Meta</th>
                <th className="px-4 py-3 font-bold">Resultado medido</th>
                <th className="px-4 py-3 font-bold">Situação</th>
                <th className="px-4 py-3 font-bold">Relação com o critério</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y ${
                isDark ? "divide-white/10" : "divide-[#0D0221]/10"
              }`}
            >
              {RNF_VALIDATION_ROWS.map((row) => (
                <tr key={row.code}>
                  <td className={`px-4 py-3 font-mono font-bold whitespace-nowrap ${titleCls}`}>
                    {row.code}
                  </td>
                  <td className={`px-4 py-3 whitespace-nowrap ${bodyCls}`}>{row.target}</td>
                  <td className={`px-4 py-3 font-mono font-semibold whitespace-nowrap ${titleCls}`}>
                    {row.measured}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {row.status === "conforme" ? (
                      <span
                        className={`inline-flex items-center gap-1.5 font-bold ${
                          isDark ? "text-[#7CE0AE]" : "text-[#1E5E42]"
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        Conforme
                      </span>
                    ) : (
                      <span className={`inline-flex items-center gap-1.5 font-bold ${warmCls}`}>
                        <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                        Não conforme
                      </span>
                    )}
                  </td>
                  <td className={`px-4 py-3 leading-snug ${bodyCls}`}>{row.honestNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "erros" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 grid grid-cols-1 gap-3.5">
            {ERROR_ANALYSIS_ITEMS.map((err) => (
              <div key={err.title} className={`rounded-2xl border p-4 space-y-1.5 ${cardSurface}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className={`text-base font-extrabold ${titleCls}`}>{err.title}</h2>
                  <span className={`font-mono text-xs font-bold ${warmCls}`}>{err.evidence}</span>
                </div>
                <p className={`text-xs sm:text-sm leading-snug ${bodyCls}`}>
                  <strong className={titleCls}>Causa raiz:</strong> {err.rootCause}
                </p>
                <p className={`text-xs sm:text-sm leading-snug ${tealCls}`}>
                  <strong>Mitigação:</strong> {err.mitigation}
                </p>
              </div>
            ))}
          </div>

          <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-4 ${cardSurface}`}>
            <h2 className={`text-base font-extrabold ${titleCls}`}>
              RNF-08 — Tokens por agente (5 questões, Ollama)
            </h2>
            <p className={`text-sm ${bodyCls}`}>
              Meta: <span className="font-mono font-bold">≤ 8.000</span> · Medido:{" "}
              <span className={`font-mono font-bold ${warmCls}`}>~31.700</span> tokens
            </p>
            <div className="space-y-2.5">
              {[
                { name: "Estrategista RAG", tokens: 19831, pct: 63, highlight: true },
                { name: "Auditor de Integridade", tokens: 6709, pct: 21, highlight: false },
                { name: "Extrator Curricular", tokens: 5178, pct: 16, highlight: false },
                { name: "Adaptador (reserva determinística)", tokens: 0, pct: 1, highlight: false },
              ].map((item) => (
                <div key={item.name} className="space-y-1">
                  <div className="flex justify-between text-xs sm:text-sm">
                    <span className={`font-semibold ${titleCls}`}>{item.name}</span>
                    <span className={`font-mono tabular-nums ${bodyCls}`}>
                      {item.tokens.toLocaleString("pt-BR")}
                    </span>
                  </div>
                  <div
                    className={`h-2 rounded-full overflow-hidden ${
                      isDark ? "bg-white/12" : "bg-[#0D0221]/8"
                    }`}
                  >
                    <div
                      className={`h-full rounded-full ${
                        item.highlight
                          ? "bg-[#C9411F]"
                          : isDark
                            ? "bg-[#9FD0DE]"
                            : "bg-[#335C67]"
                      }`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className={`text-xs sm:text-sm pt-2 border-t ${isDark ? "border-white/12" : "border-[#0D0221]/10"} ${bodyCls}`}>
              Latência local p95 (RNF-07): 236,9 s (N1) a 463,8 s (N3) em llama3.1:8b; pendente benchmark formal na API Haiku.
            </p>
          </div>
        </div>
      )}

      {tab === "limitacoes" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className={`lg:col-span-7 rounded-2xl border p-5 space-y-4 ${cardSurface}`}>
            <div>
              <h2 className={`text-base font-extrabold mb-2 ${titleCls}`}>
                Fidelidade por frase (meta ≥ 0,90) e Precisão de contexto
              </h2>
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr
                    className={`border-b ${
                      isDark ? "border-white/14 text-[#9FD0DE]" : "border-[#0D0221]/12 text-[#335C67]"
                    }`}
                  >
                    <th className="py-1.5 font-bold">Métrica / Configuração</th>
                    <th className="py-1.5 font-bold text-right">Medido</th>
                    <th className="py-1.5 font-bold text-right">IC 95%</th>
                  </tr>
                </thead>
                <tbody
                  className={`divide-y font-mono tabular-nums ${
                    isDark ? "divide-white/10" : "divide-[#0D0221]/8"
                  }`}
                >
                  {RAG_METRICS_DETAIL.faithfulness.map((row) => (
                    <tr key={row.model}>
                      <td className={`py-2 font-sans font-semibold ${titleCls}`}>
                        Faithfulness · {row.model}
                      </td>
                      <td className={`py-2 text-right font-bold ${titleCls}`}>{row.mean}</td>
                      <td className={`py-2 text-right ${bodyCls}`}>{row.ci}</td>
                    </tr>
                  ))}
                  {RAG_METRICS_DETAIL.contextPrecision.map((row) => (
                    <tr key={row.method}>
                      <td className={`py-2 font-sans font-semibold ${titleCls}`}>
                        Context Precision · {row.method}
                      </td>
                      <td className={`py-2 text-right font-bold ${titleCls}`}>{row.score}</td>
                      <td className={`py-2 text-right ${bodyCls}`}>{row.ci}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className={`text-xs sm:text-sm mt-2.5 ${bodyCls}`}>
                Answer Relevancy (Haiku, 20 trechos): <span className="font-mono font-bold">0,678</span> — recusas corretas derrubam a média do RAGAS (0,73–0,77 nas respondidas).
              </p>
            </div>
          </div>

          <div
            className={`lg:col-span-5 rounded-2xl p-5 flex flex-col justify-between gap-4 border ${
              isDark
                ? "bg-[#160A30] border-white/14 text-[#F5EDF0]"
                : "bg-[#0D0221] border-[#0D0221] text-[#F5EDF0]"
            }`}
          >
            <div className="space-y-2">
              <h2 className="text-lg font-extrabold text-white">
                Âncora humana (#108) &amp; limites reais
              </h2>
              <p className="text-sm text-[#F5EDF0]/82 leading-relaxed">
                Avaliação às cegas por pessoa para testar se juízes LLM substituem revisão humana.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
              <div className="rounded-xl bg-white/8 p-3.5">
                <p className="text-xs font-sans text-[#F5EDF0]/75">Frases rotuladas</p>
                <p className="text-xl font-extrabold text-white mt-0.5">
                  {RAG_METRICS_DETAIL.humanAnchor.labeled}
                </p>
              </div>
              <div className="rounded-xl bg-white/8 p-3.5">
                <p className="text-xs font-sans text-[#F5EDF0]/75">Cohen&apos;s Kappa</p>
                <p className="text-xl font-extrabold text-[#F28C6B] mt-0.5">
                  {RAG_METRICS_DETAIL.humanAnchor.kappaRange}
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#F5EDF0]/88 border-t border-white/12 pt-3">
              {RAG_METRICS_DETAIL.humanAnchor.conclusion} Além disso, ΔASL mede forma textual e ainda falta validação clínica-pedagógica com estudantes reais.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
