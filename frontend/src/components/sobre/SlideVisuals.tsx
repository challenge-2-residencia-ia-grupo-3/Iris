"use client";

import React, { useRef, useState } from "react";
import {
  ArrowRight,
  Cpu,
  Database,
  FileCheck2,
  Layers,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  BASELINE_BAR_METRICS,
  MULTI_AGENT_NODES,
  PRODUCTION_DEMO_SHOTS,
  SCAFFOLDING_DEMO_Q13,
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
 * Slide 4 — Diagrama nativo temático da arquitetura e fluxo de dados (≥ 14px no projetor).
 */
export function ArchitectureDiagramNative({ isDark }: WidgetThemeProps) {
  const surface = isDark
    ? "bg-[#160A30] border-white/15"
    : "bg-white border-[#0D0221]/14";
  const subSurface = isDark ? "bg-white/6" : "bg-[#F5EDF0]/80";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/88" : "text-[#0D0221]/84";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  const nodes = [
    {
      step: "01",
      title: "Interface Docente",
      tech: "Next.js 14 · Vercel",
      detail: "5 etapas, WCAG 2.1/2.2 AA, Central A11y e sessionStorage (sem cookies).",
      icon: Layers,
      accent: tealCls,
    },
    {
      step: "02",
      title: "Ingestão + PII Gate",
      tech: "OCR · Whisper · Scrubber",
      detail: "PDF, DOCX, scans e voz em memória. Descarte imediato de PII (Zero-Retention).",
      icon: ShieldCheck,
      accent: warmCls,
    },
    {
      step: "03",
      title: "Motor Multiagente",
      tech: "FastAPI · 4 Agentes",
      detail: "Extrator → Estrategista RAG → Adaptador ↔ Auditor fail-closed (max 2×).",
      icon: Sparkles,
      accent: warmCls,
    },
    {
      step: "04",
      title: "Dados & Evidências",
      tech: "Supabase pgvector · BM25",
      detail: "1.881 chunks DUA/MEC (public) + histórico sanitizado (docente.* sob RLS).",
      icon: Database,
      accent: tealCls,
    },
    {
      step: "05",
      title: "Revisão & Saída",
      tech: "PDF · DOCX · Perfil .json",
      detail: "Aprovação docente obrigatória (HITL), cabeçalho neutro e Perfil Portátil local.",
      icon: FileCheck2,
      accent: tealCls,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {nodes.map((node, idx) => {
          const Icon = node.icon;
          return (
            <div
              key={node.step}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-2.5 ${surface}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`font-mono text-xs font-extrabold ${tealCls}`}>
                  {node.step}
                </span>
                <div className="flex items-center gap-1.5">
                  <Icon className={`w-4 h-4 ${node.accent}`} aria-hidden="true" />
                  {idx < nodes.length - 1 && (
                    <ArrowRight
                      className={`hidden lg:inline w-4 h-4 ${
                        isDark ? "text-white/40" : "text-[#0D0221]/35"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </div>
              </div>
              <div>
                <h2 className={`text-base font-extrabold leading-snug ${titleCls}`}>
                  {node.title}
                </h2>
                <p className={`font-mono text-xs font-bold mt-0.5 ${tealCls}`}>
                  {node.tech}
                </p>
              </div>
              <p className={`text-sm leading-snug ${bodyCls}`}>{node.detail}</p>
            </div>
          );
        })}
      </div>

      {/* Divisão clara ML Local × LLMs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`rounded-xl p-4 flex items-start gap-3 ${subSurface}`}>
          <Cpu className={`w-5 h-5 mt-0.5 flex-shrink-0 ${tealCls}`} aria-hidden="true" />
          <p className={`text-sm sm:text-base leading-snug ${bodyCls}`}>
            <strong className={titleCls}>ML Local (sem nuvem externa):</strong> Tesseract OCR (pt-BR),{" "}
            <span className="font-mono">faster-whisper</span> (voz),{" "}
            <span className="font-mono">Qwen3-Embedding-0.6B</span> +{" "}
            <span className="font-mono">mminilm</span> (Docker) e{" "}
            <span className="font-mono">BM25</span> (512 MB).
          </p>
        </div>

        <div className={`rounded-xl p-4 flex items-start gap-3 ${subSurface}`}>
          <Sparkles className={`w-5 h-5 mt-0.5 flex-shrink-0 ${warmCls}`} aria-hidden="true" />
          <p className={`text-sm sm:text-base leading-snug ${bodyCls}`}>
            <strong className={titleCls}>LLMs + Guardrails (ADR-11):</strong>{" "}
            <span className="font-mono">claude-haiku-5-5</span> (opt-in) ou{" "}
            <span className="font-mono">llama3.1:8b</span> local sob contratos Pydantic e trava determinística LCS/TRCC.
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 5 — Pipeline visual completo dos 4 agentes visíveis simultaneamente (sem abas).
 */
export function MultiAgentPipelineStatic({ isDark }: WidgetThemeProps) {
  const surface = isDark
    ? "bg-[#160A30] border-white/15"
    : "bg-white border-[#0D0221]/14";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/88" : "text-[#0D0221]/84";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {MULTI_AGENT_NODES.map((node, index) => (
          <div
            key={node.id}
            className={`rounded-2xl border p-5 flex flex-col justify-between gap-3 ${surface}`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className={`font-mono text-sm font-extrabold ${tealCls}`}>
                  0{node.step}
                </span>
                {index < MULTI_AGENT_NODES.length - 1 ? (
                  <ArrowRight
                    className={`w-4 h-4 ${isDark ? "text-white/45" : "text-[#0D0221]/40"}`}
                    aria-hidden="true"
                  />
                ) : (
                  <span className={`inline-flex items-center gap-1 font-mono text-xs font-bold ${warmCls}`}>
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    max 2×
                  </span>
                )}
              </div>
              <h2 className={`text-lg font-extrabold leading-snug ${titleCls}`}>
                {node.name}
              </h2>
              <p className={`font-mono text-xs ${tealCls}`}>{node.module}</p>
              <p className={`text-sm leading-snug ${bodyCls}`}>{node.role}</p>
            </div>

            <div className="space-y-2 pt-3 border-t border-current/10">
              <p className={`text-xs sm:text-sm leading-snug ${warmCls}`}>
                <strong>Guardrail:</strong> {node.guardrail}
              </p>
              <p
                className={`rounded-lg px-2.5 py-2 font-mono text-xs leading-snug ${
                  isDark ? "bg-black/45 text-[#9FD0DE]" : "bg-[#0D0221] text-[#F5EDF0]"
                }`}
              >
                {node.traceExample}
              </p>
            </div>
          </div>
        ))}
      </div>

      <p className={`text-sm leading-relaxed ${bodyCls}`}>
        <strong className={titleCls}>Ciclo fail-closed (ADR-12):</strong> se o Auditor reprovar a minuta após 2 retentativas, o orquestrador aciona a saída de reserva determinística e trava a exportação até a aprovação docente na Etapa 5.
      </p>
    </div>
  );
}

/**
 * Slide 7 — Galeria interativa de prints reais em produção (começa na Etapa 1; WAI-ARIA tabs completo).
 */
export function ProductionDemoGallery({ isDark, printMode = false }: WidgetThemeProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const current = PRODUCTION_DEMO_SHOTS[selectedIndex] ?? PRODUCTION_DEMO_SHOTS[0];

  const surface = isDark
    ? "bg-[#160A30] border-white/15"
    : "bg-white border-[#0D0221]/14";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/88" : "text-[#0D0221]/84";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const count = PRODUCTION_DEMO_SHOTS.length;
    let next = idx;
    if (event.key === "ArrowRight") {
      next = (idx + 1) % count;
    } else if (event.key === "ArrowLeft") {
      next = (idx - 1 + count) % count;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = count - 1;
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    setSelectedIndex(next);
    tabRefs.current[next]?.focus();
  };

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
              width={1280}
              height={720}
              loading="lazy"
              className="w-full aspect-[16/9] max-h-40 object-contain rounded-lg bg-[#F5EDF0]"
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
        aria-label="Etapas capturadas em produção"
        className="flex flex-wrap gap-2"
      >
        {PRODUCTION_DEMO_SHOTS.map((shot, idx) => {
          const active = idx === selectedIndex;
          return (
            <button
              key={shot.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`demo-tab-${shot.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`demo-panel-${shot.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setSelectedIndex(idx)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                active
                  ? "bg-[#C9411F] text-white"
                  : isDark
                    ? "bg-[#160A30] text-[#F5EDF0] border border-white/15 hover:border-[#9FD0DE]"
                    : "bg-white text-[#0D0221] border border-[#0D0221]/14 hover:border-[#1D4E59]"
              }`}
            >
              {shot.stepLabel}
            </button>
          );
        })}
      </div>

      <div
        id={`demo-panel-${current.id}`}
        role="tabpanel"
        aria-labelledby={`demo-tab-${current.id}`}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
      >
        <div className="lg:col-span-8">
          <div
            className={`rounded-2xl overflow-hidden border p-1.5 ${
              isDark
                ? "bg-[#160A30] border-white/15"
                : "bg-white border-[#0D0221]/14 shadow-sm"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.imagePath}
              alt={current.imageAlt}
              width={1280}
              height={720}
              className="w-full aspect-[16/9] max-h-[340px] object-contain mx-auto rounded-xl"
            />
          </div>
        </div>

        <div className="lg:col-span-4 space-y-3">
          <span
            className={`inline-block font-mono text-xs font-bold px-3 py-1 rounded-md ${
              isDark ? "bg-white/10 text-[#9FD0DE]" : "bg-[#335C67]/12 text-[#1D4E59]"
            }`}
          >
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
 * Slide 8 — Simulador ao vivo dos 3 níveis de andaime sobre Q13 (começa em Original 0; WAI-ARIA completo).
 */
export function ScaffoldingDemoWidget({ isDark, printMode = false }: WidgetThemeProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const current =
    SCAFFOLDING_DEMO_Q13.variants[activeIndex] ?? SCAFFOLDING_DEMO_Q13.variants[0];

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const count = SCAFFOLDING_DEMO_Q13.variants.length;
    let next = idx;
    if (event.key === "ArrowRight") {
      next = (idx + 1) % count;
    } else if (event.key === "ArrowLeft") {
      next = (idx - 1 + count) % count;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = count - 1;
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    setActiveIndex(next);
    tabRefs.current[next]?.focus();
  };

  if (printMode) {
    return (
      <div className="grid grid-cols-2 gap-4">
        {SCAFFOLDING_DEMO_Q13.variants.map((variant) => (
          <div
            key={variant.level}
            className={`rounded-xl border p-4 space-y-2 ${
              isDark ? "bg-[#160A30] border-white/15" : "bg-white border-[#0D0221]/14"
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
                <p key={i} className="flex items-start gap-2">
                  {line.stepNumber && <span className="font-bold">{line.stepNumber}</span>}
                  {line.checkbox && (
                    <span
                      aria-hidden="true"
                      className="mt-0.5 inline-block w-3 h-3 rounded-sm border border-current flex-shrink-0"
                    />
                  )}
                  <span>{renderInlineBold(line.text, isDark)}</span>
                </p>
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
        isDark ? "bg-[#160A30] border-white/15" : "bg-white border-[#0D0221]/14"
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b ${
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
          {SCAFFOLDING_DEMO_Q13.variants.map((variant, idx) => {
            const selected = idx === activeIndex;
            return (
              <button
                key={variant.level}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`q13-tab-${variant.level}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`q13-panel-${variant.level}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveIndex(idx)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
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

      <div
        id={`q13-panel-${current.level}`}
        role="tabpanel"
        aria-labelledby={`q13-tab-${current.level}`}
        className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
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
            className={`rounded-xl border p-5 space-y-3 text-base sm:text-lg leading-relaxed ${
              isDark
                ? "bg-[#0D0221]/70 border-white/12 text-[#F5EDF0]"
                : "bg-[#F5EDF0]/70 border-[#0D0221]/10 text-[#0D0221]"
            }`}
          >
            {current.lines.map((line, i) => (
              <p key={i} className="flex items-start gap-2.5">
                {line.stepNumber && (
                  <span className={`font-mono font-extrabold ${isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]"}`}>
                    {line.stepNumber}
                  </span>
                )}
                {line.checkbox && (
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 inline-block w-4 h-4 rounded border-2 flex-shrink-0 ${
                      isDark ? "border-[#9FD0DE]" : "border-[#1D4E59]"
                    }`}
                  />
                )}
                <span>{renderInlineBold(line.text, isDark)}</span>
              </p>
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
 * Slide 11 — Blocos nativos legíveis (≥ 13px) de telemetria real em produção.
 */
export function ProductionTelemetryBoard({ isDark }: WidgetThemeProps) {
  const cardSurface = isDark
    ? "bg-[#160A30] border-white/15"
    : "bg-white border-[#0D0221]/14";
  const codeBox = isDark
    ? "bg-[#090218] text-[#E6F4F7] border-white/10"
    : "bg-[#0D0221] text-[#F5EDF0] border-[#0D0221]";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";

  const blocks = [
    {
      title: "1. Healthcheck (/api/v1/health)",
      accent: tealCls,
      code: `{
  "status": "ok",
  "zero_student_database": true,
  "llm_model": "claude-haiku-5-5",
  "rag_backend": "bm25",
  "total_chunks": 1881
}`,
    },
    {
      title: "2. Erro Estruturado (HTTP 422)",
      accent: warmCls,
      code: `{
  "status": 422,
  "x_trace_id": "798aaf375923",
  "code": "TEXT_TOO_SHORT",
  "detail": "Mínimo 50 caracteres"
}`,
    },
    {
      title: "3. Log Zero-PII & Fail-Closed",
      accent: tealCls,
      code: `{
  "logger": "iris.operational",
  "trace_id": "73c2798f4f29",
  "model": "deterministic-fallback",
  "pii_retained_in_log": false,
  "exported_pdf": "89819 bytes"
}`,
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {blocks.map((block) => (
        <div key={block.title} className={`rounded-2xl border p-4 space-y-2.5 ${cardSurface}`}>
          <h2 className={`text-sm sm:text-base font-extrabold ${block.accent}`}>{block.title}</h2>
          <pre
            className={`rounded-xl border p-3.5 font-mono text-xs sm:text-[13px] leading-relaxed overflow-x-auto ${codeBox}`}
          >
            <code>{block.code}</code>
          </pre>
        </div>
      ))}
    </div>
  );
}

/**
 * Slide 13 — Gráficos de barras nativos comparando Baselines × Íris (semântica de direção + teto 82%).
 */
export function BaselinesChartGrid({ isDark }: WidgetThemeProps) {
  const cardSurface = isDark
    ? "bg-[#160A30] border-white/15"
    : "bg-white border-[#0D0221]/14";
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/88" : "text-[#0D0221]/84";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const goodTextCls = isDark ? "text-[#7CE0AE]" : "text-[#1E5E42]";

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {BASELINE_BAR_METRICS.map((m) => {
        const isZeroWin = m.betterDirection === "lower" && m.irisPct === 0;
        return (
          <div key={m.id} className={`rounded-2xl border p-5 space-y-3 ${cardSurface}`}>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className={`text-base sm:text-lg font-extrabold ${titleCls}`}>{m.label}</h2>
              <span className={`font-mono text-xs ${tealCls}`}>{m.context}</span>
            </div>

            <div className="space-y-2.5">
              {/* Baseline */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className={bodyCls}>{m.baselineLabel}</span>
                  <span className={`font-mono font-bold ${bodyCls}`}>{m.baselineDisplay}</span>
                </div>
                <div
                  className={`relative h-3 rounded-full overflow-hidden ${
                    isDark ? "bg-white/12" : "bg-[#0D0221]/10"
                  }`}
                >
                  <div
                    className={`h-full rounded-full ${
                      m.betterDirection === "lower"
                        ? "bg-[#C9411F]"
                        : isDark
                          ? "bg-white/45"
                          : "bg-[#525866]"
                    }`}
                    style={{ width: `${m.baselinePct}%` }}
                  />
                  {m.ceilingPct !== undefined && (
                    <div
                      aria-hidden="true"
                      className={`absolute top-0 bottom-0 border-r-2 border-dashed ${
                        isDark ? "border-[#9FD0DE]" : "border-[#1D4E59]"
                      }`}
                      style={{ left: `${m.ceilingPct}%` }}
                    />
                  )}
                </div>
              </div>

              {/* Íris */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs sm:text-sm">
                  <span className={`font-bold ${titleCls}`}>{m.irisLabel}</span>
                  <span className={`font-mono font-extrabold ${goodTextCls}`}>
                    {m.irisDisplay}
                    {isZeroWin ? " (zero alucinação)" : ""}
                  </span>
                </div>
                <div
                  className={`relative h-3 rounded-full overflow-hidden ${
                    isDark ? "bg-white/12" : "bg-[#0D0221]/10"
                  }`}
                >
                  {m.irisPct > 0 && (
                    <div
                      className={`h-full rounded-full ${
                        isDark ? "bg-[#34D399]" : "bg-[#1E5E42]"
                      }`}
                      style={{ width: `${m.irisPct}%` }}
                    />
                  )}
                  {m.ceilingPct !== undefined && (
                    <div
                      aria-hidden="true"
                      className={`absolute top-0 bottom-0 border-r-2 border-dashed ${
                        isDark ? "border-[#9FD0DE]" : "border-[#1D4E59]"
                      }`}
                      style={{ left: `${m.ceilingPct}%` }}
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
              <p className={`font-semibold ${tealCls}`}>{m.note}</p>
              {m.ceilingLabel && (
                <span className={`font-mono text-xs ${bodyCls}`}>┆ {m.ceilingLabel}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
