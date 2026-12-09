"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkCheck,
  CheckCircle2,
  FolderClock,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { IrisHeader, STEP_TITLES } from "./IrisHeader";
import { IrisSidebar } from "./IrisSidebar";
import { ReviewEditor } from "./ReviewEditor";
import { JustificativaCard } from "./JustificativaCard";
import { useAuth } from "@/contexts/AuthContext";
import { loadStep4ResultFromSession, QuestionMultiAgentTrace } from "@/services/agentsApi";
import { FALLBACK_OFFICIAL_CATALOG } from "@/services/catalogsApi";
import { criarSessao, salvarRevisao, SessaoRevisao, SessaoRevisaoError } from "@/services/sessionReview";
import { indicadoresAndaime, montarCartao, QuestaoEtapa5, Step5Entrada } from "@/services/comparisonCards";
import { montarApresentacaoDocente } from "@/services/pedagogicalPresentation";
import type { EstadoRevisao } from "@/services/reviewState";
import {
  type HistoryActivityDetail,
  HistoryApiError,
  type SaveHistoryPayload,
  createHistoryActivity,
  updateHistoryActivity,
} from "@/services/historyApi";

interface Props {
  /** Resultado do pipeline (Etapas 3 e 4). `null` quando ainda não há adaptação gerada. */
  entrada: Step5Entrada | null;
  /** Exemplo ilustrativo (?demo=1): a tela avisa que não é uma adaptação real. */
  demo?: boolean;
  teacherEmail?: string;
  /** Atividade carregada do histórico (?historyId=...) para edição/atualização. */
  historyItem?: HistoryActivityDetail | null;
}

export function formatarResumoRevisao(numeros: number[], total: number, isProse: boolean): string {
  if (numeros.length === 0) return "";
  const plural = isProse ? "blocos" : "questões";
  const singular = isProse ? "Bloco" : "Questão";
  if (numeros.length === total && total > 1) {
    return isProse
      ? `Todos os ${total} blocos precisam de revisão.`
      : `Todas as ${total} questões precisam de revisão.`;
  }
  if (numeros.length === 1) {
    return `${singular} ${numeros[0]} precisa de revisão.`;
  }
  if (numeros.length <= 4) {
    return `${numeros.length} ${plural} precisam de revisão (${numeros.join(", ")}).`;
  }
  return `${numeros.length} de ${total} ${plural} precisam de revisão (${numeros.slice(0, 3).join(", ")} e +${numeros.length - 3}).`;
}

/**
 * Etapa 5 — Revisão lado a lado (História 2.2.1, RF-10/RF-13). Original à esquerda, versão adaptada editável
 * à direita, alinhadas questão por questão (em telas estreitas, uma sobre a outra), cada uma com o cartão
 * retrátil da justificativa pedagógica (característica funcional + diretriz do DUA/MEC).
 * A edição, a aprovação e a trava de exportação são da História 2.2.2 (`ReviewEditor`).
 */
