"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  Accessibility,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Contrast,
  Eye,
  Info,
  Keyboard,
  Palette,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import {
  type ColorVisionMode,
  type FontSizePercent,
  type LineHeightScale,
  type ReducedMotionPreference,
  type SpacingScale,
  type ThemePreference,
  type UiScalePercent,
  useAccessibility,
} from "@/contexts/AccessibilityContext";

type CenterTabId = "temas" | "daltonismo" | "dislexia" | "baixa-visao" | "movimento";

const TABS: Array<{
  id: CenterTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "temas", label: "Temas e Contraste", icon: Contrast },
  { id: "daltonismo", label: "Daltonismo", icon: Palette },
  { id: "dislexia", label: "Leitura e Dislexia", icon: BookOpen },
  { id: "baixa-visao", label: "Baixa Visão", icon: Eye },
  { id: "movimento", label: "Movimento e Teclado", icon: Keyboard },
];

const COLOR_VISION_OPTIONS: Array<{
  id: ColorVisionMode;
  label: string;
  description: string;
  swatches: [string, string, string];
}> = [
  {
    id: "default",
    label: "Padrão Íris",
    description: "Paleta institucional original (roxo profundo, azul petróleo e coral).",
    swatches: ["#0D0221", "#335C67", "#C9411F"],
  },
  {
    id: "protanopia",
    label: "Protanopia",
    description: "Prioriza azul e âmbar de alto contraste, evitando confusão entre vermelho e verde.",
    swatches: ["#005A9C", "#D97706", "#335C67"],
  },
  {
    id: "deuteranopia",
    label: "Deuteranopia",
    description: "Substitui sinais verde/vermelho por azul royal e dourado escuro com ícones.",
    swatches: ["#1D4ED8", "#B45309", "#0369A1"],
  },
  {
    id: "tritanopia",
    label: "Tritanopia",
    description: "Diferencia alertas e ações com carmesim e petróleo escuro, evitando confusão azul/amarelo.",
    swatches: ["#BE123C", "#0F766E", "#4C1D95"],
  },
];

const FONT_SIZE_OPTIONS: FontSizePercent[] = [100, 112, 125, 137, 150];
const UI_SCALE_OPTIONS: UiScalePercent[] = [100, 110, 125];

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
  ].join(", ");

  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.hasAttribute("hidden") && el.getAttribute("aria-hidden") !== "true"
  );
}

/**
 * Central de Acessibilidade da Íris.
 * Disponibiliza controles transversais (temas, alto contraste independente, daltonismo,
 * leitura para dislexia, baixa visão, movimento reduzido e orientação de teclado)
 * com pré-visualização imediata e total conformidade com WCAG 2.1 / 2.2 AA.
 */
