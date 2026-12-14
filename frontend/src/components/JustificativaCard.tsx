"use client";

import React, { useId, useState } from "react";
import { BookMarked, BookOpen, CheckCircle2, ChevronDown, Cpu, ListChecks, ShieldAlert, Target } from "lucide-react";
import {
  CartaoPedagogico,
  contarTrechosNovos,
  IndicadorAndaime,
  marcarMudancas,
} from "@/services/comparisonCards";
import type { QuestionMultiAgentTrace } from "@/services/agentsApi";
import type { QuestaoApresentacaoDocente } from "@/services/pedagogicalPresentation";
import { Negrito } from "./TextoAdaptado";

// Classes LITERAIS (o Tailwind só gera o que está escrito por extenso). Os hexes espelham `PALETA_ETAPA5`,
// e um teste confere que são os mesmos e que passam de 4,5:1.
export const CLASSE_INDICADOR = "bg-[#E6F0F2] text-[#1F4650] dark:bg-[#1E3A44] dark:text-[#CDE8F0]";
export const CLASSE_AVISO = "bg-[#FFF1DC] text-[#5C2A00] dark:bg-[#4A2A08] dark:text-[#FFE2B8]";

interface Props {
  numero: number;
  cartao: CartaoPedagogico;
  original: string;
  adaptado: string;
  indicadores: IndicadorAndaime[];
  inicialAberto?: boolean;
  /** Resumo pedagógico em linguagem docente vindo da Etapa 4 (opcional). */
  apresentacao?: QuestaoApresentacaoDocente | null;
  /** Rastreamento técnico opcional, mantido recolhido por padrão para auditoria/devs. */
  traceTecnico?: QuestionMultiAgentTrace | null;
  /** Tipo de unidade estrutural (padrão: "questão"). */
  unidade?: "questão" | "bloco";
}

/**
 * Cartão retrátil com a justificativa pedagógica de uma questão ou bloco: conceitos-chave preservados,
 * característica funcional tratada, diretriz do DUA/MEC que fundamenta a mudança, andaimes aplicados
 * e o que mudou no texto. Disclosure acessível: botão com aria-expanded/aria-controls; funciona só com teclado.
 */
