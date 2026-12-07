"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import {
  MULTI_AGENT_NODES,
  RAG_METRICS_DETAIL,
  RNF_VALIDATION_ROWS,
  SCAFFOLDING_DEMO_Q13,
  type AgentNodeSpec,
} from "./slidesData";

interface WidgetThemeProps {
  isDark: boolean;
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
 * Slide 4 — Simulador ao vivo dos 3 níveis de andaime cognitivo sobre Q13.
 */
export function ScaffoldingDemoWidget({ isDark }: WidgetThemeProps) {
  const [activeLevel, setActiveLevel] = useState<0 | 1 | 2 | 3>(2);
  const current =
    SCAFFOLDING_DEMO_Q13.variants.find((v) => v.level === activeLevel) ??
    SCAFFOLDING_DEMO_Q13.variants[0];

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
 * Slide 6 — Explorador interativo do pipeline sequencial de 4 agentes + laço Auditor ↔ Adaptador.
 */
export function MultiAgentExplorer({ isDark }: WidgetThemeProps) {
  const [selectedId, setSelectedId] = useState<AgentNodeSpec["id"]>("auditor");
  const active =
    MULTI_AGENT_NODES.find((node) => node.id === selectedId) ?? MULTI_AGENT_NODES[0];

  return (
    <div className="space-y-5">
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
                      : isDark
                        ? "text-[#9FD0DE]"
                        : "text-[#335C67]"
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
                    className={`w-4 h-4 ${
                      isSelected
                        ? "text-white"
                        : isDark
                          ? "text-[#F28C6B]"
                          : "text-[#C9411F]"
                    }`}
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
        className={`rounded-2xl border p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 ${
          isDark
            ? "bg-[#160A30] border-white/14"
            : "bg-white border-[#0D0221]/12"
        }`}
      >
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              className={`text-xl sm:text-2xl font-extrabold ${
                isDark ? "text-white" : "text-[#0D0221]"
              }`}
            >
              {active.name}
            </h2>
            <span
              className={`font-mono text-sm font-semibold ${
                isDark ? "text-[#9FD0DE]" : "text-[#335C67]"
              }`}
            >
              {active.module}
            </span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm sm:text-base leading-relaxed">
            <div
              className={`rounded-xl p-4 ${
                isDark ? "bg-white/6" : "bg-[#F5EDF0]/65"
              }`}
            >
              <dt
                className={`font-bold mb-1 ${
                  isDark ? "text-[#9FD0DE]" : "text-[#335C67]"
                }`}
              >
                Entradas
              </dt>
              <dd className={isDark ? "text-[#F5EDF0]/88" : "text-[#0D0221]/85"}>
                {active.inputs}
              </dd>
            </div>
            <div
              className={`rounded-xl p-4 ${
                isDark ? "bg-white/6" : "bg-[#F5EDF0]/65"
              }`}
            >
              <dt
                className={`font-bold mb-1 ${
                  isDark ? "text-[#9FD0DE]" : "text-[#335C67]"
                }`}
              >
                Contrato Pydantic
              </dt>
              <dd className={isDark ? "text-[#F5EDF0]/88" : "text-[#0D0221]/85"}>
                {active.outputs}
              </dd>
            </div>
          </dl>
        </div>

        <div
          className={`lg:col-span-5 lg:border-l lg:pl-6 flex flex-col justify-between gap-4 ${
            isDark ? "lg:border-white/12" : "lg:border-[#0D0221]/10"
          }`}
        >
          <div>
            <p
              className={`text-sm sm:text-base font-bold mb-1.5 ${
                isDark ? "text-[#F28C6B]" : "text-[#C9411F]"
              }`}
            >
              Guardrail determinístico
            </p>
            <p
              className={`text-sm sm:text-base leading-relaxed ${
                isDark ? "text-[#F5EDF0]/88" : "text-[#0D0221]/85"
              }`}
            >
              {active.guardrail}
            </p>
          </div>
          <div
            className={`rounded-lg px-4 py-3 font-mono text-xs sm:text-sm leading-relaxed ${
              isDark
                ? "bg-black/45 text-[#9FD0DE]"
                : "bg-[#0D0221] text-[#F5EDF0]"
            }`}
          >
            {active.traceExample}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 8 — Painel interativo de métricas RAG, âncora humana e orçamento RNF-07/08.
 */
export function ValidationMetricsPanel({ isDark }: WidgetThemeProps) {
  const [tab, setTab] = useState<"resumo" | "rag" | "gargalos">("rag");

  const cardSurface = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/12";

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Detalhamento da validação de IA"
        className="inline-flex flex-wrap gap-2"
      >
        {[
          { id: "rag" as const, label: "Qualidade RAG & Juízes (#108)" },
          { id: "resumo" as const, label: "Quadro RNF-04 a RNF-08" },
          { id: "gargalos" as const, label: "Latência & Tokens (RNF-07/08)" },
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

      {tab === "rag" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className={`lg:col-span-7 rounded-2xl border p-6 space-y-5 ${cardSurface}`}>
            <div>
              <h2
                className={`text-base sm:text-lg font-extrabold mb-2.5 ${
                  isDark ? "text-white" : "text-[#0D0221]"
                }`}
              >
                Fidelidade por frase (meta ≥ 0,90)
              </h2>
              <table className="w-full text-sm sm:text-base text-left border-collapse">
                <thead>
                  <tr
                    className={`border-b ${
                      isDark
                        ? "border-white/14 text-[#9FD0DE]"
                        : "border-[#0D0221]/12 text-[#335C67]"
                    }`}
                  >
                    <th className="py-2 font-bold">Gerador</th>
                    <th className="py-2 font-bold text-right">Média</th>
                    <th className="py-2 font-bold text-right">IC 95%</th>
                    <th className="py-2 font-bold text-right">Leitura</th>
                  </tr>
                </thead>
                <tbody
                  className={`divide-y font-mono tabular-nums ${
                    isDark ? "divide-white/10" : "divide-[#0D0221]/8"
                  }`}
                >
                  {RAG_METRICS_DETAIL.faithfulness.map((row) => (
                    <tr key={row.model}>
                      <td
                        className={`py-2.5 font-sans font-semibold ${
                          isDark ? "text-white" : "text-[#0D0221]"
                        }`}
                      >
                        {row.model}
                      </td>
                      <td
                        className={`py-2.5 text-right font-bold ${
                          isDark ? "text-white" : "text-[#0D0221]"
                        }`}
                      >
                        {row.mean}
                      </td>
                      <td
                        className={`py-2.5 text-right ${
                          isDark ? "text-[#F5EDF0]/75" : "text-[#0D0221]/75"
                        }`}
                      >
                        {row.ci}
                      </td>
                      <td
                        className={`py-2.5 font-sans text-right font-semibold ${
                          isDark ? "text-[#9FD0DE]" : "text-[#335C67]"
                        }`}
                      >
                        {row.reading}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <h2
                className={`text-base sm:text-lg font-extrabold mb-2.5 ${
                  isDark ? "text-white" : "text-[#0D0221]"
                }`}
              >
                Precisão de contexto (teto no gabarito = 0,821)
              </h2>
              <table className="w-full text-sm sm:text-base text-left border-collapse">
                <thead>
                  <tr
                    className={`border-b ${
                      isDark
                        ? "border-white/14 text-[#9FD0DE]"
                        : "border-[#0D0221]/12 text-[#335C67]"
                    }`}
                  >
                    <th className="py-2 font-bold">Recuperador</th>
                    <th className="py-2 font-bold text-right">Precisão</th>
                    <th className="py-2 font-bold text-right">IC 95%</th>
                  </tr>
                </thead>
                <tbody
                  className={`divide-y font-mono tabular-nums ${
                    isDark ? "divide-white/10" : "divide-[#0D0221]/8"
                  }`}
                >
                  {RAG_METRICS_DETAIL.contextPrecision.map((row) => (
                    <tr key={row.method}>
                      <td
                        className={`py-2.5 font-sans font-semibold ${
                          isDark ? "text-white" : "text-[#0D0221]"
                        }`}
                      >
                        {row.method}
                      </td>
                      <td
                        className={`py-2.5 text-right font-bold ${
                          isDark ? "text-white" : "text-[#0D0221]"
                        }`}
                      >
                        {row.score}
                      </td>
                      <td
                        className={`py-2.5 text-right ${
                          isDark ? "text-[#F5EDF0]/75" : "text-[#0D0221]/75"
                        }`}
                      >
                        {row.ci}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p
                className={`text-xs sm:text-sm mt-2.5 ${
                  isDark ? "text-[#F5EDF0]/78" : "text-[#0D0221]/75"
                }`}
              >
                Answer Relevancy (Haiku, 20 trechos):{" "}
                <span className="font-mono font-bold">0,678</span> — recusas corretas fora da base derrubam a média do RAGAS (0,73–0,77 nas respondidas).
              </p>
            </div>
          </div>

          <div
            className={`lg:col-span-5 rounded-2xl p-6 flex flex-col justify-between gap-5 border ${
              isDark
                ? "bg-[#160A30] border-white/14 text-[#F5EDF0]"
                : "bg-[#0D0221] border-[#0D0221] text-[#F5EDF0]"
            }`}
          >
            <div className="space-y-2.5">
              <h2 className="text-xl font-extrabold text-white">
                Âncora de concordância humana (#108)
              </h2>
              <p className="text-sm sm:text-base text-[#F5EDF0]/82 leading-relaxed">
                Amostra calibrada com avaliação às cegas por pessoa para testar se as notas de juízes LLM são confiáveis isoladamente.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
              <div className="rounded-xl bg-white/8 p-4">
                <p className="text-xs sm:text-sm font-sans text-[#F5EDF0]/75">Frases rotuladas</p>
                <p className="text-xl sm:text-2xl font-extrabold text-white mt-1">
                  {RAG_METRICS_DETAIL.humanAnchor.labeled}
                </p>
              </div>
              <div className="rounded-xl bg-white/8 p-4">
                <p className="text-xs sm:text-sm font-sans text-[#F5EDF0]/75">Cohen&apos;s Kappa</p>
                <p className="text-xl sm:text-2xl font-extrabold text-[#F28C6B] mt-1">
                  {RAG_METRICS_DETAIL.humanAnchor.kappaRange}
                </p>
              </div>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-[#F5EDF0]/88 border-t border-white/12 pt-4">
              {RAG_METRICS_DETAIL.humanAnchor.conclusion}
            </p>
          </div>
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
                <th className="px-4 py-3 font-bold">Leitura transparente</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y ${
                isDark ? "divide-white/10" : "divide-[#0D0221]/10"
              }`}
            >
              {RNF_VALIDATION_ROWS.map((row) => (
                <tr key={row.code}>
                  <td
                    className={`px-4 py-3 font-mono font-bold whitespace-nowrap ${
                      isDark ? "text-white" : "text-[#0D0221]"
                    }`}
                  >
                    {row.code}
                  </td>
                  <td
                    className={`px-4 py-3 whitespace-nowrap ${
                      isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/85"
                    }`}
                  >
                    {row.target}
                  </td>
                  <td
                    className={`px-4 py-3 font-mono font-semibold whitespace-nowrap ${
                      isDark ? "text-white" : "text-[#0D0221]"
                    }`}
                  >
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
                      <span
                        className={`inline-flex items-center gap-1.5 font-bold ${
                          isDark ? "text-[#F28C6B]" : "text-[#B33717]"
                        }`}
                      >
                        <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                        Não conforme
                      </span>
                    )}
                  </td>
                  <td
                    className={`px-4 py-3 leading-snug ${
                      isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/85"
                    }`}
                  >
                    {row.honestNote}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "gargalos" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className={`rounded-2xl border p-6 space-y-4 ${cardSurface}`}>
            <h2
              className={`text-base sm:text-lg font-extrabold ${
                isDark ? "text-white" : "text-[#0D0221]"
              }`}
            >
              RNF-08 — Distribuição de tokens por agente (5 questões, Ollama)
            </h2>
            <p
              className={`text-sm sm:text-base ${
                isDark ? "text-[#F5EDF0]/82" : "text-[#0D0221]/80"
              }`}
            >
              Limite alvo: <span className="font-mono font-bold">8.000</span> tokens. Total medido:{" "}
              <span
                className={`font-mono font-bold ${
                  isDark ? "text-[#F28C6B]" : "text-[#B33717]"
                }`}
              >
                ~31.700
              </span>{" "}
              tokens.
            </p>
            <div className="space-y-3 pt-1">
              {[
                { name: "Estrategista RAG", tokens: 19831, pct: 63, highlight: true },
                { name: "Auditor de Integridade", tokens: 6709, pct: 21, highlight: false },
                { name: "Extrator Curricular", tokens: 5178, pct: 16, highlight: false },
                { name: "Adaptador (reserva determinística)", tokens: 0, pct: 1, highlight: false },
              ].map((item) => (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span
                      className={`font-semibold ${
                        isDark ? "text-white" : "text-[#0D0221]"
                      }`}
                    >
                      {item.name}
                    </span>
                    <span
                      className={`font-mono tabular-nums ${
                        isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/85"
                      }`}
                    >
                      {item.tokens.toLocaleString("pt-BR")} tokens
                    </span>
                  </div>
                  <div
                    className={`h-2.5 rounded-full overflow-hidden ${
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
          </div>

          <div
            className={`rounded-2xl border p-6 flex flex-col justify-between gap-4 ${cardSurface}`}
          >
            <div className="space-y-2.5">
              <h2
                className={`text-base sm:text-lg font-extrabold ${
                  isDark ? "text-white" : "text-[#0D0221]"
                }`}
              >
                RNF-07 — Latência local vs. caminho de otimização
              </h2>
              <p
                className={`text-sm sm:text-base leading-relaxed ${
                  isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/85"
                }`}
              >
                No modelo local <span className="font-mono">llama3.1:8b</span>, o p95 para 5 questões ficou em{" "}
                <span className="font-mono font-bold">236,9 s</span> (N1),{" "}
                <span className="font-mono font-bold">241,6 s</span> (N2) e{" "}
                <span className="font-mono font-bold">463,8 s</span> (N3).
              </p>
            </div>
            <div
              className={`rounded-xl p-4 text-sm sm:text-base space-y-2 ${
                isDark
                  ? "bg-white/6 text-[#F5EDF0]"
                  : "bg-[#F5EDF0] text-[#0D0221]"
              }`}
            >
              <p
                className={`font-extrabold ${
                  isDark ? "text-[#9FD0DE]" : "text-[#335C67]"
                }`}
              >
                Plano concreto de evolução pós-MVP
              </p>
              <p>1. Comprimir contexto do Estrategista RAG (redução direta de ~60% dos tokens).</p>
              <p>2. Executar benchmark oficial de latência na API Claude Haiku 5.5 (esforço low).</p>
              <p>3. Ampliar calibração humana (#108) com especialistas AEE em sala de aula.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
