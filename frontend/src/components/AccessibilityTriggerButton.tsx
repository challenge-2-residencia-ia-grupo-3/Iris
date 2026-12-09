"use client";

import React from "react";
import { Accessibility } from "lucide-react";
import { useAccessibility } from "@/contexts/AccessibilityContext";

export type AccessibilityTriggerVariant = "header" | "login" | "sidebar";

interface AccessibilityTriggerButtonProps {
  variant?: AccessibilityTriggerVariant;
  className?: string;
}

/**
 * Botão de entrada da Central de Acessibilidade da Íris.
 * Mantém alvo mínimo >= 44px (WCAG 2.2 AA), nome acessível e contador de ajustes ativos.
 */
export function AccessibilityTriggerButton({
  variant = "header",
  className = "",
}: AccessibilityTriggerButtonProps) {
  const { preferences, isOpen, openCenter, activeCustomizationsCount } = useAccessibility();

  const ariaControls = isOpen ? "iris-accessibility-center" : undefined;

  const ariaLabel =
    activeCustomizationsCount > 0
      ? `Abrir Central de Acessibilidade (${activeCustomizationsCount} ajuste${activeCustomizationsCount > 1 ? "s" : ""} ativo${activeCustomizationsCount > 1 ? "s" : ""})`
      : "Abrir Central de Acessibilidade";

  if (variant === "sidebar") {
    return (
      <button
        type="button"
        onClick={(e) => openCenter(e.currentTarget)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={ariaControls}
        aria-label={ariaLabel}
        className={`w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#0D0221] dark:text-white bg-[#335C67]/10 dark:bg-white/10 hover:bg-[#335C67]/20 dark:hover:bg-white/20 border border-[#335C67]/25 dark:border-white/20 transition-colors text-left ${className}`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Accessibility className="w-4 h-4 text-[#C9411F] dark:text-[#FF8A70] flex-shrink-0" aria-hidden="true" />
          <span className="truncate">Acessibilidade</span>
        </span>
        {activeCustomizationsCount > 0 && (
          <span
            aria-hidden="true"
            className="inline-flex min-w-[20px] h-5 px-1.5 items-center justify-center rounded-full bg-[#C9411F] text-white text-[10px] font-extrabold"
          >
            {activeCustomizationsCount}
          </span>
        )}
      </button>
    );
  }

  if (variant === "login") {
    return (
      <button
        type="button"
        onClick={(e) => openCenter(e.currentTarget)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={ariaControls}
        aria-label={ariaLabel}
        title="Abrir Central de Acessibilidade (temas, daltonismo, dislexia, baixa visão e movimento)"
        className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 px-3 rounded-full text-xs font-semibold border transition-colors bg-white/95 dark:bg-[#0D0221]/95 text-[#0D0221] dark:text-white cursor-pointer ${
          preferences.highContrast
            ? "border-2 border-[#0D0221] dark:border-white"
            : "border-black/15 dark:border-white/20 hover:border-[#C9411F]"
        } ${className}`}
      >
        <Accessibility className="w-4 h-4 text-[#B53319] dark:text-[#FF8A70]" aria-hidden="true" />
        <span className="hidden sm:inline leading-none">Acessibilidade</span>
        {activeCustomizationsCount > 0 && (
          <span
            aria-hidden="true"
            className="inline-flex min-w-[18px] h-[18px] px-1 items-center justify-center rounded-full bg-[#C9411F] text-white text-[10px] font-extrabold"
          >
            {activeCustomizationsCount}
          </span>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => openCenter(e.currentTarget)}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      aria-controls="iris-accessibility-center"
      aria-label={ariaLabel}
      title="Abrir Central de Acessibilidade"
      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors bg-white/10 hover:bg-white/20 text-white border-white/15 ${className}`}
    >
      <Accessibility className="w-4 h-4 text-[#FF8A70]" aria-hidden="true" />
      <span className="hidden sm:inline leading-none">Acessibilidade</span>
      {activeCustomizationsCount > 0 && (
        <span
          aria-hidden="true"
          className="inline-flex min-w-[18px] h-[18px] px-1 items-center justify-center rounded-full bg-[#C9411F] text-white text-[10px] font-extrabold"
        >
          {activeCustomizationsCount}
        </span>
      )}
    </button>
  );
}
