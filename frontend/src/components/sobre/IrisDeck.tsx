"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Grid2x2,
  Maximize2,
  Minimize2,
  Moon,
  Printer,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import { IrisEyeMark } from "@/components/IrisEyeMark";
import { SLIDES_META, TEAM_MEMBERS, type SlideMeta } from "./slidesData";
import {
  MultiAgentExplorer,
  ScaffoldingDemoWidget,
  ValidationMetricsPanel,
} from "./SlideVisuals";

function renderSlideBody(slideId: string, isDark: boolean) {
  const titleCls = isDark ? "text-white" : "text-[#0D0221]";
  const bodyCls = isDark ? "text-[#F5EDF0]/85" : "text-[#0D0221]/82";
  const mutedCls = isDark ? "text-[#F5EDF0]/70" : "text-[#0D0221]/70";
  const tealCls = isDark ? "text-[#9FD0DE]" : "text-[#335C67]";
  const warmCls = isDark ? "text-[#F28C6B]" : "text-[#C9411F]";
  const borderCls = isDark ? "border-white/14" : "border-[#0D0221]/12";
  const divideCls = isDark ? "divide-white/14" : "divide-[#0D0221]/12";
  const surfaceCls = isDark
    ? "bg-[#160A30] border-white/14"
    : "bg-white border-[#0D0221]/12";
  const subSurfaceCls = isDark ? "bg-white/6" : "bg-[#F5EDF0]/75";

  switch (slideId) {
    case "capa":
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center h-full">
          <div className="lg:col-span-7 space-y-7">
            <h1
              className={`text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-[-0.03em] leading-[1.03] text-balance ${titleCls}`}
            >
              Plataforma Íris
            </h1>
            <p className={`text-xl sm:text-2xl leading-relaxed max-w-[46ch] ${bodyCls}`}>
              Adaptação pedagógica guiada por evidências científicas para estudantes com TDAH — preservando o rigor curricular sem armazenar dados de alunos.
            </p>
            <div className={`pt-5 border-t space-y-2 text-base ${borderCls} ${bodyCls}`}>
              <p className={`font-bold ${titleCls}`}>
                Challenge 2 — Residência em IA (Grupo 3 • Turma 1)
              </p>
              <p>UnB · Lab Livre · Instituto Eldorado · Softex · MCTI</p>
              <p className={`text-sm pt-1 ${mutedCls}`}>{TEAM_MEMBERS.join(" · ")}</p>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center lg:items-end justify-center gap-6">
            <IrisEyeMark className="w-64 sm:w-72 lg:w-80 h-auto" />
            <p className={`text-sm font-mono ${mutedCls}`}>
              ← → navegar · G índice · F tela cheia · T tema
            </p>
          </div>
        </div>
      );

    case "problema":
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 space-y-6">
            <h1
              className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.025em] leading-[1.08] text-balance ${titleCls}`}
            >
              Adaptar provas sem empobrecer o currículo nem expor o estudante
            </h1>
            <blockquote
              className={`rounded-2xl p-7 text-lg sm:text-xl leading-relaxed font-medium border ${
                isDark
                  ? "bg-[#160A30] border-white/14 text-white"
                  : "bg-[#0D0221] border-[#0D0221] text-[#F5EDF0]"
              }`}
            >
              “Como apoiar professores na decisão e adaptação personalizada de materiais pedagógicos para alunos neurodivergentes, reduzindo a sobrecarga docente sem comprometer os objetivos de aprendizagem?”
            </blockquote>
            <p className={`text-sm font-bold ${tealCls}`}>
              Pergunta Essencial (CBL) · Big Idea: Qualidade de Vida
            </p>
          </div>

          <div
            className={`lg:col-span-6 space-y-6 lg:border-l lg:pl-9 ${
              isDark ? "lg:border-white/14" : "lg:border-[#0D0221]/12"
            }`}
          >
            <div className={`space-y-2 pb-6 border-b ${borderCls}`}>
              <h2 className={`text-xl sm:text-2xl font-extrabold ${titleCls}`}>
                Sobrecarga real na educação básica e no AEE
              </h2>
              <p className={`text-base sm:text-lg leading-relaxed max-w-[56ch] ${bodyCls}`}>
                Docentes não têm tempo hábil para redesenhar cada prova individualmente. Sem apoio estruturado, o material ou permanece inacessível ou é simplificado às pressas.
              </p>
            </div>

            <div className={`space-y-2 pb-6 border-b ${borderCls}`}>
              <h2 className={`text-xl sm:text-2xl font-extrabold ${warmCls}`}>
                O efeito muleta dos LLMs genéricos
              </h2>
              <p className={`text-base sm:text-lg leading-relaxed max-w-[56ch] ${bodyCls}`}>
                Ao colar uma questão em chats genéricos, o modelo tende a resumir demais, eliminar a habilidade BNCC avaliada ou entregar pistas que resolvem o problema pelo aluno.
              </p>
            </div>

            <div className="space-y-2">
              <h2 className={`text-xl sm:text-2xl font-extrabold ${tealCls}`}>
                Risco jurídico e ético (LGPD de menores)
              </h2>
              <p className={`text-base sm:text-lg leading-relaxed max-w-[56ch] ${bodyCls}`}>
                Enviar nomes, escolas ou laudos de estudantes para bancos centralizados ou APIs externas viola privacidade e estigmatiza o aluno por rótulo clínico.
              </p>
            </div>
          </div>
        </div>
      );

    case "pilares":
      return (
        <div className="space-y-7">
          <h1
            className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.025em] leading-[1.08] max-w-[24ch] ${titleCls}`}
          >
            Três regras arquiteturais que definem o produto
          </h1>

          <div className={`divide-y border-y ${divideCls} ${borderCls}`}>
            <div className="py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-baseline">
              <h2 className={`lg:col-span-5 text-xl sm:text-2xl font-extrabold ${titleCls}`}>
                Barreiras funcionais acima do rótulo clínico
              </h2>
              <p className={`lg:col-span-7 text-base sm:text-lg leading-relaxed ${bodyCls}`}>
                Nenhum template pronto para “TDAH”. O professor marca apenas as características funcionais observadas em sala (catálogo modular JSON). Se marca 1 dificuldade, as outras 14 permanecem intactas — intervenção cirúrgica sem estereótipo.
              </p>
            </div>

            <div className="py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-baseline">
              <h2 className={`lg:col-span-5 text-xl sm:text-2xl font-extrabold ${warmCls}`}>
                Andaime em 3 níveis com trava curricular
              </h2>
              <p className={`lg:col-span-7 text-base sm:text-lg leading-relaxed ${bodyCls}`}>
                O docente calibra a intensidade do suporte (Leve, Moderado ou Intensivo) e trava conceitos e verbos BNCC obrigatórios. O sistema exige retenção curricular{" "}
                <span className={`font-mono font-bold ${titleCls}`}>TRCC ≥ 95%</span> e proíbe entregar a resposta.
              </p>
            </div>

            <div className="py-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-baseline">
              <h2 className={`lg:col-span-5 text-xl sm:text-2xl font-extrabold ${tealCls}`}>
                Privacy by Design e Zero-Database de alunos
              </h2>
              <p className={`lg:col-span-7 text-base sm:text-lg leading-relaxed ${bodyCls}`}>
                Zero tabelas de cadastro, nome ou laudo estudantil no servidor. A continuidade entre bimestres acontece via Perfil Pedagógico Portátil (<span className="font-mono">.json</span> / <span className="font-mono">.pdf</span>) com código anônimo local e revisão docente obrigatória.
              </p>
            </div>
          </div>
        </div>
      );

    case "jornada-demo":
      return (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Jornada em 5 etapas e calibração ao vivo do andaime
            </h1>
            <ol className="flex flex-wrap gap-2 text-xs sm:text-sm font-bold">
              {[
                "1. Material + PII",
                "2. Perfil Funcional",
                "3. Nível e Travas",
                "4. Multiagentes",
                "5. Revisão + Exportação",
              ].map((step) => (
                <li
                  key={step}
                  className={`px-3 py-1.5 rounded-md ${
                    isDark
                      ? "bg-white/10 text-[#CDE9F0]"
                      : "bg-[#335C67]/10 text-[#1D3B44]"
                  }`}
                >
                  {step}
                </li>
              ))}
            </ol>
          </div>

          <ScaffoldingDemoWidget isDark={isDark} />
        </div>
      );

    case "rag-cientifico":
      return (
        <div className="space-y-7">
          <h1
            className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.025em] leading-[1.08] max-w-[26ch] ${titleCls}`}
          >
            RAG ancorado em evidências e privacidade antes do LLM
          </h1>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className={`rounded-2xl border p-6 space-y-4 ${surfaceCls}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className={`text-xl sm:text-2xl font-extrabold ${titleCls}`}>
                    Base científica curada
                  </h2>
                  <span className={`font-mono text-base sm:text-lg font-bold ${tealCls}`}>
                    1.881 trechos indexados
                  </span>
                </div>
                <p className={`text-base sm:text-lg leading-relaxed ${bodyCls}`}>
                  Curadoria de diretrizes do Desenho Universal para a Aprendizagem (DUA/CAST), documentos normativos MEC/BNCC e literatura revisada por pares sobre Funções Executivas no TDAH.
                </p>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-sm sm:text-base">
                  <div className={`rounded-xl p-4 ${subSurfaceCls}`}>
                    <dt className={`font-bold ${tealCls}`}>Docker / Supabase (≥ 4 GB)</dt>
                    <dd className={`mt-1.5 leading-relaxed ${bodyCls}`}>
                      PostgreSQL + <span className="font-mono">pgvector</span> (HNSW 768d/1024d + índice GIN por barreira), <span className="font-mono">Qwen3-Embedding-0.6B</span> + reranker <span className="font-mono">mminilm</span>.
                    </dd>
                  </div>
                  <div className={`rounded-xl p-4 ${subSurfaceCls}`}>
                    <dt className={`font-bold ${warmCls}`}>Produção Render Free (512 MB)</dt>
                    <dd className={`mt-1.5 leading-relaxed ${bodyCls}`}>
                      Topologia híbrida (<span className="font-mono">ADR-13</span>): índice lexical <span className="font-mono">BM25</span> em memória sobre <span className="font-mono">chunks.jsonl</span>, mantendo custo zero de infra.
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className={`lg:col-span-5 rounded-2xl border p-6 space-y-4 ${surfaceCls}`}>
              <h2 className={`text-xl sm:text-2xl font-extrabold flex items-center gap-2.5 ${titleCls}`}>
                <ShieldCheck className={`w-6 h-6 ${tealCls}`} aria-hidden="true" />
                Privacy by Default (ADR-11)
              </h2>
              <p className={`text-base leading-relaxed ${bodyCls}`}>
                Envio a LLMs externos nasce desativado no código (<span className="font-mono">false</span>). Mesmo com opt-in em produção (<span className="font-mono">claude-haiku-5-5</span>), nenhum enunciado sai sem passar pelo sanitizador local:
              </p>
              <div className="rounded-xl bg-[#0D0221] p-4 font-mono text-sm space-y-2 text-[#F5EDF0]">
                <p className="text-[#F28C6B]">
                  Entrada: &quot;Prova do João Silva (CPF 123...) — Escola Central&quot;
                </p>
                <p className="text-[#9FD0DE]">
                  Saída: &quot;Prova do [ESTUDANTE] ([CPF]) — [ESCOLA]&quot;
                </p>
              </div>
              <p className={`text-sm leading-relaxed ${mutedCls}`}>
                Multimodalidade local disponível via Tesseract OCR (imagens/scans) e <span className="font-mono">faster-whisper</span> em memória para observação por voz.
              </p>
            </div>
          </div>
        </div>
      );

    case "multiagentes":
      return (
        <div className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Orquestração sequencial de 4 agentes especializados
            </h1>
            <p className={`text-sm font-semibold ${tealCls}`}>
              Clique em cada agente para inspecionar contrato e guardrail (ADR-12)
            </p>
          </div>

          <MultiAgentExplorer isDark={isDark} />

          <p className={`text-sm sm:text-base max-w-[90ch] ${bodyCls}`}>
            Por que sequencial em vez de LangGraph em produção? Em avaliação controlada (30 questões), houve equivalência integral (30/30), enquanto checkpointers persistentes atritariam com o princípio Zero-Database.
          </p>
        </div>
      );

    case "validacao-curriculo":
      return (
        <div className="space-y-7">
          <h1
            className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Validação de IA: rigor curricular e simplificação sintática
          </h1>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className={`lg:col-span-6 rounded-2xl border p-6 space-y-5 ${surfaceCls}`}>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className={`text-xl font-extrabold ${titleCls}`}>
                  RNF-04 — Retenção curricular (TRCC ≥ 95%)
                </h2>
                <span className="font-mono text-sm font-bold px-3 py-1 rounded-md bg-[#1E5E42] text-white">
                  Conforme
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 font-mono tabular-nums text-center">
                {[
                  { level: "Nível 1", val: "30/30", trcc: "1,00" },
                  { level: "Nível 2", val: "30/30", trcc: "1,00" },
                  { level: "Nível 3", val: "30/30", trcc: "1,00" },
                ].map((item) => (
                  <div key={item.level} className={`rounded-xl p-4 ${subSurfaceCls}`}>
                    <p className={`font-sans text-sm ${mutedCls}`}>{item.level}</p>
                    <p className={`text-3xl font-extrabold mt-1 ${titleCls}`}>{item.trcc}</p>
                    <p className={`text-xs sm:text-sm mt-0.5 ${tealCls}`}>{item.val} saídas</p>
                  </div>
                ))}
              </div>

              <div className={`text-sm sm:text-base leading-relaxed space-y-2 border-t pt-4 ${borderCls} ${bodyCls}`}>
                <p className={`font-bold ${warmCls}`}>
                  Transparência metodológica sobre o modelo gerador
                </p>
                <p>
                  Com <span className="font-mono">llama3.1:8b</span> (90 chamadas), 55 saídas foram reprovadas pelo filtro de escopo (2 no N1, 23 no N2, 30 no N3) e protegidas pela saída de reserva. A garantia de entrega vem do <strong>Auditor fail-closed</strong>, não da confiança cega no LLM.
                </p>
              </div>
            </div>

            <div className={`lg:col-span-6 rounded-2xl border p-6 space-y-5 ${surfaceCls}`}>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className={`text-xl font-extrabold ${titleCls}`}>
                  RNF-05 — Redução sintática (ΔASL e Flesch)
                </h2>
                <span className="font-mono text-sm font-bold px-3 py-1 rounded-md bg-[#1E5E42] text-white">
                  Conforme
                </span>
              </div>

              <table className="w-full text-sm sm:text-base text-left border-collapse">
                <thead>
                  <tr className={`border-b ${borderCls} ${tealCls}`}>
                    <th className="py-2.5 font-bold">Nível</th>
                    <th className="py-2.5 font-bold text-right">ΔASL (IC 95%)</th>
                    <th className="py-2.5 font-bold text-right">ΔFlesch</th>
                  </tr>
                </thead>
                <tbody className={`divide-y font-mono tabular-nums ${divideCls} ${bodyCls}`}>
                  <tr>
                    <td className={`py-3.5 font-sans font-semibold ${titleCls}`}>
                      Nível 2 (17 pares)
                    </td>
                    <td className={`py-3.5 text-right font-bold ${titleCls}`}>
                      −5,50 <span className={`text-xs sm:text-sm font-normal ${mutedCls}`}>[−6,92; −4,09]</span>
                    </td>
                    <td className="py-3.5 text-right">+2,08</td>
                  </tr>
                  <tr>
                    <td className={`py-3.5 font-sans font-semibold ${titleCls}`}>
                      Nível 3 (17 pares)
                    </td>
                    <td className={`py-3.5 text-right font-bold ${tealCls}`}>
                      −8,36 <span className={`text-xs sm:text-sm font-normal ${mutedCls}`}>[−9,51; −7,20]</span>
                    </td>
                    <td className={`py-3.5 text-right font-bold ${titleCls}`}>+11,48</td>
                  </tr>
                </tbody>
              </table>

              <p className={`text-sm sm:text-base leading-relaxed border-t pt-4 ${borderCls} ${bodyCls}`}>
                Bootstrap emparelhado (2.000 reamostras): o IC 95% do ΔASL exclui zero nos dois níveis. Limitação declarada: mede redução estrutural de frases na reserva determinística; validação de compreensão leitora exige estudo futuro com estudantes.
              </p>
            </div>
          </div>
        </div>
      );

    case "validacao-rag-juizes":
      return (
        <div className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h1
              className={`text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
            >
              Validação honesta: RAG, concordância humana e gargalos
            </h1>
            <p className={`text-sm font-semibold ${tealCls}`}>
              Bateria consolidada RNF-04 a RNF-08 (<span className="font-mono">iris.eval.bateria_final</span>)
            </p>
          </div>

          <ValidationMetricsPanel isDark={isDark} />
        </div>
      );

    case "engenharia-producao":
      return (
        <div className="space-y-7">
          <h1
            className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.025em] leading-[1.08] ${titleCls}`}
          >
            Engenharia verificada, LGPD auditada e resiliência real
          </h1>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
                {[
                  { value: "1.678", label: "testes backend" },
                  { value: "339", label: "testes front/WCAG" },
                  { value: "0", label: "violações Zero-DB" },
                  { value: "416", label: "ataques PII testados" },
                ].map((stat) => (
                  <div key={stat.label} className={`rounded-xl border p-4 ${surfaceCls}`}>
                    <p className={`text-3xl sm:text-4xl font-extrabold ${titleCls}`}>
                      {stat.value}
                    </p>
                    <p className={`font-sans text-sm mt-1 ${mutedCls}`}>{stat.label}</p>
                  </div>
                ))}
              </div>

              <div className={`rounded-2xl border p-6 space-y-3 text-sm sm:text-base leading-relaxed ${surfaceCls} ${bodyCls}`}>
                <h2 className={`text-lg font-extrabold ${titleCls}`}>
                  Topologia de produção em nuvem (custo zero)
                </h2>
                <p>
                  <strong className={titleCls}>Frontend:</strong> Next.js 14 na Vercel (<span className={`font-mono ${tealCls}`}>iris-two-tan.vercel.app</span>) com WCAG 2.1 AA, Alto Contraste e Tema Escuro.
                </p>
                <p>
                  <strong className={titleCls}>Backend:</strong> FastAPI + <span className="font-mono">uv</span> no Render (<span className={`font-mono ${tealCls}`}>iris-95ee.onrender.com</span>) com telemetria Zero-PII (<span className="font-mono">X-Trace-Id</span>).
                </p>
                <p>
                  <strong className={titleCls}>Dados & LLM:</strong> Supabase PostgreSQL 17 + <span className="font-mono">pgvector</span> (RLS ativo em 5 tabelas) e Anthropic Claude Haiku 5.5 sob opt-in <span className="font-mono">ADR-11</span>.
                </p>
              </div>
            </div>

            <div className={`lg:col-span-5 rounded-2xl border p-6 space-y-4 ${surfaceCls}`}>
              <h2 className={`text-xl font-extrabold ${warmCls}`}>
                Resiliência fail-closed comprovada ao vivo
              </h2>
              <p className={`text-sm sm:text-base leading-relaxed ${bodyCls}`}>
                Durante a gravação do vídeo E2E em produção, a API externa retornou erro de autenticação (<span className="font-mono">HTTP 401</span>). Em vez de devolver erro 500 ao docente:
              </p>
              <ul className={`space-y-2 text-sm sm:text-base list-disc pl-5 leading-relaxed ${bodyCls}`}>
                <li>O orquestrador acionou automaticamente a reserva determinística;</li>
                <li>Preservou 100% dos invariantes curriculares e recuperou 9 fontes reais do RAG (<span className="font-mono">[T1..T9]</span>);</li>
                <li>Marcou <span className="font-mono">requer_revisao_humana: true</span> travando a exportação até o aval docente na Etapa 5.</li>
              </ul>
              <p className={`font-mono text-xs sm:text-sm pt-3 border-t ${borderCls} ${tealCls}`}>
                Trace real: X-Trace-Id 73c2798f4f29
              </p>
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
              Autonomia para o estudante, tempo e controle para o docente
            </h1>
            <p className={`text-lg sm:text-xl leading-relaxed max-w-[48ch] ${bodyCls}`}>
              O Íris combina curadoria científica, multiagentes auditados e arquitetura Zero-Database — pronto para uso real em sala de aula e aberto para validação clínica-pedagógica com professores de AEE.
            </p>
            <div className="flex flex-wrap gap-3 pt-2 print:hidden">
              <Link
                href="/etapa-1"
                className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C9411F] hover:bg-[#B03516] text-white text-base font-bold transition-colors"
              >
                <span>Abrir demonstração ao vivo (Etapa 1)</span>
                <ExternalLink className="w-5 h-5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => window.print()}
                className={`min-h-[48px] inline-flex items-center gap-2 px-5 py-3 rounded-xl text-base font-semibold transition-colors ${
                  isDark
                    ? "bg-white/10 hover:bg-white/18 text-white"
                    : "bg-[#0D0221]/8 hover:bg-[#0D0221]/14 text-[#0D0221]"
                }`}
              >
                <Printer className="w-5 h-5" aria-hidden="true" />
                <span>Exportar slides em PDF</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center lg:items-end gap-5">
            <IrisEyeMark className="w-56 sm:w-64 h-auto" />
            <div className={`text-center lg:text-right text-sm space-y-1 ${mutedCls}`}>
              <p className={`font-bold text-base ${titleCls}`}>Grupo 3 — Residência em IA</p>
              <p>{TEAM_MEMBERS.join(" · ")}</p>
              <p className={`font-mono pt-1 ${tealCls}`}>iris-two-tan.vercel.app</p>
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
  }, [goTo, nextSlide, overviewOpen, prevSlide, toggleFullscreen, toggleTheme, total]);

  const progressPct = ((currentIndex + 1) / total) * 100;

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
            className={`hidden sm:inline text-sm font-semibold truncate ${
              isDark ? "text-[#9FD0DE]" : "text-[#335C67]"
            }`}
          >
            {currentSlide.group}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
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
            <span className="hidden md:inline">Índice</span>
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
            <span className="hidden md:inline">PDF</span>
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? "Sair da tela cheia (tecla F)" : "Entrar em tela cheia (tecla F)"}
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
            <span className="hidden md:inline">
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
          {renderSlideBody(currentSlide.id, isDark)}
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
              <h2 className="text-xl font-extrabold text-white">
                Índice da apresentação ({total} slides)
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
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span>{String(slide.number).padStart(2, "0")}</span>
                      <span className="font-sans opacity-80">{slide.group}</span>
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
            className={`iris-print-slide px-12 py-10 flex flex-col justify-center ${
              isDark
                ? "bg-[#0D0221] text-[#F5EDF0]"
                : "bg-[#F5EDF0] text-[#0D0221]"
            }`}
          >
            <div className="max-w-7xl mx-auto w-full">
              {renderSlideBody(slide.id, isDark)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
