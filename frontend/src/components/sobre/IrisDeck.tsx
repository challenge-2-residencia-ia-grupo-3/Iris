"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Grid2x2,
  Maximize2,
  Minimize2,
  Moon,
  Printer,
  RotateCcw,
  Sun,
  X,
} from "lucide-react";
import { IrisEyeMark } from "@/components/IrisEyeMark";
import {
  SLIDES_META,
  TEAM_MEMBERS,
  TOTAL_PRESENTATION_MINUTES,
  type SlideMeta,
} from "./slidesData";
import {
  ArchitectureVisualStage,
  CostAndBuildBuyWidget,
  CriteriaInteractivePanel,
  MonitoringDriftStage,
  MultiAgentExplorer,
  ProblemComparisonStage,
  ProductionDemoGallery,
  ProductionPipelineVisual,
  ScaffoldingDemoWidget,
  TeamTimelinePacer,
  ValidationMetricsPanel,
} from "./SlideVisuals";

const FIFTEEN_MIN_SECONDS = 15 * 60;

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatDurationPt(minutes: number): string {
  return `${minutes.toFixed(1).replace(".", ",")} min`;
}

function renderSlideBody(slideId: string, isDark: boolean, printMode = false) {
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/84";
  const mutedCls = isDark ? "text-[#F5EDF0]/70" : "text-[#0D0221]/70";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const borderCls = isDark ? "border-white/14" : "border-[#0D0221]/14";

  switch (slideId) {
    case "capa":
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center h-full">
          <div className="lg:col-span-7 space-y-6">
            <h1
              className={`text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-[-0.03em] leading-[1.03] text-balance ${titleCls}`}
            >
              Plataforma Íris
            </h1>
            <p className={`text-xl sm:text-2xl leading-relaxed max-w-[44ch] ${bodyCls}`}>
              Adaptação pedagógica cirúrgica guiada por evidências científicas para estudantes com TDAH — sem armazenar dados de alunos.
            </p>
            <div className={`pt-5 border-t space-y-1.5 text-base ${borderCls} ${bodyCls}`}>
              <p className={`font-bold ${titleCls}`}>
                RES IA ELD UNB — Turma 1 (Grupo 3 · 14/12/2026)
              </p>
              <p>UnB · Lab Livre · Eldorado · Softex · MCTI</p>
              <p className={`text-sm pt-1 ${mutedCls}`}>{TEAM_MEMBERS.join(" · ")}</p>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center lg:items-end justify-center gap-5">
            <IrisEyeMark className="w-60 sm:w-72 lg:w-80 h-auto" />
            <p className={`text-xs sm:text-sm font-mono ${mutedCls}`}>
              ← → navegar · G índice · F tela cheia · T tema · C cronômetro
            </p>
          </div>
        </div>
      );

    case "problema-proposta":
      return (
        <div className="space-y-6">
          <h1
            className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.025em] leading-[1.08] max-w-[26ch] text-balance ${titleCls}`}
          >
            Adaptar provas sem empobrecer o currículo nem expor o estudante
          </h1>
          <ProblemComparisonStage isDark={isDark} printMode={printMode} />
        </div>
      );

    case "criterios-ia":
      return (
        <div className="space-y-6">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.025em] leading-[1.08] text-balance ${titleCls}`}
          >
            Por que ML + RAG + LLMs e quais metas definem sucesso
          </h1>
          <CriteriaInteractivePanel isDark={isDark} printMode={printMode} />
        </div>
      );

    case "arquitetura":
      return (
        <div className="space-y-5">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Arquitetura end-to-end e fluxo de dados Zero-Retention
          </h1>
          <ArchitectureVisualStage isDark={isDark} printMode={printMode} />
        </div>
      );

    case "multiagentes-decisoes":
      return (
        <div className="space-y-5">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Quatro agentes especializados e decisões arquiteturais
          </h1>
          <MultiAgentExplorer isDark={isDark} printMode={printMode} />
        </div>
      );

    case "demonstracao-fluxo":
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Jornada real em produção: 5 etapas e acessibilidade
            </h1>
            {!printMode && (
              <Link
                href="/etapa-1"
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C9411F] hover:bg-[#B03516] text-white text-sm font-bold transition-colors"
              >
                <span>Abrir ao vivo</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
          </div>
          <ProductionDemoGallery isDark={isDark} printMode={printMode} />
        </div>
      );

    case "demonstracao-andaime":
      return (
        <div className="space-y-5">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Calibração ao vivo do andaime cognitivo em 3 níveis
          </h1>
          <ScaffoldingDemoWidget isDark={isDark} printMode={printMode} />
        </div>
      );

    case "producao-cicd":
      return (
        <div className="space-y-6">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Pipeline CI/CD, containers e deploy contínuo em nuvem
          </h1>
          <ProductionPipelineVisual isDark={isDark} printMode={printMode} />
        </div>
      );

    case "custos-build-buy":
      return (
        <div className="space-y-6">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Análise de custos e decisões construir vs. comprar
          </h1>
          <CostAndBuildBuyWidget isDark={isDark} printMode={printMode} />
        </div>
      );

    case "monitoramento-drift":
      return (
        <div className="space-y-5">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Observabilidade Zero-PII, drift e ciclo de atualização
          </h1>
          <MonitoringDriftStage isDark={isDark} printMode={printMode} />
        </div>
      );

    case "avaliacao-resultados":
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Baselines, resultados, erros e âncora humana
            </h1>
            <p className={`font-mono text-xs sm:text-sm font-bold ${tealCls}`}>
              1.678 testes backend · 353 front/WCAG · 0 Zero-DB
            </p>
          </div>
          <ValidationMetricsPanel isDark={isDark} printMode={printMode} />
        </div>
      );

    case "encerramento-roteiro":
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1
              className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.03em] leading-[1.06] text-balance ${titleCls}`}
            >
              Autonomia para o estudante, controle para o docente
            </h1>

            <div className="space-y-2.5">
              <h2 className={`text-base font-extrabold ${tealCls}`}>
                Próximos passos prioritários pós-MVP
              </h2>
              <ul className={`space-y-1.5 text-sm sm:text-base list-disc pl-5 ${bodyCls}`}>
                <li>Comprimir contexto do Estrategista RAG (−60% tokens, RNF-08).</li>
                <li>Benchmark oficial de latência na API Claude Haiku em produção (RNF-07).</li>
                <li>Validação em sala com docentes AEE, estudantes e testes NVDA/VoiceOver.</li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className={`text-base font-extrabold ${titleCls}`}>
                Divisão da equipe ({TOTAL_PRESENTATION_MINUTES.toFixed(0)} min + 10 min banca)
              </h2>
              <TeamTimelinePacer isDark={isDark} printMode={printMode} />
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center lg:items-end gap-5">
            <IrisEyeMark className="w-48 sm:w-56 h-auto" />
            {!printMode && (
              <div className="flex flex-wrap justify-center lg:justify-end gap-3">
                <Link
                  href="/etapa-1"
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C9411F] hover:bg-[#B03516] text-white text-sm font-bold transition-colors"
                >
                  <span>Demonstração ao vivo</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isDark
                      ? "bg-white/10 hover:bg-white/18 text-white"
                      : "bg-[#0D0221]/8 hover:bg-[#0D0221]/14 text-[#0D0221]"
                  }`}
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>Exportar PDF</span>
                </button>
              </div>
            )}
            <div className={`text-center lg:text-right text-sm space-y-1 ${mutedCls}`}>
              <p className={`font-bold ${titleCls}`}>Grupo 3 · Residência em IA</p>
              <p>{TEAM_MEMBERS.join(" · ")}</p>
              <p className={`font-mono ${tealCls}`}>iris-two-tan.vercel.app</p>
            </div>
          </div>
        </div>
      );

    default:
      return null;
  }
}

