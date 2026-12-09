"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  FolderClock,
  Home,
  Lock,
  LogIn,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { AccessibilityTriggerButton } from "./AccessibilityTriggerButton";

export type Step2SubStep = "a" | "b" | "c";
export type IrisMacroStep = 1 | 2 | 3 | 4 | 5;

export interface IrisSidebarStep2Config {
  currentSubStep: Step2SubStep;
  onSelectSubStep: (sub: Step2SubStep) => void;
  selectedCharacteristicsCount: number;
}

interface IrisSidebarProps {
  currentStep: IrisMacroStep | 0;
  /** Destaca a rota de histórico fora das etapas 1..5. */
  currentPage?: "steps" | "historico";
  /** Callback opcional para voltar à tela inicial (/). Se omitido, navega via Next.js Link ("/"). */
  onNavigateHome?: () => void;
  /** Callback opcional ao clicar em uma etapa disponível (1..5). Se omitido, usa router.push(href). */
  onNavigateStep?: (step: IrisMacroStep) => void;
  /** Etapas já liberadas/implementadas para navegação direta (padrão: [1, 2, 3]). */
  enabledSteps?: IrisMacroStep[];
  /** Sub-etapas A, B, C exibidas de forma hierárquica quando `currentStep === 2`. */
  step2SubSteps?: IrisSidebarStep2Config;
}

const MACRO_STEPS: Array<{
  id: IrisMacroStep;
  label: string;
  href: string;
}> = [
  { id: 1, label: "Identificar Material", href: "/etapa-1" },
  { id: 2, label: "Perfil Funcional", href: "/etapa-2" },
  { id: 3, label: "Nível e Travas", href: "/etapa-3" },
  { id: 4, label: "Adaptação IA", href: "/etapa-4" },
  { id: 5, label: "Revisão Lado a Lado", href: "/etapa-5" },
];

function getTeacherInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "IR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Barra lateral modular reutilizável em todas as etapas da plataforma Íris (1 a 5).
 * Exibe stepper vertical de progresso, sub-etapas contextuais (A..C na Etapa 2),
 * perfil docente e selo institucional Zero-Database em conformidade WCAG 2.1 AA.
 */
