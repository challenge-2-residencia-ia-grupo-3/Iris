"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Container,
  ExternalLink,
  GitBranch,
  Grid2x2,
  HelpCircle,
  Maximize2,
  Minimize2,
  Moon,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import { IrisEyeMark } from "@/components/IrisEyeMark";
import { useAccessibility } from "@/contexts/AccessibilityContext";
import {
  ARCHITECTURAL_DECISIONS,
  BUILD_VS_BUY_GROUPS,
  COST_SCENARIOS,
  ERROR_ANALYSIS_ITEMS,
  PRESENTATION_TIME_PLAN,
  RAG_METRICS_DETAIL,
  RNF_VALIDATION_ROWS,
  SLIDES_META,
  SUCCESS_CRITERIA_ITEMS,
  TEAM_MEMBERS,
  TOTAL_PRESENTATION_MINUTES,
  type SlideMeta,
} from "./slidesData";
import {
  ArchitectureDiagramNative,
  BaselinesChartGrid,
  MultiAgentPipelineStatic,
  ProductionDemoGallery,
  ProductionTelemetryBoard,
  ScaffoldingDemoWidget,
} from "./SlideVisuals";
import { GlossarySlide, QuizSlide } from "./SupportSlides";

const FIFTEEN_MIN_SECONDS = 15 * 60;