export function Step5Review({ entrada, demo = false, teacherEmail, historyItem = null }: Props) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [sessao, setSessao] = useState<SessaoRevisao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [tracesPorId, setTracesPorId] = useState<Map<string, QuestionMultiAgentTrace>>(new Map());
  const iniciada = useRef<number | null>(null);

  const [liveEstado, setLiveEstado] = useState<EstadoRevisao | null>(null);
  const [savedHistoryId, setSavedHistoryId] = useState<string | null>(historyItem?.id ?? null);
  const [tituloHistorico, setTituloHistorico] = useState(
    historyItem?.titulo ?? entrada?.titulo ?? "Atividade adaptada"
  );
  const [disciplinaHistorico, setDisciplinaHistorico] = useState(historyItem?.disciplina ?? "");
  const [anoHistorico, setAnoHistorico] = useState(historyItem?.ano_escolar ?? "");
  const [salvandoHistorico, setSalvandoHistorico] = useState(false);
  const [historicoMsg, setHistoricoMsg] = useState<string | null>(null);
  const [historicoErro, setHistoricoErro] = useState<string | null>(null);
  const [precisaSanitizarPii, setPrecisaSanitizarPii] = useState(false);

  const porId = useMemo(
    () => new Map<string, QuestaoEtapa5>((entrada?.questoes ?? []).map((q) => [q.id, q])),
    [entrada]
  );

  const isProse = entrada?.content_mode === "prose";
  const rotulosPorId = useMemo(() => {
    const map = new Map<string, string>();
    for (const q of entrada?.questoes ?? []) {
      if (q.rotulo) map.set(q.id, q.rotulo);
    }
    return map;
  }, [entrada]);

  useEffect(() => {
    if (historyItem) {
      setSavedHistoryId(historyItem.id);
      setTituloHistorico(historyItem.titulo);
      setDisciplinaHistorico(historyItem.disciplina ?? "");
      setAnoHistorico(historyItem.ano_escolar ?? "");
    } else if (entrada?.titulo) {
      setTituloHistorico(entrada.titulo);
    }
  }, [historyItem, entrada?.titulo]);

  useEffect(() => {
    if (demo) {
      setTracesPorId(new Map());
      return;
    }
    const step4 = loadStep4ResultFromSession();
    if (step4?.questoes_trace) {
      setTracesPorId(new Map(step4.questoes_trace.map((t) => [t.id, t])));
    }
  }, [demo, entrada]);

  const reprovadasAuditor = useMemo(() => {
    if (!entrada) return [];
    return entrada.questoes
      .map((q, idx) => ({ questao: q, numero: idx + 1, trace: tracesPorId.get(q.id) }))
      .filter((item) => item.trace && (item.trace.requer_revisao_humana || !item.trace.aprovado_final));
  }, [entrada, tracesPorId]);

  useEffect(() => {
    if (!entrada || entrada.questoes.length === 0 || iniciada.current === tentativa) return;
    iniciada.current = tentativa; // evita criar duas sessões no modo estrito do React
    setCarregando(true);
    setErro(null);
    criarSessao(
      entrada.questoes.map((q) => ({ id: q.id, original: q.original, adaptado: q.adaptado })),
      historyItem?.titulo ?? entrada.titulo
    )
      .then(async (s) => {
        if (historyItem && historyItem.questoes.length > 0) {
          const aprovadasPorId = new Map(historyItem.questoes.map((q) => [q.id, Boolean(q.aprovada)]));
          const edicoes = s.questoes
            .filter((q) => aprovadasPorId.get(q.id) === true)
            .map((q) => ({ id: q.id, aprovada: true }));
          const deveHomologar =
            historyItem.status === "homologada" &&
            s.questoes.length > 0 &&
            s.questoes.every((q) => aprovadasPorId.get(q.id) === true);
          if (edicoes.length > 0 || deveHomologar) {
            return await salvarRevisao(s.id, {
              questoes: edicoes,
              ...(deveHomologar ? { homologar: true } : {}),
            });
          }
        }
        return s;
      })
      .then((s) => {
        setSessao(s);
        setLiveEstado({ questoes: s.questoes, homologada: s.homologada });
      })
      .catch((e) => setErro(e instanceof SessaoRevisaoError ? e.message : "Não foi possível abrir a revisão."))
      .finally(() => setCarregando(false));
  }, [entrada, tentativa, historyItem]);

  const salvarNoHistorico = async (autoSanitizar = false) => {
    if (!sessao || !entrada) return;
    const estadoAtual = liveEstado ?? { questoes: sessao.questoes, homologada: sessao.homologada };
    const caracteristicasUnicas =
      historyItem?.caracteristicas_ids && historyItem.caracteristicas_ids.length > 0
        ? historyItem.caracteristicas_ids
        : Array.from(new Set(entrada.questoes.map((q) => q.id_caracteristica).filter(Boolean)));
    const nivelPrincipal = (historyItem?.nivel_andaime ?? entrada.questoes[0]?.nivel ?? 2) as 1 | 2 | 3;

    const payload: SaveHistoryPayload = {
      titulo: tituloHistorico.trim() || "Atividade adaptada",
      disciplina: disciplinaHistorico.trim() || null,
      ano_escolar: anoHistorico.trim() || null,
      nivel_andaime: nivelPrincipal,
      caracteristicas_ids: caracteristicasUnicas,
      travas_curriculares: historyItem?.travas_curriculares ?? {},
      questoes: estadoAtual.questoes.map((q) => {
        const meta = porId.get(q.id);
        return {
          id: q.id,
          original: q.original,
          adaptado: q.adaptado,
          editada: q.editada,
          aprovada: q.aprovada,
          justificativas: meta?.justificativas ?? [],
          ...(meta?.recomendacao_docente ? { recomendacao_docente: meta.recomendacao_docente } : {}),
        };
      }),
      metricas: {
        ...(historyItem?.metricas ?? {}),
        ...(entrada.content_mode ? { content_mode: entrada.content_mode } : {}),
      },
      status: estadoAtual.homologada ? "homologada" : "rascunho",
    };

    setSalvandoHistorico(true);
    setHistoricoErro(null);
    setHistoricoMsg(null);
    setPrecisaSanitizarPii(false);

    try {
      const saved = savedHistoryId
        ? await updateHistoryActivity(savedHistoryId, payload, autoSanitizar)
        : await createHistoryActivity(payload, autoSanitizar);
      setSavedHistoryId(saved.id);
      setHistoricoMsg(
        saved.status === "homologada"
          ? "Atividade homologada salva no seu histórico!"
          : "Rascunho salvo no seu histórico!"
      );
    } catch (e) {
      if (e instanceof HistoryApiError) {
        setHistoricoErro(e.message);
        if (e.code === "PII_DETECTED") {
          setPrecisaSanitizarPii(true);
        }
      } else {
        setHistoricoErro("Não foi possível salvar no histórico agora.");
      }
    } finally {
      setSalvandoHistorico(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5EDF0] text-[#0D0221] dark:bg-[#0D0221] dark:text-[#F5EDF0]">
      <IrisHeader currentStep={5} teacherEmail={teacherEmail} />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-start gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:flex-row">
        <IrisSidebar currentStep={5} enabledSteps={[1, 2, 3, 4, 5]} onNavigateStep={(s) => router.push(`/etapa-${s}`)} />

        <main id="conteudo-principal" className="min-w-0 flex-1 space-y-5">
          <section
            aria-labelledby="titulo-etapa-5"
            className="rounded-2xl bg-white dark:bg-[#160A30] hc-surface border border-[#335C67]/20 dark:border-white/15 p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#335C67]/15 dark:border-white/10 pb-4">
              <div className="space-y-1.5 min-w-0">
                <div className="inline-flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B53319] dark:text-[#FF8A70]">
                  <span>{STEP_TITLES[5]}</span>
                  {isProse && (
                    <span className="rounded-full bg-[#E6F0F2] px-2.5 py-0.5 text-[11px] font-bold normal-case tracking-normal text-[#1F4650] dark:bg-[#1E3A44] dark:text-[#CDE8F0]">
                      Texto corrido
                    </span>
                  )}
                </div>
                <h1
                  id="titulo-etapa-5"
                  className="text-xl sm:text-2xl font-black text-[#0D0221] dark:text-white tracking-tight"
                >
                  {isProse
                    ? "Revise a adaptação do texto corrido, bloco por bloco"
                    : "Revise a adaptação, questão por questão"}
                </h1>
                <p className="text-sm text-[#3C354D] dark:text-[#D5CFE3]">
                  Compare, edite se quiser e aprove {isProse ? "todos os blocos" : "todas as questões"} para exportar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push("/etapa-4")}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#335C67]/30 bg-white dark:bg-[#1E103D] hc-inner px-3.5 py-2 text-xs font-bold text-[#1C152B] dark:text-white hover:bg-[#335C67]/10 dark:hover:bg-white/10 transition-colors flex-shrink-0"
              >
                <ArrowLeft className="h-4 w-4 text-[#335C67] dark:text-[#9FD0DE]" aria-hidden="true" />
                <span>Voltar para Etapa 4</span>
              </button>
            </div>

            {demo && (
              <p role="note" className="flex items-start gap-2 rounded-xl border border-[#B45309]/30 bg-[#FFF1DC] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#5C2A00] dark:bg-[#4A2A08] dark:text-[#FFE2B8]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Exemplo ilustrativo (não gerado pela IA).</span>
              </p>
            )}

            {reprovadasAuditor.length > 0 && (
              <div
                role="alert"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#B45309]/35 bg-[#FFF1DC] px-4 py-3 text-xs sm:text-sm text-[#5C2A00] dark:bg-[#4A2A08] dark:text-[#FFE2B8]"
              >
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-bold">
                      {formatarResumoRevisao(
                        reprovadasAuditor.map((r) => r.numero),
                        entrada?.questoes.length ?? reprovadasAuditor.length,
                        isProse
                      )}
                    </p>
                    <p className="mt-0.5 text-xs">
                      Confira os avisos em cada item antes de aprovar.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => router.push("/etapa-4")}
                  className="self-start sm:self-center shrink-0 min-h-[44px] rounded-xl border border-[#5C2A00]/35 dark:border-[#FFE2B8]/35 bg-[#FFF8EC] hover:bg-white dark:bg-[#3A2006] dark:hover:bg-[#522D0A] px-3.5 py-2 text-xs font-bold transition-colors"
                >
                  Ver detalhes
                </button>
              </div>
            )}
          </section>

          {!entrada || entrada.questoes.length === 0 ? (
            <div
              role="status"
              className="rounded-2xl border border-[#335C67]/20 dark:border-white/15 bg-white dark:bg-[#160A30] hc-surface p-5 text-sm text-[#1C152B] dark:text-[#F2EFF8] shadow-sm"
            >
              Nenhuma adaptação pronta. Conclua a Etapa 4 primeiro.
            </div>
          ) : erro ? (
            <div
              role="alert"
              className="space-y-3 rounded-2xl border border-red-700/40 bg-white dark:bg-[#160A30] hc-surface p-5 text-sm text-red-900 dark:text-red-200 shadow-sm"
            >
              <p className="font-semibold">{erro}</p>
              <button
                type="button"
                onClick={() => setTentativa((n) => n + 1)}
                className="min-h-[44px] rounded-xl bg-[#C9411F] hover:bg-[#B23618] px-4 py-2 text-xs font-bold text-white transition-colors"
              >
                Tentar de novo
              </button>
            </div>
          ) : carregando || !sessao ? (
            <div
              role="status"
              className="rounded-2xl border border-[#335C67]/20 dark:border-white/15 bg-white dark:bg-[#160A30] hc-surface p-5 text-sm font-medium text-[#1C152B] dark:text-[#F2EFF8] shadow-sm"
            >
              Abrindo a revisão…
            </div>
          ) : (
            <>
              <ReviewEditor
                sessao={sessao}
                onStateChange={setLiveEstado}
                contentMode={entrada.content_mode ?? "questions"}
                rotulosPorId={rotulosPorId}
                extras={(q, i) => {
                  const dados = porId.get(q.id);
                  if (!dados) return null;
                  const trace = tracesPorId.get(q.id);
                  const apresentacao = trace
                    ? montarApresentacaoDocente(trace, FALLBACK_OFFICIAL_CATALOG.caracteristicas)
                    : null;
                  const reprovada = Boolean(apresentacao && !apresentacao.integridade.aprovada);
                  const pontosAtencao = apresentacao?.integridade.pontosAtencao ?? [];
                  return (
                    <div className="space-y-2.5">
                      {reprovada && (
                        <div
                          role="note"
                          className="flex items-start gap-2.5 rounded-xl border border-[#B45309]/35 bg-[#FFF1DC] px-3.5 py-2.5 text-xs text-[#5C2A00] dark:bg-[#4A2A08] dark:text-[#FFE2B8]"
                        >
                          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <div className="space-y-1">
                            <span className="font-bold block">Revisão recomendada</span>
                            {pontosAtencao.length > 0 && (
                              <ul className="list-disc pl-4 space-y-0.5">
                                {pontosAtencao.map((ponto, idx) => (
                                  <li key={idx}>{ponto}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      )}
                      <JustificativaCard
                        numero={i + 1}
                        unidade={isProse ? "bloco" : "questão"}
                        cartao={montarCartao(dados, FALLBACK_OFFICIAL_CATALOG.caracteristicas)}
                        original={q.original}
                        adaptado={q.adaptado}
                        indicadores={indicadoresAndaime(q.adaptado)}
                        apresentacao={apresentacao}
                        traceTecnico={trace ?? null}
                      />
                    </div>
                  );
                }}
              />

              <section
                aria-label="Salvar no histórico da conta docente"
                className="rounded-2xl border border-[#335C67]/20 dark:border-white/15 bg-white dark:bg-[#160A30] hc-surface p-5 sm:p-6 space-y-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-[#0D0221] dark:text-white flex items-center gap-2">
                      <BookmarkCheck className="w-5 h-5 text-[#335C67] dark:text-[#9FD0DE]" aria-hidden="true" />
                      <span>{savedHistoryId ? "Atualizar no Meu Histórico" : "Salvar no Meu Histórico"}</span>
                    </h2>
                    <p className="text-xs text-[#3C354D] dark:text-[#D5CFE3] mt-0.5">
                      Privacidade verificada automaticamente (sem dados de alunos).
                    </p>
                  </div>
                  {savedHistoryId && (
                    <Link
                      href="/historico"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#335C67]/30 dark:border-white/25 bg-white dark:bg-[#1E103D] hc-inner px-3.5 py-2 text-xs font-bold text-[#264953] dark:text-[#9FD0DE] hover:bg-[#335C67]/10 dark:hover:bg-white/10 transition-colors"
                    >
                      <FolderClock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ver em Minhas Atividades</span>
                    </Link>
                  )}
                </div>

                {!isAuthenticated ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F7F5F7] dark:bg-[#1E103D] hc-inner border border-[#335C67]/15 dark:border-white/15 p-3.5 text-xs sm:text-sm text-[#1C152B] dark:text-[#F2EFF8]">
                    <span>Entre na sua conta para salvar no histórico.</span>
                    <Link
                      href="/"
                      className="inline-flex min-h-[44px] items-center rounded-xl bg-[#C9411F] hover:bg-[#B23618] px-4 py-2 text-xs font-bold text-white transition-colors"
                    >
                      Entrar / Criar conta
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label htmlFor="hist-titulo" className="block text-xs font-bold text-[#1C152B] dark:text-[#F2EFF8] mb-1">
                          Título da atividade
                        </label>
                        <input
                          id="hist-titulo"
                          type="text"
                          maxLength={120}
                          value={tituloHistorico}
                          onChange={(e) => setTituloHistorico(e.target.value)}
                          className="w-full min-h-[44px] rounded-xl border border-[#335C67]/25 dark:border-white/20 bg-white dark:bg-[#0D0221] hc-inner px-3 text-sm text-[#0D0221] dark:text-white focus:border-[#C9411F] focus:ring-2 focus:ring-[#C9411F]/20 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="hist-disciplina" className="block text-xs font-bold text-[#1C152B] dark:text-[#F2EFF8] mb-1">
                          Disciplina (opcional)
                        </label>
                        <input
                          id="hist-disciplina"
                          type="text"
                          maxLength={80}
                          placeholder="Ex.: Ciências"
                          value={disciplinaHistorico}
                          onChange={(e) => setDisciplinaHistorico(e.target.value)}
                          className="w-full min-h-[44px] rounded-xl border border-[#335C67]/25 dark:border-white/20 bg-white dark:bg-[#0D0221] hc-inner px-3 text-sm text-[#0D0221] dark:text-white placeholder:text-[#575266] dark:placeholder:text-[#A9A1BD] focus:border-[#C9411F] focus:ring-2 focus:ring-[#C9411F]/20 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="hist-ano" className="block text-xs font-bold text-[#1C152B] dark:text-[#F2EFF8] mb-1">
                          Ano escolar (opcional)
                        </label>
                        <input
                          id="hist-ano"
                          type="text"
                          maxLength={60}
                          placeholder="Ex.: 7º ano"
                          value={anoHistorico}
                          onChange={(e) => setAnoHistorico(e.target.value)}
                          className="w-full min-h-[44px] rounded-xl border border-[#335C67]/25 dark:border-white/20 bg-white dark:bg-[#0D0221] hc-inner px-3 text-sm text-[#0D0221] dark:text-white placeholder:text-[#575266] dark:placeholder:text-[#A9A1BD] focus:border-[#C9411F] focus:ring-2 focus:ring-[#C9411F]/20 focus:outline-none"
                        />
                      </div>
                    </div>

                    {historicoErro && (
                      <div role="alert" className="rounded-xl border border-red-700/40 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-900 dark:text-red-200 space-y-2">
                        <p className="flex items-center gap-1.5 font-semibold">
                          <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{historicoErro}</span>
                        </p>
                        {precisaSanitizarPii && (
                          <button
                            type="button"
                            disabled={salvandoHistorico}
                            onClick={() => salvarNoHistorico(true)}
                            className="min-h-[44px] rounded-xl bg-[#C9411F] hover:bg-[#B23618] px-3.5 py-2 font-bold text-white transition-colors"
                          >
                            Sanitizar dados pessoais e salvar
                          </button>
                        )}
                      </div>
                    )}

                    {historicoMsg && (
                      <p role="status" className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>{historicoMsg}</span>
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={salvandoHistorico}
                      onClick={() => salvarNoHistorico(false)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#335C67] hover:bg-[#274851] disabled:opacity-60 px-4 py-2 text-xs font-bold text-white transition-colors"
                    >
                      {salvandoHistorico ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>{savedHistoryId ? "Atualizar no Meu Histórico" : "Salvar no Meu Histórico"}</span>
                    </button>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
