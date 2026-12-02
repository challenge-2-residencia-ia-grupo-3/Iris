"use client";

import React, { useId, useState } from "react";
import {
  AlertCircle,
  BookOpenText,
  ChevronDown,
  ChevronUp,
  List,
  ListOrdered,
  Loader2,
  RefreshCw,
} from "lucide-react";
import {
  ProseStructure,
  StructuralNode,
  summarizeProseStructure,
} from "@/services/materialsApi";

interface ProseStructurePreviewProps {
  structure: ProseStructure | null;
  isLoading: boolean;
  error: string | null;
  onRefresh?: () => void;
}

const NODE_TYPE_META: Record<
  string,
  { label: string; badgeClass: string; textClass: string }
> = {
  title: {
    label: "Título",
    badgeClass:
      "bg-[#FCE8E3] text-[#8A2611] dark:bg-[#4A1C12] dark:text-[#FFD4C8]",
    textClass: "text-sm sm:text-base font-extrabold text-[#0D0221] dark:text-white",
  },
  subtitle: {
    label: "Subtítulo",
    badgeClass:
      "bg-[#E6F0F2] text-[#1F4650] dark:bg-[#1E3A44] dark:text-[#CDE8F0]",
    textClass: "text-sm font-bold text-[#0D0221] dark:text-[#F5EDF0]",
  },
  section: {
    label: "Seção",
    badgeClass:
      "bg-[#E6F0F2] text-[#1F4650] dark:bg-[#1E3A44] dark:text-[#CDE8F0]",
    textClass: "text-sm font-bold text-[#0D0221] dark:text-white",
  },
  subsection: {
    label: "Subseção",
    badgeClass:
      "bg-[#EDE9FE] text-[#4C1D95] dark:bg-[#2E1065] dark:text-[#DDD6FE]",
    textClass: "text-xs sm:text-sm font-bold text-[#0D0221] dark:text-[#F5EDF0]",
  },
  paragraph: {
    label: "Parágrafo",
    badgeClass:
      "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
    textClass: "text-xs sm:text-sm leading-relaxed text-[#0D0221]/90 dark:text-[#F5EDF0]/90",
  },
  list: {
    label: "Lista",
    badgeClass:
      "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200",
    textClass: "text-xs sm:text-sm text-[#0D0221]/90 dark:text-[#F5EDF0]/90",
  },
  unclassified: {
    label: "Trecho",
    badgeClass:
      "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
    textClass: "text-xs sm:text-sm text-[#0D0221]/85 dark:text-[#F5EDF0]/85",
  },
};