export function IrisSidebar({
  currentStep,
  currentPage = "steps",
  onNavigateHome,
  onNavigateStep,
  enabledSteps = [1, 2, 3],
  step2SubSteps,
}: IrisSidebarProps) {
  const router = useRouter();
  const { teacher, isAuthenticated, logout } = useAuth();

  const handleStepClick = (step: IrisMacroStep, href: string) => {
    if (onNavigateStep) {
      onNavigateStep(step);
      return;
    }
    router.push(href);
  };

  const progressPercent = currentStep > 0 ? Math.round((currentStep / MACRO_STEPS.length) * 100) : 0;

  return (
    <aside
      aria-label="Navegação lateral da plataforma Íris"
      className="w-full lg:w-[272px] lg:self-start flex-shrink-0 bg-white dark:bg-[#160A30] hc-surface border border-[#335C67]/20 dark:border-white/15 rounded-2xl p-4 shadow-sm flex flex-col gap-4 lg:sticky lg:top-6"
    >
      <nav aria-label="Menu principal" className="space-y-3">
        {/* Atalho superior separado do fluxo de etapas */}
        <div className="pb-3 border-b border-[#335C67]/15 dark:border-white/10">
          {onNavigateHome ? (
            <button
              type="button"
              onClick={onNavigateHome}
              className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-[#1C152B] dark:text-[#F2EFF8] bg-[#F7F5F7] dark:bg-[#1E103D] hc-inner hover:bg-[#EDF2F4] dark:hover:bg-[#28164F] transition-colors text-left"
            >
              <Home className="w-4 h-4 text-[#335C67] dark:text-[#9FD0DE] flex-shrink-0" aria-hidden="true" />
              <span>Início</span>
            </button>
          ) : (
            <Link
              href="/"
              className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-[#1C152B] dark:text-[#F2EFF8] bg-[#F7F5F7] dark:bg-[#1E103D] hc-inner hover:bg-[#EDF2F4] dark:hover:bg-[#28164F] transition-colors"
            >
              <Home className="w-4 h-4 text-[#335C67] dark:text-[#9FD0DE] flex-shrink-0" aria-hidden="true" />
              <span>Início</span>
            </Link>
          )}
        </div>

        {/* Cabeçalho de progresso do fluxo */}
        <div className="space-y-2 px-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#335C67] dark:text-[#9FD0DE]">
              Fluxo de adaptação
            </p>
            {currentStep > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums bg-[#EEF3F5] text-[#244650] dark:bg-[#221445] dark:text-[#CBE6EE]">
                {currentStep} de {MACRO_STEPS.length}
              </span>
            )}
          </div>

          {currentStep > 0 && (
            <div
              role="progressbar"
              aria-label="Progresso nas etapas de adaptação"
              aria-valuenow={currentStep}
              aria-valuemin={0}
              aria-valuemax={MACRO_STEPS.length}
              className="h-1.5 w-full rounded-full bg-[#E6ECEE] dark:bg-white/10 overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-[#335C67] dark:bg-[#5FA8BC] transition-[width] duration-300 ease-out motion-reduce:transition-none"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          )}
        </div>

        {/* Stepper vertical de 5 etapas */}
        <div className="relative">
          {/* Trilha vertical contínua conectando o centro dos marcadores (12px padding + 12px raio = 24px) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-6 top-6 bottom-6 w-px -translate-x-1/2 bg-[#335C67]/20 dark:bg-white/15"
          />
          <ol className="space-y-1">

          {MACRO_STEPS.map((step) => {
            const isCurrent = step.id === currentStep;
            const isEnabled = enabledSteps.includes(step.id);
            const isCompleted = currentStep > 0 && step.id < currentStep && isEnabled;

            if (isCurrent && step.id === 2 && step2SubSteps) {
              const subItems: Array<{
                id: Step2SubStep;
                letter: string;
                label: string;
                disabled: boolean;
              }> = [
                { id: "a", letter: "A", label: "Perfil funcional", disabled: false },
                {
                  id: "b",
                  letter: "B",
                  label: "Interesses temáticos",
                  disabled: step2SubSteps.selectedCharacteristicsCount === 0,
                },
                {
                  id: "c",
                  letter: "C",
                  label: "Resumo",
                  disabled: step2SubSteps.selectedCharacteristicsCount === 0,
                },
              ];

              const count = step2SubSteps.selectedCharacteristicsCount;

              return (
                <li key={step.id} className="space-y-1">
                  <div
                    aria-current="page"
                    className="relative min-h-[44px] flex items-center justify-between gap-2 pl-3 pr-2.5 py-2 rounded-xl bg-[#FDF1EE] dark:bg-[#2D1426] hc-active-nav text-[#962910] dark:text-[#FFD2C7]"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute left-1 top-2 bottom-2 w-[3px] rounded-full bg-[#C9411F] dark:bg-[#FF8A70]"
                    />
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className="relative z-10 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-extrabold tabular-nums bg-[#C9411F] dark:bg-[#FF8A70] text-white dark:text-[#160A30]"
                      >
                        {step.id}
                      </span>
                      <span className="text-[13px] font-bold leading-snug truncate">
                        <span className="sr-only">{step.id}. </span>
                        {step.label}
                      </span>
                    </span>
                    {count > 0 && (
                      <span
                        className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums flex-shrink-0 bg-white dark:bg-[#160A30] text-[#962910] dark:text-[#FFD2C7] border border-[#C9411F]/25 dark:border-[#FF8A70]/35"
                        title={`${count} característica(s) selecionada(s)`}
                      >
                        {count}
                        <span className="sr-only"> características selecionadas</span>
                      </span>
                    )}
                  </div>

                  {/* Árvore limpa de sub-etapas A, B, C sem caixa dupla */}
                  <div className="ml-6 pl-3.5 border-l border-[#C9411F]/35 dark:border-[#FF8A70]/35 space-y-1 py-0.5">
                    {subItems.map((sub) => {
                      const activeSub = step2SubSteps.currentSubStep === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          disabled={sub.disabled}
                          aria-current={activeSub ? "step" : undefined}
                          onClick={() => step2SubSteps.onSelectSubStep(sub.id)}
                          className={`w-full min-h-[44px] flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left transition-colors ${
                            activeSub
                              ? "bg-[#FDF1EE] dark:bg-[#2D1426] hc-active-nav text-[#962910] dark:text-[#FFD2C7] font-bold"
                              : sub.disabled
                              ? "opacity-75 cursor-not-allowed text-[#575266] dark:text-[#A9A1BD] font-medium"
                              : "text-[#241B38] dark:text-[#E5E0F0] hover:bg-[#335C67]/10 dark:hover:bg-white/10 font-medium"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-[11px] font-bold ${
                              activeSub
                                ? "bg-[#C9411F] dark:bg-[#FF8A70] text-white dark:text-[#160A30]"
                                : sub.disabled
                                ? "bg-[#F3F4F6] dark:bg-[#1E123A] text-[#575266] dark:text-[#A9A1BD]"
                                : "bg-[#EEF3F4] dark:bg-[#26164A] text-[#264953] dark:text-[#CBE6EE]"
                            }`}
                          >
                            {sub.letter}
                          </span>
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            }

            if (isCurrent) {
              return (
                <li key={step.id}>
                  <div
                    aria-current="page"
                    className="relative min-h-[44px] flex items-center gap-2.5 pl-3 pr-3 py-2 rounded-xl bg-[#FDF1EE] dark:bg-[#2D1426] hc-active-nav text-[#962910] dark:text-[#FFD2C7]"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute left-1 top-2 bottom-2 w-[3px] rounded-full bg-[#C9411F] dark:bg-[#FF8A70]"
                    />
                    <span
                      aria-hidden="true"
                      className="relative z-10 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-extrabold tabular-nums bg-[#C9411F] dark:bg-[#FF8A70] text-white dark:text-[#160A30]"
                    >
                      {step.id}
                    </span>
                    <span className="text-[13px] font-bold leading-snug truncate">
                      <span className="sr-only">{step.id}. </span>
                      {step.label}
                    </span>
                  </div>
                </li>
              );
            }

            if (isEnabled) {
              return (
                <li key={step.id}>
                  <button
                    type="button"
                    onClick={() => handleStepClick(step.id, step.href)}
                    className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-[#1C152B] dark:text-[#F2EFF8] hover:bg-[#335C67]/10 dark:hover:bg-white/10 transition-colors text-left"
                  >
                    {isCompleted ? (
                      <span
                        aria-hidden="true"
                        className="relative z-10 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 bg-[#335C67] dark:bg-[#3A6F7D] text-white"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="relative z-10 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold tabular-nums bg-white dark:bg-[#1E103D] border border-[#335C67]/40 dark:border-white/30 text-[#264953] dark:text-[#CBE6EE]"
                      >
                        {step.id}
                      </span>
                    )}
                    <span className="leading-snug truncate">
                      <span className="sr-only">{step.id}. </span>
                      {step.label}
                      {isCompleted && <span className="sr-only"> (concluída)</span>}
                    </span>
                  </button>
                </li>
              );
            }

            return (
              <li key={step.id}>
                <div
                  aria-disabled="true"
                  className="min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-[#575266] dark:text-[#A9A1BD] cursor-not-allowed"
                  title="Conclua a etapa anterior para liberar este passo"
                >
                  <span
                    aria-hidden="true"
                    className="relative z-10 w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 bg-[#F3F4F6] dark:bg-[#1E123A] border border-[#335C67]/20 dark:border-white/20 text-[#575266] dark:text-[#A9A1BD]"
                  >
                    <Lock className="w-3 h-3" />
                  </span>
                  <span className="leading-snug truncate">
                    <span className="sr-only">{step.id}. </span>
                    {step.label}
                    <span className="sr-only"> (bloqueada)</span>
                  </span>
                </div>
              </li>
            );
          })}
          </ol>
        </div>
      </nav>

      {/* Seção Conta & Histórico */}
      <div className="pt-3.5 border-t border-[#335C67]/15 dark:border-white/10 space-y-2.5">
        <p className="px-1 text-[11px] font-extrabold uppercase tracking-wider text-[#335C67] dark:text-[#9FD0DE]">
          Conta & Histórico
        </p>

        <Link
          href="/historico"
          aria-current={currentPage === "historico" ? "page" : undefined}
          className={`relative min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-colors ${
            currentPage === "historico"
              ? "font-bold bg-[#FDF1EE] dark:bg-[#2D1426] hc-active-nav text-[#962910] dark:text-[#FFD2C7]"
              : "font-semibold text-[#1C152B] dark:text-[#F2EFF8] hover:bg-[#335C67]/10 dark:hover:bg-white/10"
          }`}
        >
          {currentPage === "historico" && (
            <span
              aria-hidden="true"
              className="absolute left-1 top-2 bottom-2 w-[3px] rounded-full bg-[#C9411F] dark:bg-[#FF8A70]"
            />
          )}
          <FolderClock
            className={`w-4 h-4 flex-shrink-0 ${
              currentPage === "historico"
                ? "text-[#C9411F] dark:text-[#FF8A70]"
                : "text-[#335C67] dark:text-[#9FD0DE]"
            }`}
            aria-hidden="true"
          />
          <span>Minhas Atividades</span>
        </Link>

        {isAuthenticated && teacher ? (
          <div className="rounded-xl p-3 bg-[#F7F5F7] dark:bg-[#1E103D] hc-inner border border-[#335C67]/15 dark:border-white/15 space-y-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                aria-hidden="true"
                className="w-9 h-9 rounded-full bg-[#335C67] dark:bg-[#3A6F7D] text-white text-xs font-extrabold flex items-center justify-center flex-shrink-0 tracking-tight"
              >
                {getTeacherInitials(teacher.nome_exibicao)}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className="text-[13px] font-bold text-[#0D0221] dark:text-white truncate leading-tight"
                  title={teacher.nome_exibicao}
                >
                  {teacher.nome_exibicao}
                </p>
                <p
                  className="text-xs text-[#4A435C] dark:text-[#C5BED6] truncate leading-tight mt-0.5"
                  title={teacher.email}
                >
                  {teacher.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => logout().then(() => router.push("/"))}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-[#160A30] hc-surface border border-[#335C67]/25 dark:border-white/20 text-xs font-semibold text-[#0D0221] dark:text-white hover:bg-[#335C67]/10 dark:hover:bg-white/10 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sair da conta</span>
            </button>
          </div>
        ) : (
          <Link
            href="/"
            className="min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-[#264953] dark:text-[#9FD0DE] hover:bg-[#335C67]/10 dark:hover:bg-white/10 transition-colors"
          >
            <LogIn className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
            <span>Entrar / Criar conta</span>
          </Link>
        )}
      </div>

      {/* Central de Acessibilidade e selo institucional compacto Zero-Database de Alunos */}
      <div className="space-y-2.5">
        <AccessibilityTriggerButton variant="sidebar" />
        <div className="rounded-xl px-3 py-2.5 bg-[#F7F4F6] dark:bg-[#120726] hc-inner border border-[#335C67]/15 dark:border-white/15 flex items-start gap-2.5">
          <ShieldCheck
            className="w-4 h-4 text-[#335C67] dark:text-[#9FD0DE] flex-shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="text-xs leading-snug space-y-0.5">
            <p className="font-bold text-[#264953] dark:text-[#9FD0DE]">
              Zero-Database de Alunos
            </p>
            <p className="text-[#3C354D] dark:text-[#D5CFE3]">
              Nenhum dado de aluno é salvo no servidor.
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