export function AccessibilityCenter() {
  const {
    preferences,
    effectiveDarkMode,
    effectiveReducedMotion,
    osDarkMode,
    osReducedMotion,
    activeCustomizationsCount,
    isOpen,
    announcement,
    closeCenter,
    updatePreference,
    resetPreferences,
  } = useAccessibility();

  const [activeTab, setActiveTab] = useState<CenterTabId>("temas");
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const tabButtonRefs = useRef<Record<CenterTabId, HTMLButtonElement | null>>({
    temas: null,
    daltonismo: null,
    dislexia: null,
    "baixa-visao": null,
    movimento: null,
  });

  const titleId = useId();
  const descId = useId();

  // Move foco para o botão de fechar ao abrir e configura Escape + focus trap
  useEffect(() => {
    if (!isOpen) return;

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeCenter();
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusables = getFocusableElements(dialogRef.current);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const current = document.activeElement;

        if (event.shiftKey) {
          if (current === first || !dialogRef.current.contains(current)) {
            event.preventDefault();
            last.focus();
          }
        } else if (current === last || !dialogRef.current.contains(current)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeCenter]);

  if (!isOpen) {
    return null;
  }

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx = idx;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = (idx + 1) % TABS.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = (idx - 1 + TABS.length) % TABS.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = TABS.length - 1;
    } else {
      return;
    }
    e.preventDefault();
    const nextTab = TABS[nextIdx];
    setActiveTab(nextTab.id);
    tabButtonRefs.current[nextTab.id]?.focus();
  };

  return (
    <div
      className="print:hidden fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0D0221]/70 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          closeCenter();
        }
      }}
    >
      <div
        ref={dialogRef}
        id="iris-accessibility-center"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="hc-surface relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#335C67]/30 bg-white text-[#0D0221] shadow-2xl dark:border-white/20 dark:bg-[#14072E] dark:text-[#F5EDF0]"
      >
        {/* Cabeçalho do diálogo */}
        <div className="flex items-start justify-between gap-4 border-b border-[#335C67]/20 bg-[#0D0221] px-5 py-4 text-white dark:border-white/15">
          <div className="flex items-start gap-3 min-w-0">
            <span className="mt-0.5 inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#C9411F] text-white">
              <Accessibility className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-extrabold tracking-tight text-white">
                Central de Acessibilidade da Íris
              </h2>
              <p id={descId} className="mt-0.5 text-xs text-white/80">
                Ajuste aparência, leitura, contraste e movimento para toda a plataforma sem alterar o conteúdo pedagógico dos materiais.
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeCenter}
            aria-label="Fechar Central de Acessibilidade"
            className="inline-flex min-h-[44px] min-w-[44px] flex-shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white hover:bg-white/20 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Barra de categorias (Tabs acessíveis) */}
        <div
          role="tablist"
          aria-label="Categorias de acessibilidade"
          className="flex gap-1.5 overflow-x-auto border-b border-[#335C67]/20 bg-[#F5EDF0] px-4 py-2.5 dark:border-white/15 dark:bg-[#0D0221]"
        >
          {TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabButtonRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                id={`a11y-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`a11y-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`inline-flex min-h-[44px] flex-shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                  selected
                    ? "bg-[#C9411F] text-white shadow-sm"
                    : "bg-white/85 text-[#0D0221] hover:bg-white border border-[#335C67]/20 dark:bg-[#160A30] dark:text-[#F5EDF0] dark:border-white/15 dark:hover:bg-white/10"
                }`}
              >
                <Icon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Corpo rolável com controles da aba ativa + Pré-visualização */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* ABA 1: TEMAS E CONTRASTE */}
          {activeTab === "temas" && (
            <div
              role="tabpanel"
              id="a11y-panel-temas"
              aria-labelledby="a11y-tab-temas"
              tabIndex={0}
              className="space-y-5"
            >
              <div>
                <h3 className="text-sm font-extrabold text-[#0D0221] dark:text-white">
                  Tema de cores da interface
                </h3>
                <p className="mt-1 text-xs text-[#0D0221]/80 dark:text-white/80">
                  Escolha entre o tema claro, o tema escuro ou acompanhe automaticamente o sistema operacional (atual do sistema:{" "}
                  <span className="font-semibold">{osDarkMode ? "Escuro" : "Claro"}</span>).
                </p>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="group" aria-label="Escolha de tema">
                  {(
                    [
                      { id: "system", title: "Seguir sistema", desc: "Adapta ao sistema operacional" },
                      { id: "light", title: "Tema claro", desc: "Fundo claro e alto conforto diurno" },
                      { id: "dark", title: "Tema escuro", desc: "Roxo profundo para baixa luminosidade" },
                    ] as Array<{ id: ThemePreference; title: string; desc: string }>
                  ).map((opt) => {
                    const active = preferences.theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          updatePreference("theme", opt.id, `Tema alterado para ${opt.title}.`)
                        }
                        className={`min-h-[44px] rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? "border-[#C9411F] bg-[#C9411F]/10 text-[#0D0221] dark:bg-[#C9411F]/25 dark:text-white"
                            : "border-[#335C67]/25 bg-[#F5EDF0]/60 text-[#0D0221] hover:bg-[#F5EDF0] dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
                        }`}
                      >
                        <span className="flex items-center justify-between text-xs font-extrabold">
                          <span>{opt.title}</span>
                          {active && <CheckCircle2 className="h-4 w-4 text-[#C9411F] dark:text-[#FF8A70]" aria-hidden="true" />}
                        </span>
                        <span className="mt-1 block text-[11px] opacity-85">{opt.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-[#335C67]/25 bg-[#F5EDF0]/60 p-4 dark:border-white/15 dark:bg-white/5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-[#0D0221] dark:text-white">
                      Alto contraste independente
                    </p>
                    <p className="mt-0.5 text-xs text-[#0D0221]/80 dark:text-white/80">
                      Reforça bordas, links, foco e contraste máximo mantendo sua escolha entre tema{" "}
                      <span className="font-semibold">{effectiveDarkMode ? "escuro" : "claro"}</span>.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferences.highContrast}
                    aria-label="Ativar modo de alto contraste"
                    onClick={() =>
                      updatePreference(
                        "highContrast",
                        !preferences.highContrast,
                        !preferences.highContrast
                          ? "Alto contraste ativado."
                          : "Alto contraste desativado."
                      )
                    }
                    className={`inline-flex min-h-[44px] min-w-[112px] items-center justify-center gap-2 rounded-xl border px-4 text-xs font-bold transition-colors ${
                      preferences.highContrast
                        ? "border-[#0D0221] bg-[#0D0221] text-white dark:border-white dark:bg-white dark:text-[#0D0221]"
                        : "border-[#335C67]/30 bg-white text-[#0D0221] hover:bg-[#F5EDF0] dark:border-white/25 dark:bg-[#160A30] dark:text-white"
                    }`}
                  >
                    <Contrast className="h-4 w-4" aria-hidden="true" />
                    <span>{preferences.highContrast ? "Ativado" : "Desativado"}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ABA 2: DALTONISMO */}
          {activeTab === "daltonismo" && (
            <div
              role="tabpanel"
              id="a11y-panel-daltonismo"
              aria-labelledby="a11y-tab-daltonismo"
              tabIndex={0}
              className="space-y-4"
            >
              <div>
                <h3 className="text-sm font-extrabold text-[#0D0221] dark:text-white">
                  Paleta acessível para daltonismo
                </h3>
                <p className="mt-1 text-xs text-[#0D0221]/80 dark:text-white/80">
                  Ajusta cores de botões, foco, alertas e indicadores da interface sem aplicar filtros sobre imagens, gráficos ou documentos enviados por você.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label="Paletas para daltonismo">
                {COLOR_VISION_OPTIONS.map((opt) => {
                  const active = preferences.colorVision === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        updatePreference("colorVision", opt.id, `Paleta alterada para ${opt.label}.`)
                      }
                      className={`min-h-[44px] rounded-xl border p-3.5 text-left transition-colors ${
                        active
                          ? "border-[#C9411F] bg-[#C9411F]/10 text-[#0D0221] dark:bg-[#C9411F]/25 dark:text-white"
                          : "border-[#335C67]/25 bg-[#F5EDF0]/60 text-[#0D0221] hover:bg-[#F5EDF0] dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold">{opt.label}</span>
                        <span className="flex items-center gap-1" aria-hidden="true">
                          {opt.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="inline-block h-3.5 w-3.5 rounded-full border border-black/20 dark:border-white/30"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] opacity-85">{opt.description}</p>
                    </button>
                  );
                })}
              </div>

              <p
                role="note"
                className="flex items-start gap-2 rounded-xl border border-[#335C67]/25 bg-[#335C67]/10 p-3 text-xs text-[#0D0221] dark:border-white/15 dark:bg-white/5 dark:text-white"
              >
                <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#335C67] dark:text-[#9fd0de]" aria-hidden="true" />
                <span>
                  Todos os estados críticos da Íris combinam cor, ícone e texto explícito para nunca depender apenas de percepção cromática.
                </span>
              </p>
            </div>
          )}

          {/* ABA 3: LEITURA E DISLEXIA */}
          {activeTab === "dislexia" && (
            <div
              role="tabpanel"
              id="a11y-panel-dislexia"
              aria-labelledby="a11y-tab-dislexia"
              tabIndex={0}
              className="space-y-5"
            >
              <div className="rounded-xl border border-[#335C67]/25 bg-[#F5EDF0]/60 p-4 dark:border-white/15 dark:bg-white/5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-[#0D0221] dark:text-white">
                      Fonte amigável à dislexia (Atkinson Hyperlegible / Lexend)
                    </p>
                    <p className="mt-0.5 text-xs text-[#0D0221]/80 dark:text-white/80">
                      Alternativa opcional com maior distinção entre caracteres semelhantes, aplicada à interface e à visualização dos materiais adaptados.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferences.dyslexiaFriendly}
                    aria-label="Ativar fonte amigável à dislexia"
                    onClick={() =>
                      updatePreference(
                        "dyslexiaFriendly",
                        !preferences.dyslexiaFriendly,
                        !preferences.dyslexiaFriendly
                          ? "Fonte amigável à dislexia ativada."
                          : "Fonte padrão restaurada."
                      )
                    }
                    className={`inline-flex min-h-[44px] min-w-[112px] items-center justify-center rounded-xl border px-4 text-xs font-bold transition-colors ${
                      preferences.dyslexiaFriendly
                        ? "border-[#C9411F] bg-[#C9411F] text-white"
                        : "border-[#335C67]/30 bg-white text-[#0D0221] hover:bg-[#F5EDF0] dark:border-white/25 dark:bg-[#160A30] dark:text-white"
                    }`}
                  >
                    {preferences.dyslexiaFriendly ? "Ativada" : "Desativada"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#335C67] dark:text-[#9fd0de]">
                    Tamanho da fonte
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Tamanho da fonte">
                    {FONT_SIZE_OPTIONS.map((size) => (
                      <button
                        key={size}
                        type="button"
                        aria-pressed={preferences.fontSize === size}
                        onClick={() =>
                          updatePreference("fontSize", size, `Tamanho da fonte ajustado para ${size}%.`)
                        }
                        className={`min-h-[44px] min-w-[52px] rounded-lg border px-2.5 text-xs font-bold ${
                          preferences.fontSize === size
                            ? "border-[#C9411F] bg-[#C9411F] text-white"
                            : "border-[#335C67]/25 bg-white text-[#0D0221] dark:border-white/20 dark:bg-[#160A30] dark:text-white"
                        }`}
                      >
                        {size}%
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#335C67] dark:text-[#9fd0de]">
                    Altura de linha
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Altura de linha">
                    {(
                      [
                        { id: "normal", label: "Padrão (1.5)" },
                        { id: "relaxed", label: "Ampla (1.75)" },
                        { id: "loose", label: "Máxima (2.0)" },
                      ] as Array<{ id: LineHeightScale; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={preferences.lineHeight === opt.id}
                        onClick={() =>
                          updatePreference("lineHeight", opt.id, `Altura de linha: ${opt.label}.`)
                        }
                        className={`min-h-[44px] rounded-lg border px-3 text-xs font-bold ${
                          preferences.lineHeight === opt.id
                            ? "border-[#C9411F] bg-[#C9411F] text-white"
                            : "border-[#335C67]/25 bg-white text-[#0D0221] dark:border-white/20 dark:bg-[#160A30] dark:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#335C67] dark:text-[#9fd0de]">
                    Espaçamento entre letras
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Espaçamento entre letras">
                    {(
                      [
                        { id: "normal", label: "Normal" },
                        { id: "wide", label: "Amplo" },
                        { id: "wider", label: "Máximo" },
                      ] as Array<{ id: SpacingScale; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={preferences.letterSpacing === opt.id}
                        onClick={() =>
                          updatePreference(
                            "letterSpacing",
                            opt.id,
                            `Espaçamento entre letras: ${opt.label}.`
                          )
                        }
                        className={`min-h-[44px] rounded-lg border px-3 text-xs font-bold ${
                          preferences.letterSpacing === opt.id
                            ? "border-[#C9411F] bg-[#C9411F] text-white"
                            : "border-[#335C67]/25 bg-white text-[#0D0221] dark:border-white/20 dark:bg-[#160A30] dark:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wide text-[#335C67] dark:text-[#9fd0de]">
                    Espaçamento entre palavras
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Espaçamento entre palavras">
                    {(
                      [
                        { id: "normal", label: "Normal" },
                        { id: "wide", label: "Amplo" },
                        { id: "wider", label: "Máximo" },
                      ] as Array<{ id: SpacingScale; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={preferences.wordSpacing === opt.id}
                        onClick={() =>
                          updatePreference(
                            "wordSpacing",
                            opt.id,
                            `Espaçamento entre palavras: ${opt.label}.`
                          )
                        }
                        className={`min-h-[44px] rounded-lg border px-3 text-xs font-bold ${
                          preferences.wordSpacing === opt.id
                            ? "border-[#C9411F] bg-[#C9411F] text-white"
                            : "border-[#335C67]/25 bg-white text-[#0D0221] dark:border-white/20 dark:bg-[#160A30] dark:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-extrabold uppercase tracking-wide text-[#335C67] dark:text-[#9fd0de]">
                  Largura de coluna para leitura de materiais
                </p>
                <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Largura de leitura">
                  <button
                    type="button"
                    aria-pressed={preferences.readingWidth === "default"}
                    onClick={() =>
                      updatePreference("readingWidth", "default", "Largura padrão de leitura selecionada.")
                    }
                    className={`min-h-[44px] rounded-lg border px-3.5 text-xs font-bold ${
                      preferences.readingWidth === "default"
                        ? "border-[#C9411F] bg-[#C9411F] text-white"
                        : "border-[#335C67]/25 bg-white text-[#0D0221] dark:border-white/20 dark:bg-[#160A30] dark:text-white"
                    }`}
                  >
                    Largura completa do cartão
                  </button>
                  <button
                    type="button"
                    aria-pressed={preferences.readingWidth === "comfortable"}
                    onClick={() =>
                      updatePreference(
                        "readingWidth",
                        "comfortable",
                        "Largura confortável de 68 caracteres ativada."
                      )
                    }
                    className={`min-h-[44px] rounded-lg border px-3.5 text-xs font-bold ${
                      preferences.readingWidth === "comfortable"
                        ? "border-[#C9411F] bg-[#C9411F] text-white"
                        : "border-[#335C67]/25 bg-white text-[#0D0221] dark:border-white/20 dark:bg-[#160A30] dark:text-white"
                    }`}
                  >
                    Confortável (até 68 caracteres)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ABA 4: BAIXA VISÃO */}
          {activeTab === "baixa-visao" && (
            <div
              role="tabpanel"
              id="a11y-panel-baixa-visao"
              aria-labelledby="a11y-tab-baixa-visao"
              tabIndex={0}
              className="space-y-5"
            >
              <div>
                <h3 className="text-sm font-extrabold text-[#0D0221] dark:text-white">
                  Escala proporcional da interface
                </h3>
                <p className="mt-1 text-xs text-[#0D0221]/80 dark:text-white/80">
                  Amplia controles, rótulos e textos de forma fluida, combinável com o tamanho de fonte e compatível com zoom do navegador até 200%.
                </p>
                <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Escala da interface">
                  {UI_SCALE_OPTIONS.map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      aria-pressed={preferences.uiScale === scale}
                      onClick={() =>
                        updatePreference("uiScale", scale, `Escala da interface ajustada para ${scale}%.`)
                      }
                      className={`min-h-[44px] min-w-[78px] rounded-xl border px-3.5 text-xs font-bold ${
                        preferences.uiScale === scale
                          ? "border-[#C9411F] bg-[#C9411F] text-white"
                          : "border-[#335C67]/25 bg-white text-[#0D0221] dark:border-white/20 dark:bg-[#160A30] dark:text-white"
                      }`}
                    >
                      {scale}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#335C67]/25 bg-[#F5EDF0]/60 p-4 dark:border-white/15 dark:bg-white/5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-[#0D0221] dark:text-white">
                      Reforço visual de bordas, botões e links
                    </p>
                    <p className="mt-0.5 text-xs text-[#0D0221]/80 dark:text-white/80">
                      Sublinha todos os links de navegação e destaca contornos de campos e botões para identificação rápida.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferences.enhancedCues}
                    aria-label="Ativar reforço visual de bordas e links"
                    onClick={() =>
                      updatePreference(
                        "enhancedCues",
                        !preferences.enhancedCues,
                        !preferences.enhancedCues
                          ? "Reforço visual de bordas e links ativado."
                          : "Reforço visual desativado."
                      )
                    }
                    className={`inline-flex min-h-[44px] min-w-[112px] items-center justify-center rounded-xl border px-4 text-xs font-bold transition-colors ${
                      preferences.enhancedCues
                        ? "border-[#C9411F] bg-[#C9411F] text-white"
                        : "border-[#335C67]/30 bg-white text-[#0D0221] hover:bg-[#F5EDF0] dark:border-white/25 dark:bg-[#160A30] dark:text-white"
                    }`}
                  >
                    {preferences.enhancedCues ? "Ativado" : "Desativado"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ABA 5: MOVIMENTO E TECLADO */}
          {activeTab === "movimento" && (
            <div
              role="tabpanel"
              id="a11y-panel-movimento"
              aria-labelledby="a11y-tab-movimento"
              tabIndex={0}
              className="space-y-5"
            >
              <div>
                <h3 className="text-sm font-extrabold text-[#0D0221] dark:text-white">
                  Redução de movimento e animações
                </h3>
                <p className="mt-1 text-xs text-[#0D0221]/80 dark:text-white/80">
                  Controla a abertura da Íris, transições de tela e efeitos visuais mantendo todos os avisos e estados funcionais (preferência do sistema:{" "}
                  <span className="font-semibold">{osReducedMotion ? "Reduzido" : "Normal"}</span>).
                </p>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="group" aria-label="Preferência de movimento">
                  {(
                    [
                      { id: "system", title: "Seguir sistema", desc: "Respeita prefers-reduced-motion" },
                      { id: "reduce", title: "Reduzir movimento", desc: "Remove transições e animações não essenciais" },
                      { id: "normal", title: "Movimento normal", desc: "Mantém transições suaves da interface" },
                    ] as Array<{ id: ReducedMotionPreference; title: string; desc: string }>
                  ).map((opt) => {
                    const active = preferences.reducedMotion === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          updatePreference(
                            "reducedMotion",
                            opt.id,
                            `Preferência de movimento alterada para ${opt.title}.`
                          )
                        }
                        className={`min-h-[44px] rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? "border-[#C9411F] bg-[#C9411F]/10 text-[#0D0221] dark:bg-[#C9411F]/25 dark:text-white"
                            : "border-[#335C67]/25 bg-[#F5EDF0]/60 text-[#0D0221] hover:bg-[#F5EDF0] dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
                        }`}
                      >
                        <span className="flex items-center justify-between text-xs font-extrabold">
                          <span>{opt.title}</span>
                          {active && <CheckCircle2 className="h-4 w-4 text-[#C9411F] dark:text-[#FF8A70]" aria-hidden="true" />}
                        </span>
                        <span className="mt-1 block text-[11px] opacity-85">{opt.desc}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-[#0D0221]/75 dark:text-white/75">
                  Estado efetivo atual:{" "}
                  <span className="font-bold">
                    {effectiveReducedMotion ? "Movimento reduzido ativo" : "Animações padrão ativas"}
                  </span>
                  .
                </p>
              </div>

              <div className="rounded-xl border border-[#335C67]/25 bg-[#F5EDF0]/60 p-4 dark:border-white/15 dark:bg-white/5">
                <h4 className="text-xs font-extrabold uppercase tracking-wide text-[#335C67] dark:text-[#9fd0de]">
                  Navegação integral por teclado (sem conflito com leitores de tela)
                </h4>
                <ul className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#0D0221]/90 dark:text-white/90">
                  <li>
                    <kbd className="rounded border border-[#335C67]/30 bg-white px-1.5 py-0.5 font-mono text-[11px] dark:bg-[#160A30]">
                      Tab
                    </kbd>{" "}
                    /{" "}
                    <kbd className="rounded border border-[#335C67]/30 bg-white px-1.5 py-0.5 font-mono text-[11px] dark:bg-[#160A30]">
                      Shift + Tab
                    </kbd>{" "}
                    — percorre controles na ordem lógica.
                  </li>
                  <li>
                    <kbd className="rounded border border-[#335C67]/30 bg-white px-1.5 py-0.5 font-mono text-[11px] dark:bg-[#160A30]">
                      Enter
                    </kbd>{" "}
                    /{" "}
                    <kbd className="rounded border border-[#335C67]/30 bg-white px-1.5 py-0.5 font-mono text-[11px] dark:bg-[#160A30]">
                      Espaço
                    </kbd>{" "}
                    — ativa botões, switches e marcações.
                  </li>
                  <li>
                    <kbd className="rounded border border-[#335C67]/30 bg-white px-1.5 py-0.5 font-mono text-[11px] dark:bg-[#160A30]">
                      Esc
                    </kbd>{" "}
                    — fecha diálogos e retorna o foco ao gatilho.
                  </li>
                  <li>
                    <strong>Pular para o conteúdo principal</strong> — primeiro link ao pressionar Tab no topo da página.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* PRÉ-VISUALIZAÇÃO AO VIVO DAS ALTERAÇÕES */}
          <section
            aria-label="Pré-visualização ao vivo das preferências"
            className="hc-surface rounded-2xl border border-[#335C67]/25 bg-[#F5EDF0]/80 p-4 dark:border-white/15 dark:bg-[#0D0221]/60 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#335C67] dark:text-[#9fd0de]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pré-visualização em tempo real</span>
              </p>
              <span className="text-[11px] font-semibold text-[#0D0221]/75 dark:text-white/75">
                {activeCustomizationsCount === 0
                  ? "Configuração padrão"
                  : `${activeCustomizationsCount} ajuste${activeCustomizationsCount > 1 ? "s" : ""} ativo${activeCustomizationsCount > 1 ? "s" : ""}`}
              </span>
            </div>

            <div className="iris-reading-surface space-y-2 rounded-xl border border-[#335C67]/20 bg-white p-3.5 text-sm text-[#0D0221] dark:border-white/15 dark:bg-[#160A30] dark:text-[#F5EDF0]">
              <p className="font-bold">Exemplo de questão adaptada (Ciências • 6º ano)</p>
              <p>
                Leia com atenção os dois passos abaixo antes de responder: primeiro identifique o papel dos cloroplastos na folha; depois cite um fator ambiental que altera a fotossíntese.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="iris-badge-success inline-flex items-center gap-1 rounded-full border px-2.5 py-1">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sucesso: Conceitos preservados</span>
              </span>
              <span className="iris-badge-warning inline-flex items-center gap-1 rounded-full border px-2.5 py-1">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Atenção: Revisar enunciado</span>
              </span>
              <span className="iris-badge-danger inline-flex items-center gap-1 rounded-full border px-2.5 py-1">
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Erro: Campo obrigatório</span>
              </span>
              <span className="ml-auto inline-flex min-h-[36px] items-center rounded-lg bg-[#C9411F] px-3 py-1 text-white font-bold">
                Botão de ação
              </span>
            </div>
          </section>
        </div>

        {/* Rodapé do diálogo com feedback acessível */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#335C67]/20 bg-[#F5EDF0] px-5 py-3.5 dark:border-white/15 dark:bg-[#0D0221]">
          <p
            role="status"
            aria-live="polite"
            className="min-h-[1.25rem] text-xs font-semibold text-[#335C67] dark:text-[#9fd0de]"
          >
            {announcement || "Alterações aplicadas imediatamente e salvas apenas neste navegador."}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetPreferences}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#335C67]/30 bg-white px-3.5 py-2 text-xs font-bold text-[#0D0221] hover:bg-black/5 dark:border-white/25 dark:bg-[#160A30] dark:text-white dark:hover:bg-white/10 transition-colors"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Restaurar padrões</span>
            </button>
            <button
              type="button"
              onClick={closeCenter}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#C9411F] px-4 py-2 text-xs font-bold text-white hover:bg-[#A93118] transition-colors"
            >
              Concluir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