function StructuralNodeItem({
  node,
  depth = 0,
}: {
  node: StructuralNode;
  depth?: number;
}) {
  const meta = NODE_TYPE_META[node.element_type] ?? NODE_TYPE_META.unclassified;

  if (node.element_type === "list") {
    const isOrdered = node.metadata?.list_type === "ordered";
    const items =
      Array.isArray(node.children) && node.children.length > 0
        ? node.children
        : node.content
            .split("\n")
            .map((line, idx) => ({
              id: `${node.id}_line_${idx}`,
              element_type: "list_item",
              content: line.trim(),
              order: node.order + idx,
              children: [],
            }))
            .filter((item) => item.content.length > 0);

    const ListTag = isOrdered ? "ol" : "ul";

    return (
      <li
        data-node-type="list"
        className="rounded-xl border border-[#335C67]/15 dark:border-white/10 bg-[#FAFAFC] dark:bg-[#0D0221]/60 p-3 space-y-2"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${meta.badgeClass}`}
          >
            {isOrdered ? (
              <ListOrdered className="w-3 h-3" aria-hidden="true" />
            ) : (
              <List className="w-3 h-3" aria-hidden="true" />
            )}
            {isOrdered ? "Lista ordenada" : "Lista com marcadores"} ({items.length})
          </span>
        </div>
        <ListTag
          className={`space-y-1 pl-5 text-xs sm:text-sm text-[#0D0221]/90 dark:text-[#F5EDF0]/90 ${
            isOrdered ? "list-decimal" : "list-disc"
          }`}
        >
          {items.map((item) => (
            <li key={item.id} data-node-type="list_item" className="leading-relaxed">
              {item.content}
            </li>
          ))}
        </ListTag>
      </li>
    );
  }

  const hasChildren = Array.isArray(node.children) && node.children.length > 0;

  return (
    <li
      data-node-type={node.element_type}
      className={`space-y-2 ${
        depth > 0
          ? "pl-3 sm:pl-4 border-l-2 border-[#335C67]/25 dark:border-white/15"
          : ""
      }`}
    >
      <div className="rounded-xl border border-[#335C67]/15 dark:border-white/10 bg-[#FAFAFC] dark:bg-[#0D0221]/60 px-3 py-2.5 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold ${meta.badgeClass}`}
          >
            {meta.label}
          </span>
          {typeof node.level === "number" &&
            ["title", "subtitle", "section", "subsection"].includes(node.element_type) && (
              <span className="text-[11px] font-mono text-[#0D0221]/65 dark:text-white/65">
                Nível {node.level}
              </span>
            )}
        </div>
        <p className={`whitespace-pre-wrap break-words ${meta.textClass}`}>
          {node.content}
        </p>
      </div>

      {hasChildren && (
        <ul className="space-y-2">
          {node.children.map((child) => (
            <StructuralNodeItem key={child.id} node={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * Painel acessível de conferência da hierarquia estrutural (`ProseStructure`) de textos corridos
 * retornada por `POST /api/v1/materials/organize-prose` (História 1.1.4 / Issue #152).
 */
export function ProseStructurePreview({
  structure,
  isLoading,
  error,
  onRefresh,
}: ProseStructurePreviewProps) {
  const [expanded, setExpanded] = useState(true);
  const headingId = useId();
  const contentId = useId();

  const summary = summarizeProseStructure(structure);

  return (
    <section
      aria-labelledby={headingId}
      data-testid="prose-structure-preview"
      className="rounded-2xl border border-[#335C67]/25 dark:border-white/15 bg-[#F5EDF0]/55 dark:bg-white/5 p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpenText
            className="w-4 h-4 text-[#1F4650] dark:text-[#9fd0de] flex-shrink-0"
            aria-hidden="true"
          />
          <h3
            id={headingId}
            className="text-sm font-extrabold text-[#0D0221] dark:text-white"
          >
            Estrutura organizada do texto corrido
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              disabled={isLoading}
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg text-xs font-semibold bg-white dark:bg-[#160A30] border border-[#335C67]/25 dark:border-white/15 text-[#0D0221] dark:text-white hover:border-[#E35336] disabled:opacity-50 transition-colors"
            >
              {isLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Atualizar estrutura
            </button>
          )}
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={contentId}
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-3 py-2 min-h-[44px] rounded-lg text-xs font-semibold bg-white dark:bg-[#160A30] border border-[#335C67]/25 dark:border-white/15 text-[#0D0221] dark:text-white hover:border-[#335C67] transition-colors"
          >
            <span>{expanded ? "Recolher" : "Expandir"}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {isLoading && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl bg-white/80 dark:bg-[#160A30] border border-[#335C67]/15 dark:border-white/10 px-3 py-2.5 text-xs font-medium text-[#0D0221] dark:text-white"
        >
          <Loader2 className="w-4 h-4 animate-spin text-[#E35336]" aria-hidden="true" />
          <span>Organizando títulos, seções, parágrafos e listas...</span>
        </div>
      )}

      {error && !isLoading && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-300 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 text-xs text-red-950 dark:text-red-100"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-300 flex-shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </span>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="px-3 py-2 min-h-[44px] rounded-lg font-bold bg-white dark:bg-white/10 border border-red-300 dark:border-red-700 text-red-900 dark:text-red-100"
            >
              Tentar novamente
            </button>
          )}
        </div>
      )}

      {!isLoading && !error && structure && (
        <div id={contentId} hidden={!expanded} className="space-y-3">
          {/* Resumo quantitativo da hierarquia detectada */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {structure.title && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold bg-[#FCE8E3] text-[#8A2611] dark:bg-[#4A1C12] dark:text-[#FFD4C8]">
                Título: {structure.title}
              </span>
            )}
            <span className="inline-flex items-center px-2.5 py-1 rounded-full font-semibold bg-[#E6F0F2] text-[#1F4650] dark:bg-[#1E3A44] dark:text-[#CDE8F0]">
              {summary.totalElements} elemento{summary.totalElements === 1 ? "" : "s"}
            </span>
            {summary.sections > 0 && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full font-semibold bg-white dark:bg-[#160A30] border border-[#335C67]/20 dark:border-white/15 text-[#0D0221] dark:text-white">
                {summary.sections} seç{summary.sections === 1 ? "ão" : "ões"}
              </span>
            )}
            {summary.paragraphs > 0 && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full font-semibold bg-white dark:bg-[#160A30] border border-[#335C67]/20 dark:border-white/15 text-[#0D0221] dark:text-white">
                {summary.paragraphs} parágrafo{summary.paragraphs === 1 ? "" : "s"}
              </span>
            )}
            {summary.lists > 0 && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full font-semibold bg-white dark:bg-[#160A30] border border-[#335C67]/20 dark:border-white/15 text-[#0D0221] dark:text-white">
                {summary.lists} lista{summary.lists === 1 ? "" : "s"}
              </span>
            )}
            <span className="inline-flex items-center px-2.5 py-1 rounded-full font-mono text-[11px] font-semibold bg-white dark:bg-[#160A30] border border-[#335C67]/20 dark:border-white/15 text-[#0D0221]/80 dark:text-white/80">
              Profundidade máx.: {summary.maxDepth}
            </span>
          </div>

          {(!Array.isArray(structure.root_nodes) || structure.root_nodes.length === 0) ? (
            <p className="text-xs text-[#0D0221]/75 dark:text-white/75">
              Nenhum elemento estrutural identificado ainda.
            </p>
          ) : (
            <ul
              aria-label="Hierarquia estrutural do texto corrido"
              tabIndex={0}
              className="space-y-2.5 max-h-80 overflow-y-auto pr-1 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#335C67]"
            >
              {structure.root_nodes.map((node) => (
                <StructuralNodeItem key={node.id} node={node} depth={0} />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