function formatTimer(seconds: number): string {
  const isOvertime = seconds < 0;
  const abs = Math.abs(seconds);
  const mins = Math.floor(abs / 60);
  const secs = abs % 60;
  return `${isOvertime ? "+" : ""}${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatDurationPt(minutes: number): string {
  if (minutes === 0) return "apoio";
  if (Number.isInteger(minutes)) return `${minutes} min`;
  return `${minutes.toFixed(minutes * 4 % 2 === 0 ? 1 : 2).replace(".", ",")} min`;
}

function parseSlideHash(hash: string, total: number): number | null {
  const match = hash.match(/^#slide-(\d+)$/);
  if (!match) return null;
  const parsed = Number.parseInt(match[1], 10) - 1;
  if (Number.isNaN(parsed) || parsed < 0 || parsed >= total) return null;
  return parsed;
}

function renderSlideBody(slideId: string, isDark: boolean, printMode = false) {
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/88" : "text-[#0D0221]/85";
  const mutedCls = isDark ? "text-[#F5EDF0]/72" : "text-[#0D0221]/72";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";
  const goodCls = isDark ? "text-[#7CE0AE]" : "text-[#1E5E42]";
  const borderCls = isDark ? "border-white/15" : "border-[#0D0221]/14";
  const divideCls = isDark ? "divide-white/14" : "divide-[#0D0221]/12";
  const surfaceCls = isDark
    ? "bg-[#160A30] border-white/15"
    : "bg-white border-[#0D0221]/14";
  const subSurfaceCls = isDark ? "bg-white/6" : "bg-[#F5EDF0]/85";

  switch (slideId) {
    case "capa":
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1
              className={`text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-[-0.03em] leading-[1.03] text-balance ${titleCls}`}
            >
              Plataforma Íris
            </h1>
            <p className={`text-xl sm:text-2xl leading-relaxed max-w-[44ch] ${bodyCls}`}>
              Adaptação pedagógica cirúrgica guiada por evidências científicas para estudantes com barreiras funcionais, preservando o rigor curricular sem armazenar dados de alunos.
            </p>
            <div className={`pt-5 border-t space-y-1.5 text-base ${borderCls} ${bodyCls}`}>
              <p className={`font-bold ${titleCls}`}>
                Residência em IA — Grupo 3 · Turma 1 (14/12)
              </p>
              <p>UnB · Lab Livre · Instituto Eldorado · Softex · MCTI</p>
              <p className={`text-sm pt-1 ${mutedCls}`}>{TEAM_MEMBERS.join(" · ")}</p>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center lg:items-end justify-center">
            <IrisEyeMark className="w-56 sm:w-68 lg:w-76 h-auto" />
          </div>
        </div>
      );

    case "problema-contraste":
      return (
        <div className="space-y-5">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.7rem] font-extrabold tracking-[-0.025em] leading-[1.08] max-w-[28ch] text-balance ${titleCls}`}
          >
            Adaptar atividades sem empobrecer o currículo nem expor o estudante
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className={`rounded-2xl border p-5 space-y-3.5 ${surfaceCls}`}>
              <h2 className={`text-lg sm:text-xl font-extrabold flex items-center gap-2 ${warmCls}`}>
                <ShieldAlert className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                Chat genérico (o risco hoje)
              </h2>
              <div
                className={`rounded-xl p-4 font-mono text-xs sm:text-sm space-y-2 ${
                  isDark ? "bg-black/40 text-[#F5EDF0]/90" : "bg-[#FFF5F2] text-[#0D0221]"
                }`}
              >
                <p className={warmCls}>
                  Entrada: &ldquo;Adapte para o João Silva (TDAH): 2x + 6 = 14...&rdquo;
                </p>
                <p>
                  Saída típica: &ldquo;Passe o 6 subtraindo (14 − 6 = 8) e divida por 2 para achar x = 4!&rdquo;
                </p>
              </div>
              <ul className={`space-y-1.5 text-sm sm:text-base list-disc pl-5 ${bodyCls}`}>
                <li><strong className={titleCls}>Efeito muleta:</strong> infantiliza o texto e entrega a resposta pelo aluno.</li>
                <li><strong className={titleCls}>Risco LGPD Art. 14:</strong> expõe nome, escola e laudo de menores em nuvem.</li>
              </ul>
            </div>

            <div className={`rounded-2xl border p-5 space-y-3.5 ${surfaceCls}`}>
              <h2 className={`text-lg sm:text-xl font-extrabold flex items-center gap-2 ${goodCls}`}>
                <ShieldCheck className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                Plataforma Íris (a proposta)
              </h2>
              <div
                className={`rounded-xl p-4 font-mono text-xs sm:text-sm space-y-2 ${
                  isDark ? "bg-black/40 text-[#F5EDF0]/90" : "bg-[#ECFDF5] text-[#0D0221]"
                }`}
              >
                <p className={tealCls}>
                  PII mascarado localmente: &ldquo;[ESTUDANTE] · [ESCOLA]&rdquo;
                </p>
                <p>
                  Saída cirúrgica: 1. Resolva 2x + 6 = 14 · 2. Verifique substituindo x.
                </p>
              </div>
              <ul className={`space-y-1.5 text-sm sm:text-base list-disc pl-5 ${bodyCls}`}>
                <li><strong className={titleCls}>Público-alvo:</strong> docentes da educação básica e especialistas AEE (sem laudo).</li>
                <li><strong className={titleCls}>Impacto:</strong> menos sobrecarga docente, <span className="font-mono font-bold">TRCC ≥ 95%</span> e Zero-Database de alunos.</li>
              </ul>
            </div>
          </div>
        </div>
      );

    case "por-que-ia-metas":
      return (
        <div className="space-y-6">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.7rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Por que ML + RAG + LLMs — e nossas metas de sucesso
          </h1>

          <div className={`grid grid-cols-1 md:grid-cols-3 gap-5 pb-5 border-b ${borderCls}`}>
            <div className="space-y-1">
              <p className={`font-mono text-2xl sm:text-3xl font-extrabold ${goodCls}`}>32% → 0%</p>
              <h2 className={`text-base font-extrabold ${titleCls}`}>Fatos inventados com RAG</h2>
              <p className={`text-sm leading-snug ${bodyCls}`}>
                LLMs interpretam enunciados variados; o RAG ancora cada estratégia em evidências DUA/MEC.
              </p>
            </div>
            <div className="space-y-1">
              <p className={`font-mono text-2xl sm:text-3xl font-extrabold ${tealCls}`}>OCR + Voz</p>
              <h2 className={`text-base font-extrabold ${titleCls}`}>ML local em memória</h2>
              <p className={`text-sm leading-snug ${bodyCls}`}>
                Tesseract, faster-whisper, Qwen3 e mminilm processam atividades, provas e áudio sem nuvem externa.
              </p>
            </div>
            <div className="space-y-1">
              <p className={`font-mono text-2xl sm:text-3xl font-extrabold ${warmCls}`}>TRCC ≥ 95%</p>
              <h2 className={`text-base font-extrabold ${titleCls}`}>Auditoria determinística</h2>
              <p className={`text-sm leading-snug ${bodyCls}`}>
                Regras LCS + Auditor fail-closed impedem simplificação excessiva ou entrega de gabarito.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {SUCCESS_CRITERIA_ITEMS.map((item) => (
              <div key={item.code} className={`rounded-xl border p-3.5 space-y-1 ${surfaceCls}`}>
                <p className={`font-mono text-xs font-bold ${tealCls}`}>{item.code}</p>
                <p className={`text-sm font-extrabold leading-tight ${titleCls}`}>{item.shortTitle}</p>
                <p className={`font-mono text-xs sm:text-sm font-extrabold ${warmCls}`}>{item.metric}</p>
                <p className={`text-xs leading-snug ${mutedCls}`}>{item.verification}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case "arquitetura-fluxo":
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Arquitetura end-to-end e fluxo Zero-Retention
            </h1>
            <span className={`font-mono text-xs sm:text-sm font-bold ${tealCls}`}>
              Stateless para alunos · Contratos Pydantic
            </span>
          </div>
          <ArchitectureDiagramNative isDark={isDark} printMode={printMode} />
        </div>
      );

    case "multiagentes":
      return (
        <div className="space-y-5">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Orquestração sequencial de 4 agentes especializados
          </h1>
          <MultiAgentPipelineStatic isDark={isDark} printMode={printMode} />
        </div>
      );

    case "decisoes-adrs":
      return (
        <div className="space-y-5">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Decisões arquiteturais e alternativas descartadas
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ARCHITECTURAL_DECISIONS.map((item) => (
              <div key={item.adr} className={`rounded-2xl border p-5 space-y-2 ${surfaceCls}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className={`text-lg font-extrabold ${titleCls}`}>{item.topic}</h2>
                  <span className={`font-mono text-xs font-extrabold ${warmCls}`}>{item.adr}</span>
                </div>
                <p className={`text-sm sm:text-base font-bold ${goodCls}`}>
                  ✓ Escolhida: {item.chosen}
                </p>
                <p className={`text-sm ${mutedCls}`}>
                  ✕ Descartada: {item.rejected}
                </p>
                <p className={`text-sm leading-snug pt-1 ${bodyCls}`}>{item.why}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case "demo-producao":
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.55rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Jornada real em produção: 5 etapas e acessibilidade
            </h1>
            {!printMode && (
              <Link
                href="/etapa-1"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C9411F] hover:bg-[#B03516] text-white text-sm font-bold transition-colors"
              >
                <span>Abrir ao vivo (nova aba)</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
          </div>
          <ProductionDemoGallery isDark={isDark} printMode={printMode} />
        </div>
      );

    case "demo-andaime":
      return (
        <div className="space-y-4">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Calibração ao vivo do andaime cognitivo em 3 níveis
          </h1>
          <ScaffoldingDemoWidget isDark={isDark} printMode={printMode} />
        </div>
      );

    case "producao-cicd":
      return (
        <div className="space-y-5">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Pipeline CI/CD, containers e deploy contínuo em nuvem
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className={`rounded-2xl border p-5 space-y-3 ${surfaceCls}`}>
              <div className="flex items-center justify-between">
                <h2 className={`text-lg font-extrabold flex items-center gap-2 ${titleCls}`}>
                  <GitBranch className={`w-5 h-5 ${tealCls}`} aria-hidden="true" />
                  1. CI/CD (GitHub Actions)
                </h2>
              </div>
              <p className={`font-mono text-lg font-extrabold ${warmCls}`}>2.031+ testes no PR</p>
              <ul className={`space-y-1.5 text-sm leading-snug list-disc pl-4 ${bodyCls}`}>
                <li><strong className={titleCls}>Backend:</strong> <span className="font-mono">uv lock --check</span>, AST Zero-DB (0 violações) e 1.678 pytest.</li>
                <li><strong className={titleCls}>Postgres Real:</strong> container <span className="font-mono">pgvector:pg16</span> + E2E Playwright com OCR/Voz.</li>
                <li><strong className={titleCls}>Noturno:</strong> <span className="font-mono">nightly-quality.yml</span> (04:00 UTC) audita LangGraph e warnings.</li>
              </ul>
            </div>

            <div className={`rounded-2xl border p-5 space-y-3 ${surfaceCls}`}>
              <h2 className={`text-lg font-extrabold flex items-center gap-2 ${titleCls}`}>
                <Container className={`w-5 h-5 ${warmCls}`} aria-hidden="true" />
                2. Containers (Docker)
              </h2>
              <p className={`font-mono text-lg font-extrabold ${tealCls}`}>make up em 1 comando</p>
              <ul className={`space-y-1.5 text-sm leading-snug list-disc pl-4 ${bodyCls}`}>
                <li><strong className={titleCls}>Compose:</strong> orquestra <span className="font-mono">pgvector:pg16</span>, backend, frontend e perfil <span className="font-mono">ollama</span>.</li>
                <li><strong className={titleCls}>Backend:</strong> <span className="font-mono">python:3.12-slim</span>, non-root UID 1000, <span className="font-mono">INSTALL_TORCH_CPU</span> (evita 3,5 GB CUDA).</li>
                <li><strong className={titleCls}>Frontend:</strong> multi-stage <span className="font-mono">node:24-alpine</span> em modo <span className="font-mono">standalone</span> com healthcheck.</li>
              </ul>
            </div>

            <div className={`rounded-2xl border p-5 space-y-3 ${surfaceCls}`}>
              <h2 className={`text-lg font-extrabold flex items-center gap-2 ${titleCls}`}>
                <ExternalLink className={`w-5 h-5 ${tealCls}`} aria-hidden="true" />
                3. Deploy Contínuo (ADR-13)
              </h2>
              <p className={`font-mono text-lg font-extrabold ${goodCls}`}>dev → main protegido</p>
              <ul className={`space-y-1.5 text-sm leading-snug list-disc pl-4 ${bodyCls}`}>
                <li><strong className={titleCls}>Regra:</strong> <span className="font-mono">enforce-pr-source.yml</span> bloqueia promoção fora de <span className="font-mono">dev → main</span>.</li>
                <li><strong className={titleCls}>App:</strong> Vercel Hobby (Next.js + previews) + Render Free (FastAPI + <span className="font-mono">uv</span> + BM25).</li>
                <li><strong className={titleCls}>Dados &amp; Docs:</strong> Supabase (<span className="font-mono">sa-east-1</span>, Pooler :5432, RLS) e GitHub Pages.</li>
              </ul>
            </div>
          </div>
        </div>
      );

    case "custos-build-buy":
      return (
        <div className="space-y-5">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Análise de custos e decisões construir vs. comprar
          </h1>

          {/* Todos os 3 cenários sempre visíveis (inclusive no PDF) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {COST_SCENARIOS.map((sc, idx) => (
              <div
                key={sc.id}
                className={`rounded-2xl border p-4 space-y-2 ${surfaceCls}`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className={`text-base font-extrabold ${titleCls}`}>{sc.label}</h2>
                  {idx === 0 && (
                    <span className={`font-mono text-xs font-bold ${goodCls}`}>Em produção</span>
                  )}
                </div>
                <div className="flex items-baseline gap-3 font-mono tabular-nums">
                  <span className={`text-xl font-extrabold ${tealCls}`}>{sc.infraCost}</span>
                  <span className={`text-sm font-bold ${warmCls}`}>{sc.perExamCost}</span>
                </div>
                <p className={`font-mono text-xs font-semibold ${tealCls}`}>{sc.ragMode}</p>
                <p className={`text-xs sm:text-sm leading-snug ${bodyCls}`}>{sc.summary}</p>
              </div>
            ))}
          </div>

          {/* Construir vs. Open-Source vs. Comprar */}
          <div className={`grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t ${borderCls}`}>
            {BUILD_VS_BUY_GROUPS.map((grp) => (
              <div key={grp.category} className="space-y-1">
                <h2
                  className={`text-base font-extrabold ${
                    grp.category === "Construir"
                      ? warmCls
                      : grp.category === "Open-Source Local"
                        ? tealCls
                        : titleCls
                  }`}
                >
                  {grp.category}
                </h2>
                <p className={`text-sm font-semibold leading-snug ${titleCls}`}>{grp.items}</p>
                <p className={`text-xs sm:text-sm leading-snug ${mutedCls}`}>{grp.reason}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case "monitoramento-logs":
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Observabilidade Zero-PII e resiliência fail-closed
            </h1>
            <span className={`font-mono text-xs sm:text-sm font-bold ${tealCls}`}>
              Logger em memória · X-Trace-Id
            </span>
          </div>

          <ProductionTelemetryBoard isDark={isDark} printMode={printMode} />

          <div className={`rounded-xl px-5 py-3.5 text-sm sm:text-base leading-relaxed ${subSurfaceCls} ${bodyCls}`}>
            <strong className={warmCls}>Caso real em produção (trace 73c2798f4f29):</strong>{" "}
            quando a API externa devolveu <span className="font-mono font-bold">HTTP 401</span> ao vivo, o orquestrador evitou erro 500, ativou a reserva determinística com 9 fontes RAG e travou a exportação exigindo revisão docente.
          </div>
        </div>
      );

    case "drift-retreino":
      return (
        <div className="space-y-5">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Detecção de drift e ciclo de atualização sem fine-tuning
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className={`rounded-2xl border p-6 space-y-3.5 ${surfaceCls}`}>
              <h2 className={`text-xl font-extrabold flex items-center gap-2 ${warmCls}`}>
                <ShieldCheck className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                Detecção de drift sem dados de alunos
              </h2>
              <p className={`text-sm ${mutedCls}`}>
                Sinais operacionais agregados (Zero-PII) que disparam investigação:
              </p>
              <ul className={`space-y-2.5 text-sm sm:text-base leading-snug list-disc pl-5 ${bodyCls}`}>
                <li><strong className={titleCls}>Drift de geração:</strong> alta na taxa de reprovação do Auditor (<span className="font-mono">TRCC &lt; 0,95</span>) ou de acionamento da reserva.</li>
                <li><strong className={titleCls}>Drift de domínio/RAG:</strong> queda sustentada em <span className="font-mono">rerank_top1_score</span> e aumento de recusas fora da base.</li>
                <li><strong className={titleCls}>Drift de latência/custo:</strong> desvio em <span className="font-mono">inference_ms</span> e <span className="font-mono">total_tokens</span> após updates de modelo.</li>
              </ul>
            </div>

            <div className={`rounded-2xl border p-6 space-y-3.5 ${surfaceCls}`}>
              <h2 className={`text-xl font-extrabold flex items-center gap-2 ${tealCls}`}>
                <RefreshCw className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                Estratégia de atualização e retreino
              </h2>
              <p className={`text-sm ${mutedCls}`}>
                Sem fine-tuning no MVP (custo zero de treino e proteção LGPD):
              </p>
              <ul className={`space-y-2.5 text-sm sm:text-base leading-snug list-disc pl-5 ${bodyCls}`}>
                <li><strong className={titleCls}>Curadoria do corpus RAG:</strong> novos documentos MEC/DUA reindexados de forma reproduzível via <span className="font-mono">banco_pg.py</span>.</li>
                <li><strong className={titleCls}>Expansão modular:</strong> inclusão de TEA e Dislexia no catálogo JSON SSOT sem alterar código dos agentes.</li>
                <li><strong className={titleCls}>Gate de regressão:</strong> rodar <span className="font-mono">iris.eval.bateria_final</span> + âncora humana antes de promover prompt ou LLM.</li>
              </ul>
            </div>
          </div>
        </div>
      );

    case "avaliacao-baselines":
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Avaliação: comparação controlada com baselines
            </h1>
            <span className={`font-mono text-xs sm:text-sm font-bold ${tealCls}`}>
              Semana 3 pré-registrado · ADR-05 · ADR-11
            </span>
          </div>
          <BaselinesChartGrid isDark={isDark} printMode={printMode} />
        </div>
      );

    case "avaliacao-rnf-erros":
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Resultados vs. critérios (RNF) e análise de erros
            </h1>
            <span className={`font-mono text-xs sm:text-sm font-bold ${tealCls}`}>
              1.678 testes backend · 354 front/WCAG · 0 violações Zero-DB de alunos
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            <div className={`md:col-span-6 rounded-2xl border divide-y ${surfaceCls} ${divideCls}`}>
              {RNF_VALIDATION_ROWS.map((row) => (
                <div
                  key={row.code}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className={`font-mono font-extrabold ${titleCls}`}>{row.code}</p>
                    <p className={`text-xs ${mutedCls}`}>Meta: {row.target}</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-mono font-bold ${titleCls}`}>{row.measured}</p>
                    {row.status === "conforme" ? (
                      <span className={`inline-flex items-center gap-1 text-xs font-bold ${goodCls}`}>
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Conforme
                      </span>
                    ) : (
                      <span className={`inline-flex items-center gap-1 text-xs font-bold ${warmCls}`}>
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        Em aberto
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className={`md:col-span-6 rounded-2xl border p-5 space-y-4 ${surfaceCls}`}>
              <h2 className={`text-base sm:text-lg font-extrabold ${titleCls}`}>
                Principais erros mapeados e gargalo de tokens (31,7k)
              </h2>

              <div className="space-y-2.5">
                {ERROR_ANALYSIS_ITEMS.map((err) => (
                  <div key={err.title} className={`rounded-xl p-3 ${subSurfaceCls}`}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className={`text-sm font-extrabold ${titleCls}`}>{err.title}</span>
                      <span className={`font-mono text-xs font-extrabold ${warmCls}`}>{err.stat}</span>
                    </div>
                    <p className={`text-xs sm:text-sm mt-0.5 ${bodyCls}`}>{err.mitigation}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className={bodyCls}>Estrategista RAG (63%)</span>
                  <span className={mutedCls}>Auditor 21% · Extrator 16%</span>
                </div>
                <div className={`h-3 rounded-full overflow-hidden flex ${isDark ? "bg-white/10" : "bg-[#0D0221]/10"}`}>
                  <div className="h-full bg-[#C9411F]" style={{ width: "63%" }} />
                  <div className="h-full bg-[#335C67]" style={{ width: "21%" }} />
                  <div className="h-full bg-[#9FD0DE]" style={{ width: "16%" }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      );

    case "limitacoes-ancora":
      return (
        <div className="space-y-5">
          <h1
            className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Âncora humana e limitações declaradas
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div
              className={`md:col-span-6 rounded-2xl p-6 space-y-4 border ${
                isDark
                  ? "bg-[#160A30] border-white/15 text-[#F5EDF0]"
                  : "bg-[#0D0221] border-[#0D0221] text-[#F5EDF0]"
              }`}
            >
              <h2 className="text-xl font-extrabold text-white">
                Concordância humano × juiz LLM (âncora #108)
              </h2>
              <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-xs font-sans text-[#F5EDF0]/80">Frases avaliadas</p>
                  <p className="text-2xl font-extrabold text-white mt-1">
                    {RAG_METRICS_DETAIL.humanAnchor.labeled}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="text-xs font-sans text-[#F5EDF0]/80">Cohen&apos;s Kappa</p>
                  <p className="text-2xl font-extrabold text-[#F28C6B] mt-1">
                    {RAG_METRICS_DETAIL.humanAnchor.kappaRange}
                  </p>
                </div>
              </div>
              <p className="text-sm sm:text-base leading-relaxed text-[#F5EDF0]/90">
                {RAG_METRICS_DETAIL.humanAnchor.conclusion}
              </p>
            </div>

            <div className="md:col-span-6 space-y-4">
              <h2 className={`text-xl font-extrabold ${titleCls}`}>
                O que ainda precisa de validação pós-MVP
              </h2>
              <ul className={`space-y-3 text-base leading-relaxed list-disc pl-5 ${bodyCls}`}>
                <li>
                  <strong className={titleCls}>Compreensão leitora real:</strong> ΔASL mede estrutura de frase, ainda sem estudo controlado com estudantes em sala.
                </li>
                <li>
                  <strong className={titleCls}>Latência em produção:</strong> RNF-07 foi medido apenas no Ollama local; falta benchmark formal na API Claude Haiku.
                </li>
                <li>
                  <strong className={titleCls}>Tecnologias assistivas:</strong> auditoria manual pendente com NVDA, VoiceOver e zoom 200% além do <span className="font-mono">axe-core</span>.
                </li>
              </ul>
            </div>
          </div>
        </div>
      );

    case "encerramento":
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1
              className={`text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.03em] leading-[1.06] text-balance ${titleCls}`}
            >
              Autonomia para o estudante, controle para o docente
            </h1>

            <div className="space-y-2">
              <h2 className={`text-base font-extrabold ${tealCls}`}>
                Próximos passos imediatos
              </h2>
              <ul className={`space-y-1.5 text-base list-disc pl-5 ${bodyCls}`}>
                <li>Comprimir contexto do Estrategista RAG (−60% tokens, RNF-08).</li>
                <li>Executar benchmark formal de latência na API Claude Haiku (RNF-07).</li>
                <li>Expandir validação humana com professores de AEE e estudantes reais.</li>
              </ul>
            </div>

            {!printMode && (
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/etapa-1"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C9411F] hover:bg-[#B03516] text-white text-sm font-bold transition-colors"
                >
                  <span>Abrir demonstração ao vivo</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 flex flex-col items-center lg:items-end gap-5">
            <IrisEyeMark className="w-52 sm:w-60 h-auto" />
            <div className={`text-center lg:text-right text-sm space-y-1.5 ${mutedCls}`}>
              <p className={`font-extrabold text-base ${titleCls}`}>
                Grupo 3 · Residência em IA (Turma 1)
              </p>
              <p className={bodyCls}>{TEAM_MEMBERS.join(" · ")}</p>
              <p className={`font-mono font-bold pt-1 ${tealCls}`}>iris-two-tan.vercel.app</p>
            </div>
          </div>
        </div>
      );

    case "glossario":
      return <GlossarySlide isDark={isDark} printMode={printMode} />;

    case "quiz":
      return <QuizSlide isDark={isDark} printMode={printMode} />;

    default:
      return null;
  }
}

export function IrisDeck() {
  const { isOpen: isA11yCenterOpen, preferences: a11yPrefs, effectiveDarkMode } =
    useAccessibility();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [deckTheme, setDeckTheme] = useState<"dark" | "light">("dark");
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [presenterHudOpen, setPresenterHudOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(FIFTEEN_MIN_SECONDS);
  const [timerRunning, setTimerRunning] = useState(false);

  const deckRef = useRef<HTMLDivElement>(null);
  const overviewTriggerRef = useRef<HTMLButtonElement>(null);
  const overviewDialogRef = useRef<HTMLDivElement>(null);
  const helpTriggerRef = useRef<HTMLButtonElement>(null);
  const helpDialogRef = useRef<HTMLDivElement>(null);

  const total = SLIDES_META.length;
  const currentSlide: SlideMeta = SLIDES_META[currentIndex];
  const isDark = a11yPrefs.highContrast ? effectiveDarkMode : deckTheme === "dark";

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

  const closeOverview = useCallback(() => {
    setOverviewOpen(false);
    window.setTimeout(() => overviewTriggerRef.current?.focus(), 0);
  }, []);

  const closeHelp = useCallback(() => {
    setHelpOpen(false);
    window.setTimeout(() => helpTriggerRef.current?.focus(), 0);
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

  // Cronômetro regressivo de 15 min com contagem de overtime (+MM:SS)
  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setTimerSeconds((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  // Sincroniza slide inicial e alterações no hash (#slide-N)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncFromHash = () => {
      const idx = parseSlideHash(window.location.hash, total);
      if (idx !== null) setCurrentIndex(idx);
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [total]);

  const handlePrint = useCallback(() => {
    flushSync(() => setIsPrinting(true));
    window.print();
  }, []);

  // Monta os 16 slides de impressão sob demanda (Ctrl+P ou botão PDF) sem poluir o DOM ao vivo
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onBeforePrint = () => flushSync(() => setIsPrinting(true));
    const onAfterPrint = () => setIsPrinting(false);
    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
    };
  }, []);

  // Monitora tela cheia
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Focus trap + foco inicial nos diálogos (Índice e Atalhos)
  useEffect(() => {
    const activeDialog = overviewOpen
      ? overviewDialogRef.current
      : helpOpen
        ? helpDialogRef.current
        : null;
    if (!activeDialog) return;

    const focusables = activeDialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    );
    focusables[0]?.focus();

    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    activeDialog.addEventListener("keydown", trapFocus);
    return () => activeDialog.removeEventListener("keydown", trapFocus);
  }, [overviewOpen, helpOpen]);

  // Atalhos de teclado da apresentação (sem sequestrar Ctrl/Cmd/Alt nem conflitar com tabs/modais)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isA11yCenterOpen) return;

      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (isEditable) return;

      if (event.key === "Escape") {
        if (overviewOpen) {
          event.preventDefault();
          closeOverview();
          return;
        }
        if (helpOpen) {
          event.preventDefault();
          closeHelp();
          return;
        }
      }

      if (event.key === "?") {
        event.preventDefault();
        if (helpOpen) closeHelp();
        else {
          setOverviewOpen(false);
          setHelpOpen(true);
        }
        return;
      }

      if (event.key === "g" || event.key === "G") {
        event.preventDefault();
        if (overviewOpen) closeOverview();
        else {
          setHelpOpen(false);
          setOverviewOpen(true);
        }
        return;
      }

      if (event.key === "p" || event.key === "P") {
        event.preventDefault();
        setPresenterHudOpen((prev) => !prev);
        return;
      }

      if (event.key === "t" || event.key === "T") {
        event.preventDefault();
        toggleTheme();
        return;
      }

      if (event.key === "c" || event.key === "C") {
        event.preventDefault();
        setPresenterHudOpen(true);
        toggleTimer();
        return;
      }

      if (event.key === "f" || event.key === "F") {
        event.preventDefault();
        void toggleFullscreen();
        return;
      }

      if (overviewOpen || helpOpen) return;

      // Respeita navegação por setas dentro de role="tab" (WAI-ARIA)
      if (target instanceof HTMLElement && target.getAttribute("role") === "tab") return;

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
    closeHelp,
    closeOverview,
    goTo,
    helpOpen,
    isA11yCenterOpen,
    nextSlide,
    overviewOpen,
    prevSlide,
    toggleFullscreen,
    toggleTheme,
    toggleTimer,
    total,
  ]);

  const progressPct = ((currentIndex + 1) / total) * 100;
  const timerOvertime = timerSeconds < 0;
  const timerWarning = timerSeconds <= 120;

  return (
    <div
      ref={deckRef}
      className={`iris-deck-shell min-h-[100dvh] lg:h-[100dvh] print:h-auto flex flex-col justify-between transition-colors duration-200 ${
        isDark
          ? "bg-[#0D0221] text-[#F5EDF0] selection:bg-[#C9411F] selection:text-white"
          : "bg-[#F5EDF0] text-[#0D0221] selection:bg-[#0D0221] selection:text-white"
      }`}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Slide {currentSlide.number} de {total}: {currentSlide.title}
      </div>

      {/* Cabeçalho enxuto (todos os botões >= 44px) */}
      <header
        className={`print:hidden px-4 sm:px-8 py-2.5 flex items-center justify-between gap-3 border-b ${
          isDark ? "border-white/10" : "border-[#0D0221]/10"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/etapa-1"
            onClick={(event) => {
              if (
                typeof window !== "undefined" &&
                window.history.length > 1 &&
                document.referrer.startsWith(window.location.origin)
              ) {
                event.preventDefault();
                window.history.back();
              }
            }}
            className={`min-h-[44px] inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold transition-colors ${
              isDark
                ? "text-[#F5EDF0]/90 hover:bg-white/10"
                : "text-[#0D0221]/90 hover:bg-[#0D0221]/8"
            }`}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Voltar ao Íris</span>
          </Link>
          <span
            className={`hidden md:inline-block h-4 w-px ${
              isDark ? "bg-white/15" : "bg-[#0D0221]/15"
            }`}
            aria-hidden="true"
          />
          <span
            className={`hidden md:inline text-sm font-semibold truncate ${
              isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]"
            }`}
          >
            {currentSlide.criterionLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {!a11yPrefs.highContrast && (
            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={isDark}
              aria-label={isDark ? "Ativar tema claro nos slides (tecla T)" : "Ativar tema escuro nos slides (tecla T)"}
              className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
                isDark
                  ? "text-[#F5EDF0]/90 hover:bg-white/10"
                  : "text-[#0D0221]/90 hover:bg-[#0D0221]/8"
              }`}
            >
              {isDark ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{isDark ? "Claro" : "Escuro"}</span>
            </button>
          )}

          <button
            ref={overviewTriggerRef}
            type="button"
            onClick={() => setOverviewOpen(true)}
            aria-expanded={overviewOpen}
            aria-label="Abrir índice de slides (tecla G)"
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
              isDark
                ? "text-[#F5EDF0]/90 hover:bg-white/10"
                : "text-[#0D0221]/90 hover:bg-[#0D0221]/8"
            }`}
          >
            <Grid2x2 className="w-4 h-4" aria-hidden="true" />
            <span className="hidden lg:inline">Índice</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            aria-label="Exportar apresentação em PDF (tema claro otimizado)"
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
              isDark
                ? "text-[#F5EDF0]/90 hover:bg-white/10"
                : "text-[#0D0221]/90 hover:bg-[#0D0221]/8"
            }`}
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span className="hidden lg:inline">PDF</span>
          </button>

          <button
            ref={helpTriggerRef}
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-expanded={helpOpen}
            aria-label="Atalhos e modo apresentador (tecla ?)"
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-colors ${
              isDark
                ? "text-[#F5EDF0]/90 hover:bg-white/10"
                : "text-[#0D0221]/90 hover:bg-[#0D0221]/8"
            }`}
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={
              isFullscreen
                ? "Sair da tela cheia (tecla F)"
                : "Entrar em tela cheia (tecla F)"
            }
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${
              isDark
                ? "text-[#F5EDF0]/90 hover:bg-white/10"
                : "text-[#0D0221]/90 hover:bg-[#0D0221]/8"
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden lg:inline">{isFullscreen ? "Sair" : "Tela cheia"}</span>
          </button>
        </div>
      </header>

      {/* HUD do Apresentador opcional (tecla P — oculto por padrão no palco limpo) */}
      {presenterHudOpen && (
        <aside
          aria-label="Painel do apresentador (cronômetro e ritmo)"
          className={`print:hidden px-4 sm:px-8 py-2 border-b text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3 ${
            isDark
              ? "bg-[#160A30] border-white/14 text-[#F5EDF0]"
              : "bg-white border-[#0D0221]/14 text-[#0D0221]"
          }`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleTimer}
              aria-pressed={timerRunning}
              aria-label={
                timerRunning
                  ? "Pausar cronômetro de 15 minutos (tecla C)"
                  : "Iniciar cronômetro de 15 minutos (tecla C)"
              }
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono font-bold tabular-nums transition-colors ${
                timerOvertime
                  ? "bg-[#991B1B] text-white"
                  : timerWarning
                    ? "bg-[#C9411F] text-white"
                    : isDark
                      ? "bg-white/10 text-white hover:bg-white/18"
                      : "bg-[#0D0221] text-white"
              }`}
            >
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>{formatTimer(timerSeconds)}</span>
              {timerOvertime && <span className="font-sans text-xs">excedido</span>}
            </button>

            <button
              type="button"
              onClick={resetTimer}
              aria-label="Reiniciar cronômetro para 15 minutos"
              className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border ${
                isDark ? "border-white/15 hover:bg-white/10" : "border-[#0D0221]/15 hover:bg-[#0D0221]/8"
              }`}
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>

            <span className="font-mono font-semibold">
              {currentSlide.speakerBlock} · meta deste slide: {formatDurationPt(currentSlide.durationMin)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {PRESENTATION_TIME_PLAN.map((slot) => (
              <span
                key={slot.block}
                className={`px-2 py-1 rounded font-mono ${
                  slot.block === currentSlide.speakerBlock
                    ? "bg-[#C9411F] text-white font-bold"
                    : isDark
                      ? "bg-white/8 text-[#F5EDF0]/80"
                      : "bg-[#0D0221]/8 text-[#0D0221]/80"
                }`}
              >
                {slot.block} ({slot.slides}): {slot.durationLabel}
              </span>
            ))}
          </div>
        </aside>
      )}

      {/* Palco principal — items-start + my-auto impede corte irreversível no topo em projetores 720p */}
      <main
        id="conteudo-principal"
        className="print:hidden flex-1 flex items-start justify-center px-5 sm:px-10 lg:px-14 py-4 lg:py-6 overflow-y-auto"
      >
        <section
          key={currentSlide.id}
          aria-label={`Slide ${currentSlide.number}: ${currentSlide.title}`}
          className="w-full max-w-7xl mx-auto my-auto iris-slide-enter"
        >
          {renderSlideBody(currentSlide.id, isDark, false)}
        </section>
      </main>

      {/* Rodapé limpo */}
      <footer
        className={`print:hidden px-4 sm:px-8 py-2.5 border-t ${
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

      {/* Modal de Índice de Slides (tecla G) com focus trap e clique no backdrop */}
      {overviewOpen && (
        <div
          className="print:hidden fixed inset-0 z-50 bg-[#0D0221]/90 p-6 sm:p-10 overflow-y-auto"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeOverview();
          }}
        >
          <div
            ref={overviewDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Índice de slides da apresentação"
            className="max-w-5xl mx-auto space-y-6"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-4">
              <h2 className="text-xl font-extrabold text-white">
                Índice da apresentação ({total} slides · {TOTAL_PRESENTATION_MINUTES.toFixed(0)} min)
              </h2>
              <button
                type="button"
                onClick={closeOverview}
                aria-label="Fechar índice"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SLIDES_META.map((slide, idx) => {
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => {
                      goTo(idx);
                      closeOverview();
                    }}
                    className={`min-h-[92px] text-left rounded-xl p-3.5 border transition-colors flex flex-col justify-between gap-2 ${
                      isCurrent
                        ? "bg-[#C9411F] text-white border-[#C9411F]"
                        : "bg-[#160A30] text-[#F5EDF0] border-white/14 hover:border-[#9FD0DE]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                      <span>{String(slide.number).padStart(2, "0")}</span>
                      <span className="opacity-85">{formatDurationPt(slide.durationMin)}</span>
                    </div>
                    <p className="text-sm font-bold leading-snug">{slide.title}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal de Atalhos e Modo Apresentador (tecla ?) */}
      {helpOpen && (
        <div
          className="print:hidden fixed inset-0 z-50 bg-[#0D0221]/85 p-6 flex items-center justify-center"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeHelp();
          }}
        >
          <div
            ref={helpDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Atalhos de teclado e modo apresentador"
            className="w-full max-w-lg rounded-2xl bg-[#160A30] border border-white/15 p-6 text-[#F5EDF0] space-y-5"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/14 pb-3">
              <h2 className="text-lg font-extrabold text-white">Atalhos da apresentação</h2>
              <button
                type="button"
                onClick={closeHelp}
                aria-label="Fechar ajuda de atalhos"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-sm">
              {[
                ["← / → / Espaço", "Navegar slides (passador)"],
                ["G", "Abrir índice de slides"],
                ["P", "Mostrar/ocultar HUD do apresentador"],
                ["C", "Iniciar/pausar cronômetro 15:00"],
                ["T", "Alternar tema escuro / claro"],
                ["F", "Entrar / sair de tela cheia"],
              ].map(([key, desc]) => (
                <div key={key} className="rounded-xl bg-white/6 p-3">
                  <dt className="font-mono font-bold text-[#9FD0DE]">{key}</dt>
                  <dd className="text-xs sm:text-sm text-[#F5EDF0]/85 mt-0.5">{desc}</dd>
                </div>
              ))}
            </dl>

            <button
              type="button"
              onClick={() => {
                setPresenterHudOpen((v) => !v);
                closeHelp();
              }}
              className="w-full min-h-[44px] rounded-xl bg-[#C9411F] hover:bg-[#B03516] text-white text-sm font-bold transition-colors"
            >
              {presenterHudOpen ? "Ocultar HUD do apresentador" : "Ativar HUD do apresentador (cronômetro e blocos)"}
            </button>
          </div>
        </div>
      )}

      {/* Versão completa para PDF — montada sob demanda (beforeprint / botão PDF), sempre em paleta clara acessível */}
      {isPrinting && (
        <div className="hidden print:block">
          {SLIDES_META.map((slide) => (
            <section
              key={`print-${slide.id}`}
              className="iris-print-slide px-10 py-8 flex flex-col justify-between bg-[#F5EDF0] text-[#0D0221]"
            >
              <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col justify-center">
                {renderSlideBody(slide.id, false, true)}
              </div>
              <div className="max-w-7xl mx-auto w-full pt-3 mt-4 border-t border-[#0D0221]/14 flex items-center justify-between text-xs font-mono text-[#0D0221]/70">
                <span>Plataforma Íris · Grupo 3 · Residência em IA (Turma 1)</span>
                <span>
                  {slide.criterionLabel} · {String(slide.number).padStart(2, "0")} / {String(total).padStart(2, "0")}
                </span>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
