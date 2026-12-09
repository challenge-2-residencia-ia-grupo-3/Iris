"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, FileText, FileType2, Loader2, ShieldCheck } from "lucide-react";
import {
  baixarSessao,
  diferencas,
  salvarRevisao,
  SessaoRevisao,
  SessaoRevisaoError,
} from "@/services/sessionReview";
import {
  definirAprovacao,
  editarQuestao,
  EstadoRevisao,
  podeExportar,
  podeHomologar,
  QuestaoRevisao,
  resumo,
} from "@/services/reviewState";
import type { FormatoMaterial } from "@/services/materialExport";
import type { MaterialContentMode } from "@/services/materialsApi";
import { PreviaAdaptada } from "./TextoAdaptado";

interface Props {
  /** Sessão já criada no servidor (POST /api/v1/sessions) com as questões ou blocos original/adaptado. */
  sessao: SessaoRevisao;
  /** Conteúdo extra abaixo de cada par de colunas (ex.: cartão de justificativa pedagógica, Etapa 5). */
  extras?: (questao: QuestaoRevisao, indice: number) => React.ReactNode;
  /** Notifica o componente pai sempre que questões/aprovações/homologação mudam. */
  onStateChange?: (estado: EstadoRevisao) => void;
  /** Modo estrutural do material (padrão: "questions"). */
  contentMode?: MaterialContentMode;
  /** Rótulos opcionais por ID (ex.: título da seção em textos corridos). */
  rotulosPorId?: Map<string, string>;
}

const ATRASO_SALVAR_MS = 600;

/**
 * Revisão docente (História 2.2.2): edição inline da coluna adaptada, aprovação por questão/bloco, confirmação
 * final e exportação só depois da homologação. A trava real está no servidor; aqui o botão só reflete.
 * Usado pela Etapa 5 (História 2.2.1), que acrescenta o cartão de justificativas via `extras`.
 */
