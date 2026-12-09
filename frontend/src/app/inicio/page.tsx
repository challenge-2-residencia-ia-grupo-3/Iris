"use client";

import React, { useEffect, useId } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Contrast,
  FolderClock,
  Loader2,
  Moon,
  Sparkles,
  Sun,
} from "lucide-react";
import { AccessibilityTriggerButton } from "@/components/AccessibilityTriggerButton";
import { IrisLogoBanner } from "@/components/IrisLogoBanner";
import { IrisSidebar } from "@/components/IrisSidebar";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";

/**
 * Página Inicial Interna (Home) da Plataforma Íris (/inicio)
 * - Disponível exclusivamente para docentes autenticados.
 * - Redireciona usuários não autenticados para a porta de entrada (/).
 */
export default function InicioPage() {
  const router = useRouter();
  const { teacher, isAuthenticated, isLoading: authLoading } = useAuth();
  const { darkMode, toggleDarkMode, highContrast, toggleHighContrast } = useTheme();
  const rawId = useId();
  const svgPrefix = `inicio-iris-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const sid = (name: string) => `${svgPrefix}-${name}`;

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !teacher)) {
      router.replace("/");
    }
  }, [authLoading, isAuthenticated, teacher, router]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5EDF0] dark:bg-[#0D0221] text-[#0D0221] dark:text-[#F5EDF0] p-6">
        <div role="status" className="inline-flex items-center gap-2.5 text-sm font-semibold">
          <Loader2 className="w-5 h-5 animate-spin motion-reduce:animate-none text-[#C9411F]" aria-hidden="true" />
          <span>Verificando sessão docente…</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !teacher) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5EDF0] text-[#0D0221] dark:bg-[#0D0221] dark:text-[#F5EDF0] transition-colors duration-200">
      {/* Cabeçalho autenticado padronizado */}
      <header className="w-full border-b border-white/10 bg-[#0D0221] px-4 py-3.5 text-white sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <IrisLogoBanner compact />
            <div className="hidden md:block h-7 w-px bg-white/15" aria-hidden="true" />
            <div className="hidden md:block">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#FF8A70]">
                Início • Área Docente
              </p>
              <p className="text-xs text-white/75">
                Docente:{" "}
                <span className="font-mono text-white" title={teacher.nome_exibicao}>
                  {teacher.email}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AccessibilityTriggerButton variant="header" />

            <button
              type="button"
              onClick={toggleHighContrast}
              aria-pressed={highContrast}
              aria-label="Alternar modo de alto contraste"
              title="Alternar modo de alto contraste (WCAG 2.1 AA)"
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                highContrast
                  ? "bg-white text-[#0D0221] border-white"
                  : "bg-white/10 hover:bg-white/20 text-white border-white/15"
              }`}
            >
              <Contrast
                className={`w-4 h-4 ${highContrast ? "text-[#0D0221]" : "text-[#FF8A70]"}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline leading-none">Alto Contraste</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={darkMode}
              onClick={toggleDarkMode}
              aria-label={darkMode ? "Ativar modo claro" : "Ativar modo escuro"}
              title={darkMode ? "Modo claro" : "Modo escuro"}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-[#FF8A70]" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Corpo com menu lateral + Home interna */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-start gap-6 px-4 py-6 sm:px-8 lg:flex-row">
        <IrisSidebar
          currentStep={0}
          currentPage="inicio"
          enabledSteps={[1, 2, 3, 4, 5]}
          onNavigateStep={(s) => router.push(`/etapa-${s}`)}
        />

        <main id="conteudo-principal" className="min-w-0 flex-1 w-full space-y-6">
          {/* Cartão de boas-vindas com identidade óptica da Íris */}
          <section
            aria-labelledby="inicio-boas-vindas-titulo"
            className="relative overflow-hidden rounded-3xl bg-[#0D0221] dark:bg-[#160A30] border border-[#335C67]/30 dark:border-white/15 px-6 py-9 sm:px-10 sm:py-12 text-white shadow-sm"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 360 360"
              fill="none"
              className="pointer-events-none absolute -top-12 -right-12 w-72 h-72 sm:w-80 sm:h-80 opacity-85"
            >
              <defs>
                <radialGradient id={sid("lens")} cx="45%" cy="45%" r="55%">
                  <stop offset="0%" stopColor="#335C67" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#0D0221" stopOpacity="0.02" />
                </radialGradient>
              </defs>
              <circle
                cx="210"
                cy="150"
                r="138"
                fill={`url(#${sid("lens")})`}
                stroke="#E35336"
                strokeWidth="1.25"
                strokeOpacity="0.35"
              />
              <circle
                cx="210"
                cy="150"
                r="92"
                stroke="#9FD0DE"
                strokeWidth="1"
                strokeOpacity="0.25"
              />
            </svg>

            <div className="relative z-10 max-w-2xl space-y-5">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FF9E88]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Boas-vindas à Íris</span>
              </p>

              <h1
                id="inicio-boas-vindas-titulo"
                className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] leading-[1.12] text-white"
              >
                Olá, {teacher.nome_exibicao}.
              </h1>

              <p className="text-sm sm:text-base text-[#DDD6EB] leading-relaxed max-w-[58ch]">
                A Íris apoia você na adaptação de atividades e avaliações escolares com
                inteligência artificial baseada em evidências, preservando o rigor curricular
                e mantendo o professor no centro das decisões pedagógicas.
              </p>

              <div className="pt-2">
                <Link
                  href="/etapa-1"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-[#D13B1E] hover:bg-[#B73318] active:bg-[#9E2B14] text-white font-semibold text-sm sm:text-base shadow-[0_10px_24px_-6px_rgba(209,59,30,0.5)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0221] group"
                >
                  <span>Começar uma adaptação</span>
                  <ArrowRight
                    className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </section>

          {/* Acessos secundários às funcionalidades existentes */}
          <section aria-labelledby="inicio-acessos-titulo" className="space-y-3">
            <h2
              id="inicio-acessos-titulo"
              className="text-sm font-extrabold uppercase tracking-wider text-[#335C67] dark:text-[#9FD0DE]"
            >
              Acesso rápido
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Link
                href="/historico"
                className="group flex flex-col justify-between gap-4 rounded-2xl bg-white dark:bg-[#160A30] border border-[#335C67]/20 dark:border-white/15 p-6 shadow-sm hover:border-[#335C67]/50 dark:hover:border-white/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E]"
              >
                <div className="space-y-2.5">
                  <span
                    aria-hidden="true"
                    className="w-10 h-10 rounded-xl bg-[#335C67]/12 dark:bg-white/10 text-[#335C67] dark:text-[#9FD0DE] inline-flex items-center justify-center"
                  >
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <h3 className="text-lg font-bold text-[#0D0221] dark:text-white">
                    Materiais de apoio
                  </h3>
                  <p className="text-sm text-[#3D354D] dark:text-[#D5CEE3] leading-relaxed">
                    Consulte, revise e baixe em PDF ou DOCX os materiais pedagógicos adaptados
                    e salvos na sua conta.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#335C67] dark:text-[#9FD0DE]">
                  <span>Abrir materiais</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>

              <Link
                href="/historico"
                className="group flex flex-col justify-between gap-4 rounded-2xl bg-white dark:bg-[#160A30] border border-[#335C67]/20 dark:border-white/15 p-6 shadow-sm hover:border-[#335C67]/50 dark:hover:border-white/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D13B1E]"
              >
                <div className="space-y-2.5">
                  <span
                    aria-hidden="true"
                    className="w-10 h-10 rounded-xl bg-[#C9411F]/12 dark:bg-[#E35336]/20 text-[#C9411F] dark:text-[#FF9E88] inline-flex items-center justify-center"
                  >
                    <FolderClock className="w-5 h-5" />
                  </span>
                  <h3 className="text-lg font-bold text-[#0D0221] dark:text-white">
                    Minhas atividades
                  </h3>
                  <p className="text-sm text-[#3D354D] dark:text-[#D5CEE3] leading-relaxed">
                    Gerencie seu histórico sanitizado de atividades adaptadas e homologadas,
                    sem armazenar dados de estudantes.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C9411F] dark:text-[#FF9E88]">
                  <span>Ver histórico</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
