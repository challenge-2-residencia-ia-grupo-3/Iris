"use client";

import React from "react";
import Link from "next/link";
import { Contrast, Moon, Sun, User, UserCheck } from "lucide-react";
import { AccessibilityTriggerButton } from "./AccessibilityTriggerButton";
import { IrisLogoBanner } from "./IrisLogoBanner";
import { IrisMacroStep } from "./IrisSidebar";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";

export const STEP_TITLES: Record<IrisMacroStep, string> = {
  1: "Etapa 1 de 5 • Gestão de Insumos Pedagógicos",
  2: "Etapa 2 de 5 • Mapeamento Funcional Cirúrgico",
  3: "Etapa 3 de 5 • Calibragem de Nível de Andaime e Travas",
  4: "Etapa 4 de 5 • Geração da Adaptação Pedagógica",
  5: "Etapa 5 de 5 • Revisão Lado a Lado",
};

interface IrisHeaderProps {
  /** Mantida opcional para compatibilidade com as etapas; o indicador de etapa vive na sidebar e no <main>. */
  currentStep?: IrisMacroStep;
  teacherEmail?: string;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
  highContrast?: boolean;
  onToggleHighContrast?: () => void;
  /** Ação opcional posicionada à direita dos controles globais (ex.: Nova Adaptação em /historico). */
  rightAction?: React.ReactNode;
}

/**
 * Barra superior institucional global da Plataforma Íris.
 * Exibe marca clicável, selo de sessão (Modo Convidado ou conta docente autenticada),
 * Central de Acessibilidade, botão de Alto Contraste (RNF-09) e alternador de Modo Claro / Escuro em WCAG 2.1 AA.
 */
export function IrisHeader({
  teacherEmail,
  darkMode,
  onToggleDarkMode,
  highContrast,
  onToggleHighContrast,
  rightAction,
}: IrisHeaderProps) {
  const { teacher, isAuthenticated } = useAuth();
  const {
    darkMode: contextDarkMode,
    toggleDarkMode: contextToggleDarkMode,
    highContrast: contextHighContrast,
    toggleHighContrast: contextToggleHighContrast,
  } = useTheme();

  const docenteLabel =
    isAuthenticated && teacher
      ? teacher.email
      : teacherEmail?.trim() || "Modo Convidado";
  const docenteTitle =
    isAuthenticated && teacher ? teacher.nome_exibicao : undefined;

  const isDarkMode = darkMode ?? contextDarkMode;
  const handleToggleDarkMode = onToggleDarkMode ?? contextToggleDarkMode;
  const isHighContrast = highContrast ?? contextHighContrast;
  const handleToggleHighContrast = onToggleHighContrast ?? contextToggleHighContrast;

  return (
    <header className="w-full bg-[#0D0221] text-white border-b border-white/10 hc-header">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <Link
            href="/"
            aria-label="Íris — Voltar ao início"
            className="inline-flex min-h-[44px] items-center rounded-xl px-1 -ml-1 hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A70]"
          >
            <IrisLogoBanner compact unboxed />
          </Link>

          <div className="hidden sm:block h-6 w-px bg-white/15 flex-shrink-0" aria-hidden="true" />

          <div
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#1C1135] hc-inner border border-white/15 px-3 py-1.5 text-xs font-medium text-[#E5E0F0] max-w-[240px]"
            title={docenteTitle}
          >
            {isAuthenticated && teacher ? (
              <UserCheck className="w-3.5 h-3.5 text-[#9FD0DE] flex-shrink-0" aria-hidden="true" />
            ) : (
              <User className="w-3.5 h-3.5 text-[#9FD0DE] flex-shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{docenteLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
          <AccessibilityTriggerButton variant="header" />

          <button
            type="button"
            onClick={handleToggleHighContrast}
            aria-pressed={isHighContrast}
            aria-label="Alternar modo de alto contraste"
            title="Alternar modo de alto contraste (WCAG 2.1 AA)"
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors ${
              isHighContrast
                ? "bg-white text-[#0D0221] border-white"
                : "bg-[#1C1135] hover:bg-[#291A4B] text-white border-white/15"
            }`}
          >
            <Contrast
              className={`w-4 h-4 ${isHighContrast ? "text-[#0D0221]" : "text-[#FF8A70]"}`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline leading-none">Alto Contraste</span>
          </button>

          <button
            type="button"
            onClick={handleToggleDarkMode}
            aria-pressed={isDarkMode}
            aria-label={isDarkMode ? "Ativar modo claro" : "Ativar modo escuro"}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-[#1C1135] hover:bg-[#291A4B] hc-inner text-white border border-white/15 transition-colors"
            title={isDarkMode ? "Ativar modo claro" : "Ativar modo escuro"}
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-[#FF8A70]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-[#E5E0F0]" aria-hidden="true" />
            )}
          </button>

          {rightAction}
        </div>
      </div>
    </header>
  );
}
