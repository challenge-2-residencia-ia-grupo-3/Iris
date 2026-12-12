"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Container,
  DollarSign,
  ExternalLink,
  GitBranch,
  Grid2x2,
  Maximize2,
  Minimize2,
  Moon,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sun,
  Users,
  X,
} from "lucide-react";
import { IrisEyeMark } from "@/components/IrisEyeMark";
import {
  BUILD_VS_BUY_ROWS,
  PRESENTATION_TIME_PLAN,
  SLIDES_META,
  SUCCESS_CRITERIA_ROWS,
  TEAM_MEMBERS,
  TOTAL_PRESENTATION_MINUTES,
  type SlideMeta,
} from "./slidesData";
import {
  ArchitectureFlowDiagram,
  MultiAgentExplorer,
  ProductionDemoGallery,
  ScaffoldingDemoWidget,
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
  const bodyCls = isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/85";
  const mutedCls = isDark ? "text-[#F5EDF0]/72" : "text-[#0D0221]/72";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#B33717]";
  const borderCls = isDark ? "border-white/14" : "border-[#0D0221]/14";
  const divideCls = isDark ? "divide-white/14" : "divide-[#0D0221]/14";
  const surfaceCls = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/14";
  const subSurfaceCls = isDark ? "bg-white/6" : "bg-[#F5EDF0]/80";

  switch (slideId) {
    case "capa":
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center h-full">
          <div className="lg:col-span-7 space-y-6">
            <p className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${tealCls}`}>
              RES IA ELD UNB · Turma 1 · Apresentação Final (14/12/2026)
            </p>
            <h1
              className={`text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-[-0.03em] leading-[1.03] text-balance ${titleCls}`}
            >
              Plataforma Íris
            </h1>
            <p className={`text-xl sm:text-2xl leading-relaxed max-w-[46ch] ${bodyCls}`}>
              Adaptação pedagógica cirúrgica guiada por evidências científicas para estudantes com TDAH — preservando o rigor curricular sem armazenar dados de alunos.
            </p>
            <div className={`pt-5 border-t space-y-2 text-base ${borderCls} ${bodyCls}`}>
              <p className={`font-bold ${titleCls}`}>
                Challenge 2 — Residência em IA (Grupo 3 · 15 min + 10 min banca)
              </p>
              <p>UnB · Lab Livre · Instituto Eldorado · Softex · MCTI</p>
              <p className={`text-sm pt-1 ${mutedCls}`}>{TEAM_MEMBERS.join(" · ")}</p>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center lg:items-end justify-center gap-5">
            <IrisEyeMark className="w-60 sm:w-72 lg:w-80 h-auto" />
            <p className={`text-xs sm:text-sm font-mono text-center lg:text-right ${mutedCls}`}>
              ← → navegar · G índice · F tela cheia · T tema · C cronômetro
            </p>
          </div>
        </div>
      );

    case "problema-proposta":
      return (
        <div className="space-y-6">
          <div className="space-y-2">
            <p className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${tealCls}`}>
              1. Problema e Proposta
            </p>
            <h1
              className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.025em] leading-[1.08] text-balance ${titleCls}`}
            >
              Adaptar provas sem empobrecer o currículo nem expor o estudante
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 space-y-4">
              <div className={`rounded-2xl border p-5 space-y-3 ${surfaceCls}`}>
                <h2 className={`text-lg sm:text-xl font-extrabold ${titleCls}`}>
                  Problema abordado em sala de aula
                </h2>
                <ul className={`space-y-2.5 text-sm sm:text-base list-disc pl-5 leading-relaxed ${bodyCls}`}>
                  <li>
                    <strong className={titleCls}>Sobrecarga docente:</strong> professores de turmas numerosas não têm tempo hábil para redesenhar cada avaliação manualmente.
                  </li>
                  <li>
                    <strong className={warmCls}>Efeito muleta de LLMs genéricos:</strong> chats comerciais resumem demais, eliminam habilidades da BNCC ou entregam pistas da resposta.
                  </li>
                  <li>
                    <strong className={tealCls}>Risco LGPD (Art. 14):</strong> enviar nomes, escolas ou laudos de menores a bancos centrais e APIs externas gera risco ético e jurídico.
                  </li>
                </ul>
              </div>

              <div className={`rounded-2xl border p-5 space-y-2 ${surfaceCls}`}>
                <h2 className={`text-lg font-extrabold ${tealCls}`}>
                  Público-alvo e usuários
                </h2>
                <p className={`text-sm sm:text-base leading-relaxed ${bodyCls}`}>
                  <strong className={titleCls}>Usuários diretos:</strong> professores da educação básica e especialistas em Atendimento Educacional Especializado (AEE).{" "}
                  <strong className={titleCls}>Beneficiários:</strong> estudantes com barreiras executivas associadas ao TDAH (sem exigir laudo médico formal).
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div
                className={`rounded-2xl p-6 space-y-4 border ${
                  isDark
                    ? "bg-[#160A30] border-white/14 text-[#F5EDF0]"
                    : "bg-[#0D0221] border-[#0D0221] text-[#F5EDF0]"
                }`}
              >
                <h2 className="text-lg sm:text-xl font-extrabold text-white">
                  Proposta de valor — 3 pilares inegociáveis
                </h2>
                <ol className="space-y-2.5 text-sm sm:text-base text-[#F5EDF0]/88 list-decimal pl-5 leading-relaxed">
                  <li>
                    <strong className="text-white">Barreiras funcionais &gt; rótulo clínico:</strong> intervenção cirúrgica apenas nas características marcadas no catálogo DUA.
                  </li>
                  <li>
                    <strong className="text-white">Andaime em 3 níveis + trava curricular:</strong> calibra Leve, Moderado ou Intensivo mantendo <span className="font-mono text-[#9FD0DE]">TRCC ≥ 95%</span>.
                  </li>
                  <li>
                    <strong className="text-white">Zero-Database de alunos:</strong> sem tabela de estudantes; continuidade via Perfil Portátil (<span className="font-mono">.json/.pdf</span>) e revisão docente obrigatória.
                  </li>
                </ol>
              </div>

              <div className={`rounded-2xl border p-5 space-y-2 ${surfaceCls}`}>
                <h2 className={`text-lg font-extrabold ${warmCls}`}>
                  Impacto esperado da solução
                </h2>
                <p className={`text-sm sm:text-base leading-relaxed ${bodyCls}`}>
                  Reduzir o tempo de preparação de materiais acessíveis, evitar infantilização e subexposição cognitiva, preservar a autonomia avaliativa do estudante e operar com governança LGPD desde o primeiro clique.
                </p>
              </div>
            </div>
          </div>
        </div>
      );

    case "criterios-ia":
      return (
        <div className="space-y-6">
          <div className="space-y-2">
            <p className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${tealCls}`}>
              1. Problema e Proposta · Justificativa Técnica e Métricas Alvo
            </p>
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Por que ML + RAG + LLMs e quais critérios definem sucesso
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-4 ${surfaceCls}`}>
              <h2 className={`text-lg sm:text-xl font-extrabold ${titleCls}`}>
                Justificativa para ML e LLMs
              </h2>
              <div className={`space-y-3 text-sm sm:text-base leading-relaxed divide-y ${divideCls} ${bodyCls}`}>
                <div className="pb-3">
                  <p className={`font-bold ${warmCls}`}>Por que regras fixas não bastam?</p>
                  <p className="mt-1">
                    Enunciados variam por disciplina, ano escolar e sintaxe; identificar verbos BNCC, decompor comandos múltiplos e redigir justificativas DUA exige compreensão semântica.
                  </p>
                </div>
                <div className="py-3">
                  <p className={`font-bold ${tealCls}`}>Por que não apenas um LLM genérico?</p>
                  <p className="mt-1">
                    Nosso experimento da Semana 3 provou que LLM puro inventou fatos/fontes em <strong className="font-mono">32%</strong> das respostas (vs. <strong className="font-mono">0%</strong> com RAG) e tende ao efeito muleta sem auditoria.
                  </p>
                </div>
                <div className="pt-3">
                  <p className={`font-bold ${titleCls}`}>Onde entra o ML local não-generativo?</p>
                  <p className="mt-1">
                    <span className="font-mono">Tesseract OCR</span> (scans), <span className="font-mono">faster-whisper</span> (voz em memória), <span className="font-mono">Qwen3-Embedding</span> + reranker <span className="font-mono">mminilm</span> e checagem LCS/TRCC determinística.
                  </p>
                </div>
              </div>
            </div>

            <div className={`lg:col-span-7 rounded-2xl border overflow-x-auto ${surfaceCls}`}>
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr
                    className={`border-b ${borderCls} ${
                      isDark ? "bg-white/[0.04] text-[#9FD0DE]" : "bg-[#0D0221]/[0.03] text-[#1D4E59]"
                    }`}
                  >
                    <th className="px-4 py-3 font-bold">Critério</th>
                    <th className="px-4 py-3 font-bold">Dimensão</th>
                    <th className="px-4 py-3 font-bold">Meta de sucesso</th>
                    <th className="px-4 py-3 font-bold">Verificação</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${divideCls} ${bodyCls}`}>
                  {SUCCESS_CRITERIA_ROWS.map((row) => (
                    <tr key={row.code}>
                      <td className={`px-4 py-2.5 font-mono font-bold whitespace-nowrap ${titleCls}`}>
                        {row.code}
                      </td>
                      <td className={`px-4 py-2.5 font-semibold ${titleCls}`}>{row.dimension}</td>
                      <td className="px-4 py-2.5">{row.target}</td>
                      <td className={`px-4 py-2.5 text-xs sm:text-sm ${mutedCls}`}>
                        {row.verification}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );

    case "arquitetura":
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${tealCls}`}>
                2. Arquitetura da Solução
              </p>
              <h1
                className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
              >
                Diagrama da arquitetura, fluxo de dados e papéis de ML/LLM
              </h1>
            </div>
            <p className={`font-mono text-xs sm:text-sm font-bold ${warmCls}`}>
              Stateless para alunos · Zero-Retention PII
            </p>
          </div>

          <ArchitectureFlowDiagram isDark={isDark} printMode={printMode} />

          <p className={`text-xs sm:text-sm leading-relaxed ${mutedCls}`}>
            Contratos unificados (<span className="font-mono">RawContent → MaterialStructure → CurriculumInvariants → RelatorioCiclo</span>) garantem desacoplamento entre frontend Next.js, ingestão multimodal, RAG e agentes.
          </p>
        </div>
      );

    case "multiagentes-decisoes":
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${tealCls}`}>
                2. Arquitetura da Solução · Decisões Técnicas e Alternativas
              </p>
              <h1
                className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
              >
                Orquestração multiagente e justificativas arquiteturais (ADRs)
              </h1>
            </div>
            {!printMode && (
              <p className={`text-xs sm:text-sm font-semibold ${tealCls}`}>
                Alterne entre o pipeline dos 4 agentes e o quadro de ADRs
              </p>
            )}
          </div>

          <MultiAgentExplorer isDark={isDark} printMode={printMode} />
        </div>
      );

    case "demonstracao-fluxo":
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${tealCls}`}>
                3. Demonstração · Evidência Real em Produção
              </p>
              <h1
                className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
              >
                Fluxo principal ponta a ponta e Central de Acessibilidade
              </h1>
            </div>
            {!printMode && (
              <Link
                href="/etapa-1"
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C9411F] hover:bg-[#B03516] text-white text-sm font-bold transition-colors"
              >
                <span>Abrir ao vivo (/etapa-1)</span>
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
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${tealCls}`}>
                3. Demonstração · Intervenção Cirúrgica
              </p>
              <h1
                className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
              >
                Calibração ao vivo do andaime cognitivo em 3 níveis
              </h1>
            </div>
            <ol className="flex flex-wrap gap-2 text-xs font-bold">
              {[
                "1. Material + PII",
                "2. Perfil Funcional",
                "3. Nível e Travas",
                "4. Multiagentes",
                "5. Revisão + PDF/DOCX",
              ].map((step) => (
                <li
                  key={step}
                  className={`px-2.5 py-1 rounded-md ${
                    isDark
                      ? "bg-white/10 text-[#CDE9F0]"
                      : "bg-[#335C67]/12 text-[#1D3B44]"
                  }`}
                >
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <ScaffoldingDemoWidget isDark={isDark} printMode={printMode} />
        </div>
      );

    case "producao-cicd":
      return (
        <div className="space-y-6">
          <div className="space-y-1.5">
            <p className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${tealCls}`}>
              4. Produção, Automação e Custos · Deploy e Engenharia
            </p>
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Deploy contínuo, containers e pipeline CI/CD automatizado
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${surfaceCls}`}>
              <h2 className={`text-lg font-extrabold flex items-center gap-2 ${titleCls}`}>
                <ExternalLink className={`w-5 h-5 ${tealCls}`} aria-hidden="true" />
                Estratégia de Deploy (ADR-13)
              </h2>
              <ul className={`space-y-2 text-sm leading-snug list-disc pl-4 ${bodyCls}`}>
                <li>
                  <strong className={titleCls}>Promoção protegida:</strong> PRs entram em <span className="font-mono">dev</span>; produção publica apenas via PR <span className="font-mono">dev → main</span> (<span className="font-mono">enforce-pr-source.yml</span>).
                </li>
                <li>
                  <strong className={titleCls}>Frontend:</strong> Vercel Hobby (<span className="font-mono">iris-two-tan.vercel.app</span>) + previews isolados por PR.
                </li>
                <li>
                  <strong className={titleCls}>Backend:</strong> Render Free (<span className="font-mono">Python 3 + uv</span>, 512 MB, <span className="font-mono">BM25</span>, healthcheck <span className="font-mono">/api/v1/health</span>).
                </li>
                <li>
                  <strong className={titleCls}>Dados &amp; Docs:</strong> Supabase Postgres 17 + <span className="font-mono">pgvector</span> (<span className="font-mono">sa-east-1</span>, Session Pooler :5432, RLS em 5 tabelas) e MkDocs no GitHub Pages.
                </li>
              </ul>
            </div>

            <div className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${surfaceCls}`}>
              <h2 className={`text-lg font-extrabold flex items-center gap-2 ${titleCls}`}>
                <Container className={`w-5 h-5 ${warmCls}`} aria-hidden="true" />
                Containers e Portabilidade
              </h2>
              <ul className={`space-y-2 text-sm leading-snug list-disc pl-4 ${bodyCls}`}>
                <li>
                  <strong className={titleCls}>Docker Compose:</strong> orquestra <span className="font-mono">pgvector:pg16</span>, <span className="font-mono">backend</span>, <span className="font-mono">frontend</span> e perfil opcional <span className="font-mono">ollama</span> (<span className="font-mono">make up</span>).
                </li>
                <li>
                  <strong className={titleCls}>backend/Dockerfile:</strong> <span className="font-mono">python:3.12-slim</span> + <span className="font-mono">uv</span>, usuário non-root UID 1000, <span className="font-mono">INSTALL_TORCH_CPU=true</span> (evita ~3,5 GB CUDA), OCR + Whisper opcionais.
                </li>
                <li>
                  <strong className={titleCls}>frontend/Dockerfile:</strong> build multi-stage <span className="font-mono">node:24-alpine</span> em modo <span className="font-mono">standalone</span> com healthcheck HTTP.
                </li>
                <li>
                  <strong className={titleCls}>Dependências determinísticas:</strong> <span className="font-mono">uv.lock</span> + <span className="font-mono">package-lock.json</span> validados em todo PR.
                </li>
              </ul>
            </div>

            <div className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${surfaceCls}`}>
              <h2 className={`text-lg font-extrabold flex items-center gap-2 ${titleCls}`}>
                <GitBranch className={`w-5 h-5 ${tealCls}`} aria-hidden="true" />
                Pipeline CI/CD (GitHub Actions)
              </h2>
              <ol className={`space-y-2 text-sm leading-snug list-decimal pl-4 ${bodyCls}`}>
                <li>
                  <strong className={titleCls}>Backend &amp; Zero-DB:</strong> <span className="font-mono">uv lock --check</span>, AST <span className="font-mono">audit_zero_database.py</span> (0 violações) e <strong className="font-mono">1.678</strong> testes <span className="font-mono">pytest</span>.
                </li>
                <li>
                  <strong className={titleCls}>Integração Real:</strong> container <span className="font-mono">pgvector:pg16</span> validando auth, histórico e busca vetorial real.
                </li>
                <li>
                  <strong className={titleCls}>Frontend &amp; WCAG:</strong> <span className="font-mono">tsc --noEmit</span>, <strong className="font-mono">353+</strong> testes Vitest + <span className="font-mono">axe-core</span> e build Next.js.
                </li>
                <li>
                  <strong className={titleCls}>E2E Real + Noturno:</strong> Playwright Chromium + OCR + Whisper em todo PR (<span className="font-mono">tests.yml</span>) e rotina diária às 04:00 UTC (<span className="font-mono">nightly-quality.yml</span>).
                </li>
              </ol>
            </div>
          </div>
        </div>
      );

    case "custos-build-buy":
      return (
        <div className="space-y-6">
          <div className="space-y-1.5">
            <p className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${tealCls}`}>
              4. Produção, Automação e Custos · FinOps e Decisões Estratégicas
            </p>
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Análise de custos e decisões construir vs. comprar
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
                <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
                  <p className={`font-sans text-xs sm:text-sm ${mutedCls}`}>Infraestrutura MVP</p>
                  <p className={`text-2xl sm:text-3xl font-extrabold mt-1 ${tealCls}`}>R$ 0/mês</p>
                  <p className={`font-sans text-xs mt-1 ${mutedCls}`}>Vercel + Render + Supabase</p>
                </div>
                <div className={`rounded-2xl border p-4 ${surfaceCls}`}>
                  <p className={`font-sans text-xs sm:text-sm ${mutedCls}`}>Custo por adaptação</p>
                  <p className={`text-2xl sm:text-3xl font-extrabold mt-1 ${warmCls}`}>~US$ 0,0007</p>
                  <p className={`font-sans text-xs mt-1 ${mutedCls}`}>Claude Haiku (esforço low)</p>
                </div>
              </div>

              <div className={`rounded-2xl border p-5 space-y-2.5 text-sm leading-relaxed ${surfaceCls} ${bodyCls}`}>
                <h2 className={`text-base sm:text-lg font-extrabold flex items-center gap-2 ${titleCls}`}>
                  <DollarSign className={`w-5 h-5 ${tealCls}`} aria-hidden="true" />
                  Trade-offs operacionais e caminho de escala
                </h2>
                <p>
                  <strong className={titleCls}>Por prova (5 questões):</strong> ~US$ 0,0035 (~R$ 0,02) no Claude Haiku; US$ 0 em ambiente escolar local com Ollama + GPU.
                </p>
                <p>
                  <strong className={titleCls}>Limites do plano gratuito:</strong> Render Free hiberna após 15 min (~40 s cold start) e restringe a 512 MB RAM (<span className="font-mono">BM25</span>); Supabase Free pausa após 7 dias inativo.
                </p>
                <p>
                  <strong className={tealCls}>Escala sem reescrita:</strong> o mesmo <span className="font-mono">backend/Dockerfile</span> sobe no Cloud Run ou Oracle ARM (≥ 4 GB) ativando RAG denso <span className="font-mono">Qwen3 + mminilm</span>.
                </p>
              </div>
            </div>

            <div className={`lg:col-span-7 rounded-2xl border overflow-x-auto ${surfaceCls}`}>
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr
                    className={`border-b ${borderCls} ${
                      isDark ? "bg-white/[0.04] text-[#9FD0DE]" : "bg-[#0D0221]/[0.03] text-[#1D4E59]"
                    }`}
                  >
                    <th className="px-4 py-3 font-bold">Capacidade</th>
                    <th className="px-4 py-3 font-bold">Decisão</th>
                    <th className="px-4 py-3 font-bold">Solução adotada</th>
                    <th className="px-4 py-3 font-bold">Justificativa</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${divideCls} ${bodyCls}`}>
                  {BUILD_VS_BUY_ROWS.map((row) => (
                    <tr key={row.capability}>
                      <td className={`px-4 py-2.5 font-semibold ${titleCls}`}>{row.capability}</td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`font-mono text-xs font-bold px-2.5 py-1 rounded-md ${
                            row.decision === "Construir"
                              ? "bg-[#C9411F] text-white"
                              : row.decision === "Open-Source Local"
                                ? isDark
                                  ? "bg-[#335C67]/50 text-[#CDE9F0]"
                                  : "bg-[#335C67]/15 text-[#1D3B44]"
                                : isDark
                                  ? "bg-white/12 text-white"
                                  : "bg-[#0D0221]/10 text-[#0D0221]"
                          }`}
                        >
                          {row.decision}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-xs sm:text-sm">{row.solution}</td>
                      <td className={`px-4 py-2.5 text-xs sm:text-sm leading-snug ${mutedCls}`}>
                        {row.reason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );

    case "monitoramento-drift":
      return (
        <div className="space-y-6">
          <div className="space-y-1.5">
            <p className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${tealCls}`}>
              5. Monitoramento, Drift e Retreino
            </p>
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Observabilidade Zero-PII, detecção de drift e ciclo de atualização
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${surfaceCls}`}>
              <h2 className={`text-lg font-extrabold flex items-center gap-2 ${titleCls}`}>
                <Activity className={`w-5 h-5 ${tealCls}`} aria-hidden="true" />
                Logs, Métricas e Alertas
              </h2>
              <ul className={`space-y-2 text-sm leading-snug list-disc pl-4 ${bodyCls}`}>
                <li>
                  <strong className={titleCls}>Logger Zero-PII (<span className="font-mono">iris.operational</span>):</strong> 100% em memória, filtra <span className="font-mono">SENSITIVE_PAYLOAD_KEYS</span> e correlaciona tudo por <span className="font-mono">X-Trace-Id</span>.
                </li>
                <li>
                  <strong className={titleCls}>Sinais emitidos:</strong> status HTTP, latência por rota/agente, <span className="font-mono">total_tokens</span>, <span className="font-mono">trcc_mean</span>, <span className="font-mono">rerank_top1_score</span> e <span className="font-mono">external_llm_used</span>.
                </li>
                <li>
                  <strong className={titleCls}>Healthcheck &amp; Alertas:</strong> <span className="font-mono">GET /api/v1/health</span>, <span className="font-mono">nightly-quality.yml</span> e circuit breaker fail-closed (provado ao vivo no HTTP 401 — trace <span className="font-mono">73c2798f4f29</span>).
                </li>
              </ul>
            </div>

            <div className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${surfaceCls}`}>
              <h2 className={`text-lg font-extrabold flex items-center gap-2 ${titleCls}`}>
                <ShieldCheck className={`w-5 h-5 ${warmCls}`} aria-hidden="true" />
                Detecção de Drift sem Dados de Alunos
              </h2>
              <p className={`text-xs sm:text-sm ${mutedCls}`}>
                Sem guardar enunciados de estudantes, monitoramos drift por indicadores agregados operacionais:
              </p>
              <ul className={`space-y-2 text-sm leading-snug list-disc pl-4 ${bodyCls}`}>
                <li>
                  <strong className={titleCls}>Drift de geração / modelo:</strong> elevação na taxa de reprovação do Auditor (<span className="font-mono">TRCC &lt; 0,95</span>) ou de fallback para reserva determinística.
                </li>
                <li>
                  <strong className={titleCls}>Drift de domínio / recuperação:</strong> queda sustentada em <span className="font-mono">rerank_top1_score</span> e aumento de consultas sem cobertura no corpus.
                </li>
                <li>
                  <strong className={titleCls}>Drift de custo / latência:</strong> desvio em <span className="font-mono">inference_ms</span> e <span className="font-mono">total_tokens</span> após atualizações de provedor LLM.
                </li>
              </ul>
            </div>

            <div className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${surfaceCls}`}>
              <h2 className={`text-lg font-extrabold flex items-center gap-2 ${titleCls}`}>
                <RefreshCw className={`w-5 h-5 ${tealCls}`} aria-hidden="true" />
                Estratégia de Atualização e Retreino
              </h2>
              <ul className={`space-y-2 text-sm leading-snug list-disc pl-4 ${bodyCls}`}>
                <li>
                  <strong className={titleCls}>Sem fine-tuning no MVP:</strong> evita custo de treino e risco LGPD; evolução controlada ocorre na camada de conhecimento e prompts.
                </li>
                <li>
                  <strong className={titleCls}>Atualização do corpus RAG:</strong> curadoria de novas diretrizes MEC/DUA + reindexação reproduzível em <span className="font-mono">public.iris_trechos</span> (<span className="font-mono">banco_pg.py</span>).
                </li>
                <li>
                  <strong className={titleCls}>Expansão modular:</strong> inclusão de TEA/Dislexia no catálogo JSON SSOT sem alterar código dos agentes.
                </li>
                <li>
                  <strong className={titleCls}>Gate antes de trocar modelo:</strong> reexecutar <span className="font-mono">iris.eval.bateria_final</span> no Golden Benchmark + âncora humana (<span className="font-mono">#108</span>).
                </li>
              </ul>
            </div>
          </div>

          <div className={`rounded-2xl border px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 ${subSurfaceCls} ${borderCls}`}>
            <p className={`text-xs sm:text-sm ${bodyCls}`}>
              <strong className={titleCls}>Transparência operacional:</strong> logs estruturados, telemetria do extrator (<span className="font-mono">extractor_telemetry.jsonl</span>) e falha graciosa fail-closed já operam hoje; alertas automáticos de drift em dashboard externo (Prometheus/Grafana) entram no roadmap pós-MVP.
            </p>
            <span className={`font-mono text-xs font-bold ${tealCls}`}>
              X-Trace-Id · Zero-Retention
            </span>
          </div>
        </div>
      );

    case "avaliacao-resultados":
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${tealCls}`}>
                6. Avaliação e Resultados · Evidências Empíricas
              </p>
              <h1
                className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
              >
                Resultados, baselines, análise de erros e limitações reais
              </h1>
            </div>
            <p className={`font-mono text-xs sm:text-sm font-bold ${mutedCls}`}>
              1.678 testes backend · 353+ front/WCAG · 0 violações Zero-DB · 416 ataques PII
            </p>
          </div>

          <ValidationMetricsPanel isDark={isDark} printMode={printMode} />
        </div>
      );

    case "encerramento-roteiro":
      return (
        <div className="space-y-6">
          <div className="space-y-1.5">
            <p className={`font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${tealCls}`}>
              7 &amp; 8. Discussão Crítica, Gestão do Tempo e Encerramento
            </p>
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Limitações francas, próximos passos e divisão da equipe (15 min)
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className={`lg:col-span-6 rounded-2xl border p-5 space-y-3.5 ${surfaceCls}`}>
              <h2 className={`text-lg font-extrabold ${warmCls}`}>
                Limitações declaradas e oportunidades de melhoria
              </h2>
              <ol className={`space-y-2 text-sm leading-relaxed list-decimal pl-5 ${bodyCls}`}>
                <li>
                  <strong className={titleCls}>Orçamento de tokens (RNF-08):</strong> comprimir contexto do Estrategista RAG (~19,8k → redução estimada de ~60%).
                </li>
                <li>
                  <strong className={titleCls}>Latência em nuvem (RNF-07):</strong> executar benchmark formal na API <span className="font-mono">claude-haiku-5-5</span> em produção (atual medido só em Ollama 8B local).
                </li>
                <li>
                  <strong className={titleCls}>Validação humana e em sala:</strong> ampliar concordância humana (<span className="font-mono">#108</span>) com especialistas AEE e avaliar compreensão real com estudantes.
                </li>
                <li>
                  <strong className={titleCls}>Acessibilidade assistiva manual:</strong> validar leitura completa em NVDA/VoiceOver e zoom 200% além do <span className="font-mono">axe-core</span> em jsdom.
                </li>
              </ol>

              {!printMode && (
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/etapa-1"
                    className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C9411F] hover:bg-[#B03516] text-white text-sm font-bold transition-colors"
                  >
                    <span>Abrir demonstração ao vivo</span>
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
                    <span>Exportar slides em PDF</span>
                  </button>
                </div>
              )}
            </div>

            <div className={`lg:col-span-6 rounded-2xl border p-5 space-y-3.5 ${surfaceCls}`}>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className={`text-lg font-extrabold flex items-center gap-2 ${titleCls}`}>
                  <Users className={`w-5 h-5 ${tealCls}`} aria-hidden="true" />
                  Distribuição equilibrada (15 min + 10 min banca)
                </h2>
                <span className={`font-mono text-xs font-bold ${tealCls}`}>
                  Total: {TOTAL_PRESENTATION_MINUTES.toFixed(0)} min
                </span>
              </div>

              <div className={`divide-y text-xs sm:text-sm ${divideCls}`}>
                {PRESENTATION_TIME_PLAN.map((slot) => (
                  <div
                    key={slot.block}
                    className="py-2 grid grid-cols-12 gap-2 items-baseline"
                  >
                    <span className={`col-span-3 font-bold ${titleCls}`}>{slot.block}</span>
                    <span className={`col-span-2 font-mono font-bold ${warmCls}`}>
                      {slot.duration}
                    </span>
                    <span className={`col-span-7 leading-snug ${bodyCls}`}>
                      <strong className={`font-mono ${tealCls}`}>{slot.slides}:</strong>{" "}
                      {slot.focus}
                    </span>
                  </div>
                ))}
              </div>

              <div className={`pt-2 border-t flex flex-wrap items-center justify-between gap-2 text-xs ${borderCls} ${mutedCls}`}>
                <span>{TEAM_MEMBERS.join(" · ")}</span>
                <span className={`font-mono font-bold ${tealCls}`}>iris-two-tan.vercel.app</span>
              </div>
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

  // Cronômetro regressivo de 15 minutos para ensaio e apresentação ao vivo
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

  // Sincroniza slide inicial pelo hash (#slide-N)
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

  // Monitora estado de tela cheia
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Atalhos de teclado da apresentação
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
      {/* Anúncio acessível de mudança de slide */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Slide {currentSlide.number} de {total}: {currentSlide.title} ({currentSlide.criterionLabel})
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
          {/* Cronômetro de 15 minutos para ensaio e gestão do tempo */}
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

          {/* Seletor unificado de Tema Claro / Escuro para todos os slides */}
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

      {/* Palco principal do slide ativo */}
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

      {/* Controles inferiores e barra de progresso */}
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

      {/* Drawer de índice de slides (atalho G) */}
      {overviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Índice de slides da apresentação"
          className="print:hidden fixed inset-0 z-50 bg-[#0D0221]/92 p-6 sm:p-10 overflow-y-auto"
        >
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-4">
              <div>
                <h2 className="text-xl font-extrabold text-white">
                  Índice da apresentação ({total} slides · {TOTAL_PRESENTATION_MINUTES.toFixed(0)} min)
                </h2>
                <p className="text-xs sm:text-sm text-[#9FD0DE] mt-0.5">
                  Cobertura completa dos 8 critérios de avaliação RES IA ELD UNB — Turma 1
                </p>
              </div>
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
                    className={`min-h-[104px] text-left rounded-xl p-4 border transition-colors flex flex-col justify-between gap-2 ${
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

      {/* Versão completa para impressão / Exportar PDF no tema escolhido */}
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