export function ReviewEditor({
  sessao,
  extras,
  onStateChange,
  contentMode = "questions",
  rotulosPorId,
}: Props) {
  const isProse = contentMode === "prose";
  const [estado, setEstado] = useState<EstadoRevisao>({ questoes: sessao.questoes, homologada: sessao.homologada });
  const [confirmado, setConfirmado] = useState(sessao.questoes);
  const [salvando, setSalvando] = useState(false);
  const [exportando, setExportando] = useState<FormatoMaterial | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const emVoo = useRef(false);

  useEffect(() => {
    onStateChange?.(estado);
  }, [estado, onStateChange]);

  const pendente = diferencas(estado.questoes, confirmado).length > 0;
  const salvo = !pendente && !salvando;

  const sincronizar = useCallback(async () => {
    if (emVoo.current) return;
    const envio = diferencas(estado.questoes, confirmado);
    if (envio.length === 0) return;
    emVoo.current = true;
    setSalvando(true);
    try {
      const resp = await salvarRevisao(sessao.id, { questoes: envio });
      setConfirmado(resp.questoes);
      setErro(null);
    } catch (e) {
      setErro(e instanceof SessaoRevisaoError ? e.message : "Não foi possível salvar as edições.");
    } finally {
      emVoo.current = false;
      setSalvando(false);
    }
  }, [estado.questoes, confirmado, sessao.id]);

  useEffect(() => {
    if (!pendente) return;
    const t = setTimeout(sincronizar, ATRASO_SALVAR_MS);
    return () => clearTimeout(t);
  }, [pendente, sincronizar]);

  const temQuestaoVazia = estado.questoes.some((q) => !q.adaptado.trim());
  const todasAprovadas = estado.questoes.length > 0 && estado.questoes.every((q) => q.aprovada);

  const aprovarTodas = () => {
    if (temQuestaoVazia || todasAprovadas) return;
    setEstado((e) => e.questoes.reduce((acc, q) => definirAprovacao(acc, q.id, true), e));
  };

  const homologarAgora = async () => {
    if (!podeHomologar(estado) || !salvo) return;
    setErro(null);
    try {
      const resp = await salvarRevisao(sessao.id, { homologar: true });
      setConfirmado(resp.questoes);
      setEstado((e) => ({
        ...e,
        homologada: resp.homologada && podeHomologar(e) && diferencas(e.questoes, resp.questoes).length === 0,
      }));
    } catch (e) {
      setErro(e instanceof SessaoRevisaoError ? e.message : "Não foi possível confirmar a revisão.");
    }
  };

  const exportar = async (formato: FormatoMaterial) => {
    if (!podeExportar(estado, salvo)) return;
    setExportando(formato);
    setErro(null);
    try {
      await baixarSessao(sessao.id, formato);
    } catch (e) {
      setErro(e instanceof SessaoRevisaoError ? e.message : "Não foi possível exportar a atividade.");
    } finally {
      setExportando(null);
    }
  };

  const { aprovadas, total } = resumo(estado);
  const liberado = podeExportar(estado, salvo);

  return (
    <section aria-label="Revisão da atividade adaptada" className="space-y-4">
      <ul className="space-y-4">
        {estado.questoes.map((q, i) => {
          const rotulo = rotulosPorId?.get(q.id);
          const ariaItem = isProse
            ? rotulo
              ? `Bloco ${i + 1}: ${rotulo}`
              : `Bloco ${i + 1}`
            : `Questão ${i + 1}`;
          const headingOriginal = isProse
            ? rotulo
              ? `Original · bloco ${i + 1} (${rotulo})`
              : `Original · bloco ${i + 1}`
            : `Original · questão ${i + 1}`;

          return (
            <li
              key={q.id}
              aria-label={ariaItem}
              className={`grid grid-cols-1 gap-3 sm:gap-4 rounded-2xl border bg-white dark:bg-[#160A30] hc-surface p-4 sm:p-5 shadow-sm md:grid-cols-2 transition-colors ${
                q.aprovada
                  ? "border-emerald-600/45 dark:border-emerald-400/40"
                  : "border-[#335C67]/20 dark:border-white/15"
              }`}
            >
              <div className="min-w-0 rounded-xl border border-[#335C67]/15 dark:border-white/15 bg-[#F7F5F7] dark:bg-[#1E103D] hc-inner p-3.5 sm:p-4">
                <h2 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#335C67] dark:text-[#9FD0DE]">
                  {headingOriginal}
                </h2>
                <p className="iris-reading-surface whitespace-pre-wrap break-words text-sm leading-relaxed text-[#1C152B] dark:text-[#F2EFF8]">
                  {q.original}
                </p>
              </div>
              <div className="min-w-0 flex flex-col">
                <label
                  htmlFor={`adaptado-${q.id}`}
                  className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-[#962910] dark:text-[#FFB4A2]"
                >
                  {isProse ? "Adaptado (edite à vontade)" : "Adaptada (edite à vontade)"}
                  {q.editada ? (isProse ? " · editado por você" : " · editada por você") : ""}
                </label>
                <textarea
                  id={`adaptado-${q.id}`}
                  value={q.adaptado}
                  onChange={(ev) => setEstado((e) => editarQuestao(e, q.id, ev.target.value))}
                  rows={Math.max(3, q.adaptado.split("\n").length + 1)}
                  className="iris-reading-surface w-full rounded-xl border border-[#335C67]/25 dark:border-white/20 bg-white dark:bg-[#0D0221] hc-inner px-3.5 py-2.5 text-sm leading-relaxed text-[#0D0221] dark:text-white focus:border-[#C9411F] focus:ring-2 focus:ring-[#C9411F]/20 focus:outline-none transition-colors"
                />
                <PreviaAdaptada texto={q.adaptado} numero={i + 1} unidade={isProse ? "bloco" : "questão"} />
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => setEstado((e) => definirAprovacao(e, q.id, !q.aprovada))}
                    aria-pressed={q.aprovada}
                    disabled={!q.adaptado.trim()}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs sm:text-sm transition-colors disabled:opacity-55 ${
                      q.aprovada
                        ? "border-emerald-700/50 bg-[#E6F4EE] text-[#0F5132] dark:border-emerald-400/40 dark:bg-[#112E24] dark:text-[#A7F3D0] font-bold"
                        : "border-[#335C67]/30 bg-white text-[#1C152B] hover:bg-[#335C67]/10 dark:border-white/25 dark:bg-[#1E103D] dark:text-white dark:hover:bg-white/10 font-semibold hc-inner"
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {isProse
                      ? q.aprovada
                        ? "Bloco aprovado"
                        : "Aprovar bloco"
                      : q.aprovada
                      ? "Questão aprovada"
                      : "Aprovar questão"}
                  </button>
                </div>
              </div>
              {extras && <div className="min-w-0 md:col-span-2">{extras(q, i)}</div>}
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#335C67]/20 dark:border-white/15 bg-white dark:bg-[#160A30] hc-surface p-4 sm:p-5 shadow-sm">
        <span className="text-xs sm:text-sm font-semibold tabular-nums text-[#1C152B] dark:text-[#F2EFF8]" aria-live="polite">
          {aprovadas} de {total} {isProse ? "blocos aprovados" : "questões aprovadas"} · {salvando ? "salvando…" : pendente ? "alterações por salvar" : "tudo salvo"}
        </span>
        <div className="flex flex-wrap items-center gap-2.5">
          {!todasAprovadas && total > 1 && (
            <button
              type="button"
              onClick={aprovarTodas}
              disabled={temQuestaoVazia}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#335C67]/30 dark:border-white/25 bg-white dark:bg-[#1E103D] hc-inner px-3.5 py-2 text-xs sm:text-sm font-bold text-[#264953] dark:text-[#CBE6EE] hover:bg-[#335C67]/10 dark:hover:bg-white/10 disabled:opacity-55 transition-colors"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {isProse ? "Aprovar todos" : "Aprovar todas"}
            </button>
          )}
          <button
            type="button"
            onClick={homologarAgora}
            disabled={!podeHomologar(estado) || !salvo || estado.homologada}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm disabled:opacity-50 transition-colors ${
              estado.homologada
                ? "bg-[#156F4E]"
                : "bg-[#C9411F] hover:bg-[#B23618]"
            }`}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {estado.homologada ? "Revisão confirmada" : "Confirmar revisão final"}
          </button>
          {(["pdf", "docx"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => exportar(f)}
              disabled={!liberado || exportando !== null}
              title={
                liberado
                  ? undefined
                  : isProse
                  ? "Libera depois que você aprovar todos os blocos e confirmar a revisão final."
                  : "Libera depois que você aprovar todas as questões e confirmar a revisão final."
              }
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors disabled:opacity-55 ${
                liberado
                  ? "border-transparent bg-[#335C67] hover:bg-[#274851] text-white shadow-sm"
                  : "border-[#335C67]/25 dark:border-white/20 bg-[#F7F5F7] dark:bg-[#1E103D] hc-inner text-[#3C354D] dark:text-[#D5CFE3]"
              }`}
            >
              {exportando === f ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : f === "pdf" ? (
                <FileText className="h-4 w-4" aria-hidden="true" />
              ) : (
                <FileType2 className="h-4 w-4" aria-hidden="true" />
              )}
              Exportar {f.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      {erro && (
        <p role="alert" className="text-sm font-semibold text-red-800 dark:text-red-300">
          {erro}
        </p>
      )}
    </section>
  );
}