export function IrisDeck() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [deckTheme, setDeckTheme] = useState<"dark" | "light">("dark");
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(FIFTEEN_MIN_SECONDS);
  const [timerRunning, setTimerRunning] = useState(false);
  const deckRef = useRef<HTMLDivElement>(null);

  const total = SLIDES_META.length;
  const currentSlide: SlideMeta = SLIDES_META[currentIndex];
  const isDark = deckTheme === "dark";

  const goTo = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(total - 1, index));
      setCurrentIndex(clamped);
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", `#slide-${clamped + 1}`);
      }
    },
    [total]
  );

  const nextSlide = useCallback(() => goTo(currentIndex + 1), [currentIndex, goTo]);
  const prevSlide = useCallback(() => goTo(currentIndex - 1), [currentIndex, goTo]);

  const toggleTheme = useCallback(() => {
    setDeckTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const toggleTimer = useCallback(() => {
    setTimerRunning((prev) => !prev);
  }, []);

  const resetTimer = useCallback(() => {
    setTimerRunning(false);
    setTimerSeconds(FIFTEEN_MIN_SECONDS);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (typeof document === "undefined") return;
    try {
      if (!document.fullscreenElement) {
        await deckRef.current?.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Fallback silencioso caso o navegador bloqueie Fullscreen API
    }
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const match = window.location.hash.match(/^#slide-(\d+)$/);
    if (match) {
      const parsed = Number.parseInt(match[1], 10) - 1;
      if (!Number.isNaN(parsed) && parsed >= 0 && parsed < total) {
        setCurrentIndex(parsed);
      }
    }
  }, [total]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isInteractive =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (isInteractive) return;

      if (event.key === "Escape" && overviewOpen) {
        event.preventDefault();
        setOverviewOpen(false);
        return;
      }
      if (event.key === "g" || event.key === "G") {
        event.preventDefault();
        setOverviewOpen((prev) => !prev);
        return;
      }
      if (event.key === "t" || event.key === "T") {
        event.preventDefault();
        toggleTheme();
        return;
      }
      if (event.key === "c" || event.key === "C") {
        event.preventDefault();
        toggleTimer();
        return;
      }
      if (event.key === "f" || event.key === "F") {
        event.preventDefault();
        void toggleFullscreen();
        return;
      }
      if (overviewOpen) return;

      if (event.key === "ArrowRight" || event.key === "PageDown") {
        event.preventDefault();
        nextSlide();
      } else if (
        event.key === " " &&
        target?.tagName !== "BUTTON" &&
        target?.tagName !== "A"
      ) {
        event.preventDefault();
        nextSlide();
      } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        prevSlide();
      } else if (event.key === "Home") {
        event.preventDefault();
        goTo(0);
      } else if (event.key === "End") {
        event.preventDefault();
        goTo(total - 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    goTo,
    nextSlide,
    overviewOpen,
    prevSlide,
    toggleFullscreen,
    toggleTheme,
    toggleTimer,
    total,
  ]);

  const progressPct = ((currentIndex + 1) / total) * 100;
  const timerWarning = timerSeconds <= 120;

  return (
    <div
      ref={deckRef}
      className={`iris-deck-shell min-h-[100dvh] lg:h-[100dvh] flex flex-col justify-between transition-colors duration-200 ${
        isDark
          ? "bg-[#0D0221] text-[#F5EDF0] selection:bg-[#C9411F] selection:text-white"
          : "bg-[#F5EDF0] text-[#0D0221] selection:bg-[#0D0221] selection:text-white"
      }`}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Slide {currentSlide.number} de {total}: {currentSlide.title}
      </div>

      {/* Barra superior discreta */}
      <header
        className={`print:hidden px-4 sm:px-8 py-3 flex items-center justify-between gap-3 border-b ${
          isDark ? "border-white/10" : "border-[#0D0221]/10"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/etapa-1"
            className={`min-h-[44px] inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-bold transition-colors ${
              isDark
                ? "text-[#F5EDF0]/85 hover:bg-white/10"
                : "text-[#0D0221]/85 hover:bg-[#0D0221]/8"
            }`}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Voltar ao Íris</span>
          </Link>
          <span
            className={`hidden sm:inline-block h-4 w-px ${
              isDark ? "bg-white/15" : "bg-[#0D0221]/15"
            }`}
            aria-hidden="true"
          />
          <span
            className={`hidden md:inline text-sm font-semibold truncate ${
              isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]"
            }`}
          >
            {currentSlide.criterionLabel} · {formatDurationPt(currentSlide.durationMin)}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Cronômetro de 15 minutos */}
          <div
            role="group"
            aria-label="Cronômetro de 15 minutos da apresentação"
            className={`hidden sm:inline-flex items-center rounded-lg p-0.5 border ${
              isDark
                ? "bg-white/6 border-white/14"
                : "bg-[#0D0221]/5 border-[#0D0221]/12"
            }`}
          >
            <button
              type="button"
              onClick={toggleTimer}
              aria-pressed={timerRunning}
              aria-label={
                timerRunning
                  ? "Pausar cronômetro de 15 minutos (tecla C)"
                  : "Iniciar cronômetro de 15 minutos (tecla C)"
              }
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-mono text-xs sm:text-sm font-bold tabular-nums transition-colors ${
                timerWarning
                  ? "bg-[#C9411F] text-white"
                  : timerRunning
                    ? isDark
                      ? "bg-[#335C67] text-white"
                      : "bg-[#0D0221] text-white"
                    : isDark
                      ? "text-[#F5EDF0]/85 hover:text-white"
                      : "text-[#0D0221]/85 hover:text-[#0D0221]"
              }`}
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{formatTimer(timerSeconds)}</span>
            </button>
            <button
              type="button"
              onClick={resetTimer}
              aria-label="Reiniciar cronômetro para 15 minutos"
              className={`min-h-[40px] min-w-[36px] inline-flex items-center justify-center rounded-md transition-colors ${
                isDark
                  ? "text-[#F5EDF0]/75 hover:bg-white/10 hover:text-white"
                  : "text-[#0D0221]/75 hover:bg-[#0D0221]/10 hover:text-[#0D0221]"
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Seletor unificado de Tema Claro / Escuro */}
          <div
            role="group"
            aria-label="Tema da apresentação"
            className={`inline-flex items-center rounded-lg p-0.5 border ${
              isDark
                ? "bg-white/6 border-white/14"
                : "bg-[#0D0221]/5 border-[#0D0221]/12"
            }`}
          >
            <button
              type="button"
              onClick={() => setDeckTheme("light")}
              aria-pressed={!isDark}
              aria-label="Ativar tema claro nos slides"
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-sm font-bold transition-colors ${
                !isDark
                  ? "bg-white text-[#0D0221]"
                  : "text-[#F5EDF0]/80 hover:text-white"
              }`}
            >
              <Sun className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Claro</span>
            </button>
            <button
              type="button"
              onClick={() => setDeckTheme("dark")}
              aria-pressed={isDark}
              aria-label="Ativar tema escuro nos slides"
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-sm font-bold transition-colors ${
                isDark
                  ? "bg-[#C9411F] text-white"
                  : "text-[#0D0221]/75 hover:text-[#0D0221]"
              }`}
            >
              <Moon className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Escuro</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setOverviewOpen((v) => !v)}
            aria-expanded={overviewOpen}
            aria-label="Abrir índice de slides (tecla G)"
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
              isDark
                ? "text-[#F5EDF0]/85 hover:bg-white/10"
                : "text-[#0D0221]/85 hover:bg-[#0D0221]/8"
            }`}
          >
            <Grid2x2 className="w-4 h-4" aria-hidden="true" />
            <span className="hidden lg:inline">Índice</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Exportar apresentação em PDF"
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
              isDark
                ? "text-[#F5EDF0]/85 hover:bg-white/10"
                : "text-[#0D0221]/85 hover:bg-[#0D0221]/8"
            }`}
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span className="hidden lg:inline">PDF</span>
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={
              isFullscreen
                ? "Sair da tela cheia (tecla F)"
                : "Entrar em tela cheia (tecla F)"
            }
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
              isDark
                ? "text-[#F5EDF0]/85 hover:bg-white/10"
                : "text-[#0D0221]/85 hover:bg-[#0D0221]/8"
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden lg:inline">
              {isFullscreen ? "Sair" : "Tela cheia"}
            </span>
          </button>
        </div>
      </header>

      {/* Palco principal */}
      <main
        id="conteudo-principal"
        className="print:hidden flex-1 flex items-center justify-center px-5 sm:px-10 lg:px-14 py-6 lg:py-8 overflow-y-auto"
      >
        <section
          key={currentSlide.id}
          aria-label={`Slide ${currentSlide.number}: ${currentSlide.title}`}
          className="w-full max-w-7xl mx-auto iris-slide-enter"
        >
          {renderSlideBody(currentSlide.id, isDark, false)}
        </section>
      </main>

      {/* Rodapé de navegação */}
      <footer
        className={`print:hidden px-4 sm:px-8 py-3 border-t ${
          isDark ? "border-white/10" : "border-[#0D0221]/10"
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-sm font-bold tabular-nums">
              {String(currentSlide.number).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
            <div
              className={`hidden sm:block w-36 md:w-56 h-1.5 rounded-full overflow-hidden ${
                isDark ? "bg-white/12" : "bg-[#0D0221]/12"
              }`}
              aria-hidden="true"
            >
              <div
                className="h-full bg-[#C9411F] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span
              className={`hidden lg:inline text-xs font-mono ${
                isDark ? "text-[#F5EDF0]/70" : "text-[#0D0221]/70"
              }`}
            >
              {currentSlide.speakerBlock} · {formatDurationPt(currentSlide.durationMin)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prevSlide}
              disabled={currentIndex === 0}
              aria-label="Slide anterior"
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
                isDark
                  ? "bg-white/10 hover:bg-white/18 text-white"
                  : "bg-[#0D0221]/8 hover:bg-[#0D0221]/14 text-[#0D0221]"
              }`}
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Anterior</span>
            </button>

            <button
              type="button"
              onClick={nextSlide}
              disabled={currentIndex === total - 1}
              aria-label="Próximo slide"
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-[#C9411F] hover:bg-[#B03516] text-white transition-colors disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <span>Próximo</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </footer>

      {/* Índice de slides (tecla G) */}
      {overviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Índice de slides da apresentação"
          className="print:hidden fixed inset-0 z-50 bg-[#0D0221]/92 p-6 sm:p-10 overflow-y-auto"
        >
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-4">
              <h2 className="text-xl font-extrabold text-white">
                Índice da apresentação ({total} slides · {TOTAL_PRESENTATION_MINUTES.toFixed(0)} min)
              </h2>
              <button
                type="button"
                onClick={() => setOverviewOpen(false)}
                aria-label="Fechar índice"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SLIDES_META.map((slide, idx) => {
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => {
                      goTo(idx);
                      setOverviewOpen(false);
                    }}
                    className={`min-h-[96px] text-left rounded-xl p-4 border transition-colors flex flex-col justify-between gap-2 ${
                      isCurrent
                        ? "bg-[#C9411F] text-white border-[#C9411F]"
                        : "bg-[#160A30] text-[#F5EDF0] border-white/12 hover:border-[#9FD0DE]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                      <span>
                        {String(slide.number).padStart(2, "0")} · {formatDurationPt(slide.durationMin)}
                      </span>
                      <span className="font-sans opacity-85 truncate">{slide.group}</span>
                    </div>
                    <p className="text-sm font-bold leading-snug">{slide.title}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Versão completa para PDF */}
      <div className="hidden print:block" aria-hidden="true">
        {SLIDES_META.map((slide) => (
          <section
            key={`print-${slide.id}`}
            className={`iris-print-slide px-10 py-8 flex flex-col justify-between ${
              isDark
                ? "bg-[#0D0221] text-[#F5EDF0]"
                : "bg-[#F5EDF0] text-[#0D0221]"
            }`}
          >
            <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col justify-center">
              {renderSlideBody(slide.id, isDark, true)}
            </div>
            <div
              className={`max-w-7xl mx-auto w-full pt-3 mt-4 border-t flex items-center justify-between text-xs font-mono ${
                isDark
                  ? "border-white/12 text-[#F5EDF0]/65"
                  : "border-[#0D0221]/12 text-[#0D0221]/65"
              }`}
            >
              <span>Plataforma Íris · Grupo 3 · RES IA ELD UNB</span>
              <span>
                {slide.criterionLabel} · {String(slide.number).padStart(2, "0")} / {String(total).padStart(2, "0")}
              </span>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