export function JustificativaCard({
  numero,
  cartao,
  original,
  adaptado,
  indicadores,
  inicialAberto = false,
  apresentacao = null,
  traceTecnico = null,
  unidade = "questão",
}: Props) {
  const [aberto, setAberto] = useState(inicialAberto);
  const [detalhesTecnicosAbertos, setDetalhesTecnicosAbertos] = useState(false);
  const idPainel = useId();
  const idTecnico = useId();
  const trechos = marcarMudancas(original, adaptado);
  const novos = contarTrechosNovos(trechos);
  const ultimaTentativa = traceTecnico?.tentativas?.[traceTecnico.tentativas.length - 1];
  const isBloco = unidade === "bloco";

  return (
    <div className="rounded-lg border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900">
      <h3 className="m-0">
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          aria-controls={idPainel}
          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-900 dark:text-slate-100"
        >
          <span className="min-w-0">
            Por que mudou · {unidade} {numero}
            <span className="block break-words text-xs font-normal text-slate-700 dark:text-slate-300">
              {cartao.caracteristicaNome}
              {cartao.principioDua ? ` · ${cartao.principioDua}` : ""}
            </span>
          </span>
          <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${aberto ? "rotate-180" : ""}`} aria-hidden />
        </button>
      </h3>

      {indicadores.length > 0 && (
        <ul
          aria-label={`Andaimes aplicados ${isBloco ? "no bloco" : "na questão"} ${numero}`}
          className="flex flex-wrap gap-2 px-3 pb-2"
        >
          {indicadores.map((ind) => (
            <li key={ind.id} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${CLASSE_INDICADOR}`}>
              <ListChecks className="h-3.5 w-3.5" aria-hidden />
              {ind.rotulo}
              {ind.quantidade > 1 ? ` (${ind.quantidade})` : ""}
            </li>
          ))}
        </ul>
      )}

      <div
        id={idPainel}
        role="region"
        aria-label={`Justificativa pedagógica ${isBloco ? "do bloco" : "da questão"} ${numero}`}
        hidden={!aberto}
        className="iris-reading-surface space-y-3 border-t border-slate-300 px-3 py-3 text-sm text-slate-900 dark:border-slate-600 dark:text-slate-100"
      >
        {!cartao.caracteristicaEncontrada && (
          <p role="note" className={`rounded-md px-3 py-2 text-xs font-semibold ${CLASSE_AVISO}`}>
            Esta característica não está no catálogo funcional carregado. Confira a adaptação com mais atenção: não há diretriz do DUA/MEC para citar.
          </p>
        )}
        {cartao.semMudanca && (
          <p role="note" className={`rounded-md px-3 py-2 text-xs font-semibold ${CLASSE_AVISO}`}>
            Nenhuma adaptação foi aplicada {isBloco ? "neste bloco" : "nesta questão"}: o texto da direita é o original.
          </p>
        )}

        {apresentacao && (apresentacao.conceitosChave.length > 0 || apresentacao.operacaoCognitiva || apresentacao.verboAvaliado) && (
          <div>
            <h4 className="flex items-center gap-1 text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
              <BookMarked className="h-4 w-4" aria-hidden /> Conceitos-chave extraídos do exercício
            </h4>
            {apresentacao.conceitosChave.length > 0 && (
              <ul aria-label={`Conceitos-chave da questão ${numero}`} className="mt-1.5 flex flex-wrap gap-1.5">
                {apresentacao.conceitosChave.map((conceito) => (
                  <li
                    key={conceito}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CLASSE_INDICADOR}`}
                  >
                    {conceito}
                  </li>
                ))}
              </ul>
            )}
            {(apresentacao.operacaoCognitiva || apresentacao.verboAvaliado) && (
              <p className="mt-1.5 text-xs text-slate-800 dark:text-slate-200">
                <span className="font-semibold">O que a questão avalia: </span>
                {apresentacao.operacaoCognitiva || apresentacao.verboAvaliado}
                {apresentacao.habilidadeBncc ? ` (BNCC: ${apresentacao.habilidadeBncc})` : ""}
              </p>
            )}
            {apresentacao.cuidadoPedagogico && (
              <p className={`mt-1.5 rounded-md px-2.5 py-1.5 text-xs ${CLASSE_AVISO}`}>
                <span className="font-semibold">Cuidado pedagógico: </span>
                {apresentacao.cuidadoPedagogico}
              </p>
            )}
          </div>
        )}

        {cartao.caracteristicaEncontrada && (
          <div>
            <h4 className="flex items-center gap-1 text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
              <Target className="h-4 w-4" aria-hidden /> Característica funcional tratada
            </h4>
            <p className="mt-1 font-semibold">{cartao.caracteristicaNome}</p>
            <p className="text-slate-800 dark:text-slate-200">{cartao.descricaoObservavel}</p>
            <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
              {cartao.principioDua} · {cartao.rotuloNivel}
            </p>
          </div>
        )}

        {apresentacao && apresentacao.estrategiasAplicadas.length > 0 && (
          <div>
            <h4 className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
              Estratégias pedagógicas aplicadas
            </h4>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {apresentacao.estrategiasAplicadas.map((estrategia, idx) => (
                <li key={idx}>
                  <span className="font-semibold">{estrategia.caracteristicaNome}: </span>
                  {estrategia.acao}
                </li>
              ))}
            </ul>
          </div>
        )}

        {cartao.justificativas.length > 0 && (
          <div>
            <h4 className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">O que foi feito</h4>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {cartao.justificativas.map((j, i) => (
                <li key={i}>{j}</li>
              ))}
            </ul>
          </div>
        )}

        {cartao.recomendacaoDocente && (
          <div data-testid="recomendacao-docente">
            <h4 className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
              Para o docente (não vai para a prova)
            </h4>
            <p className="mt-1">{cartao.recomendacaoDocente}</p>
          </div>
        )}

        {cartao.objetivoAndaime && (
          <div>
            <h4 className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">Objetivo do andaime</h4>
            <p className="mt-1">{cartao.objetivoAndaime}</p>
          </div>
        )}

        {(cartao.referencias.length > 0 || (apresentacao && apresentacao.referenciasPedagogicas.length > 0)) && (
          <div>
            <h4 className="flex items-center gap-1 text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
              <BookOpen className="h-4 w-4" aria-hidden /> Fundamentação (DUA / MEC)
            </h4>
            <ul className="mt-1 space-y-2">
              {cartao.referencias.map((r) => (
                <li key={r.doc_id} className="break-words">
                  {r.ponto_verificacao_dua && <span className="font-semibold">{r.ponto_verificacao_dua}. </span>}
                  {r.citacao_curta}
                </li>
              ))}
              {apresentacao?.referenciasPedagogicas.map((ref) => (
                <li key={ref.chave} className="break-words">
                  {ref.texto}
                </li>
              ))}
            </ul>
          </div>
        )}

        {apresentacao && (
          <div>
            <h4 className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
              Conferência de integridade
            </h4>
            <p
              className={`mt-1 flex items-start gap-2 rounded-md px-3 py-2 text-xs font-semibold ${
                apresentacao.integridade.aprovada ? CLASSE_INDICADOR : CLASSE_AVISO
              }`}
            >
              {apresentacao.integridade.aprovada ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              ) : (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              )}
              <span>
                {apresentacao.integridade.titulo}. {apresentacao.integridade.resumo}
              </span>
            </p>
          </div>
        )}

        {indicadores.length > 0 && (
          <div>
            <h4 className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">Andaimes aplicados neste texto</h4>
            <ul className="mt-1 space-y-1">
              {indicadores.map((ind) => (
                <li key={ind.id}>
                  <span className="font-semibold">{ind.rotulo}:</span> {ind.descricao}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h4 className="text-xs font-bold uppercase text-slate-700 dark:text-slate-300">O que mudou no texto</h4>
          <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
            Trecho <ins className="font-bold underline decoration-2 underline-offset-2">sublinhado e em negrito</ins> = acrescentado ou reescrito.
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words rounded-md border border-slate-300 p-2 dark:border-slate-600">
            {trechos.map((t, i) =>
              t.novo ? (
                <ins key={i} className="font-bold underline decoration-2 underline-offset-2">
                  <span className="sr-only">início do trecho acrescentado: </span>
                  <Negrito texto={t.texto} />
                  <span className="sr-only"> fim do trecho acrescentado.</span>
                </ins>
              ) : (
                <Negrito key={i} texto={t.texto} />
              )
            )}
          </p>
          <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
            {novos === 0 ? "Nenhum trecho novo." : `${novos} trecho(s) novo(s) em relação ao original.`}
          </p>
        </div>

        {traceTecnico && (
          <div className="rounded-md border border-slate-300 dark:border-slate-600">
            <button
              type="button"
              onClick={() => setDetalhesTecnicosAbertos((v) => !v)}
              aria-expanded={detalhesTecnicosAbertos}
              aria-controls={idTecnico}
              className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>Detalhes técnicos da IA · questão {numero}</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform ${detalhesTecnicosAbertos ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>
            <div
              id={idTecnico}
              hidden={!detalhesTecnicosAbertos}
              className="space-y-1.5 border-t border-slate-300 px-3 py-2.5 text-xs text-slate-800 dark:border-slate-600 dark:text-slate-200"
            >
              <p>
                <span className="font-semibold">Ciclo multiagentes: </span>
                <span className="font-mono">
                  {traceTecnico.tentativas.length} tentativa(s) · {Math.round(traceTecnico.ciclo_resumo.total_ms)} ms ·{" "}
                  {traceTecnico.ciclo_resumo.total_tokens} tok
                </span>
              </p>
              {ultimaTentativa && (
                <p>
                  <span className="font-semibold">Auditoria final: </span>
                  <span className="font-mono">
                    TRCC {ultimaTentativa.trcc !== null ? `${Math.round(ultimaTentativa.trcc * 100)}%` : "N/A"} · Escopo{" "}
                    {ultimaTentativa.escopo_aprovado ? "OK" : "Violado"}
                  </span>
                </p>
              )}
              {cartao.referencias.length > 0 && (
                <p>
                  <span className="font-semibold">IDs de documentos: </span>
                  <span className="font-mono">{cartao.referencias.map((r) => r.doc_id).join(", ")}</span>
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
