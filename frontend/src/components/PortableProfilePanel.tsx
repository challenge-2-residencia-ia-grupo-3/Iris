"use client";

import React, { useEffect, useState } from "react";
import { Bookmark, Check, Download, FileText, Loader2, Lock, RefreshCw, Trash2 } from "lucide-react";
import {
  baixarPerfil,
  criarPerfilPortatil,
  PerfilPortatilError,
  type PerfilPedagogicoPortatil,
} from "@/services/portableProfile";
import { InterventionFeedback } from "@/components/InterventionFeedback";
import { baixarPerfilPdf } from "@/services/portableProfileExport";
import {
  listarPerfisLocais,
  removerPerfilLocal,
  salvarPerfilLocal,
} from "@/services/portableProfileStorage";

interface Props {
  selectedIds: string[];
  validIds: string[];
  /** Nome legível por id de característica, para o histórico de intervenções. */
  nomesCaracteristicas?: Record<string, string>;
  onApplyProfile?: (perfil: PerfilPedagogicoPortatil) => void;
}

/**
 * Gera, guarda neste dispositivo (sem nome nem dados pessoais/clínicos) e exporta o perfil pedagógico portátil.
 */
export function PortableProfilePanel({ selectedIds, validIds, nomesCaracteristicas, onApplyProfile }: Props) {
  const [perfil, setPerfil] = useState<PerfilPedagogicoPortatil | null>(null);
  const [perfisSalvos, setPerfisSalvos] = useState<PerfilPedagogicoPortatil[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [gerandoPdf, setGerandoPdf] = useState(false);

  useEffect(() => {
    setPerfisSalvos(listarPerfisLocais());
  }, []);

  const mostrarErro = (e: unknown, padrao: string) =>
    setErro(e instanceof PerfilPortatilError ? e.message : padrao);

  const gerar = () => {
    try {
      const novo = criarPerfilPortatil(selectedIds, validIds);
      setPerfil(novo);
      setPerfisSalvos(salvarPerfilLocal(novo));
      setErro(null);
    } catch (e) {
      setPerfil(null);
      mostrarErro(e, "Não foi possível gerar o perfil.");
    }
  };

  const aplicarSalvo = (salvo: PerfilPedagogicoPortatil) => {
    setPerfil(salvo);
    setErro(null);
    if (onApplyProfile) {
      onApplyProfile(salvo);
    }
  };

  const atualizarPerfil = (atualizado: PerfilPedagogicoPortatil) => {
    setPerfil(atualizado);
    setPerfisSalvos(salvarPerfilLocal(atualizado));
  };

  const excluirSalvo = (codigoAnonimo: string) => {
    setPerfisSalvos(removerPerfilLocal(codigoAnonimo));
    if (perfil?.codigo_anonimo === codigoAnonimo) {
      setPerfil(null);
    }
  };

  const exportarArquivo = (alvo: PerfilPedagogicoPortatil | null = perfil) => {
    if (!alvo) return;
    try {
      baixarPerfil(alvo);
      setErro(null);
    } catch (e) {
      mostrarErro(e, "Não foi possível baixar o arquivo do perfil.");
    }
  };

  const exportarPdf = async (alvo: PerfilPedagogicoPortatil | null = perfil) => {
    if (!alvo) return;
    setGerandoPdf(true);
    setErro(null);
    try {
      await baixarPerfilPdf(alvo);
    } catch (e) {
      mostrarErro(e, "Não foi possível gerar o PDF.");
    } finally {
      setGerandoPdf(false);
    }
  };

  // Se a seleção mudou depois de gerado, o perfil mostrado já não corresponde: exige gerar de novo.
  const desatualizado =
    perfil !== null &&
    (perfil.caracteristicas_selecionadas.length !== selectedIds.length ||
      perfil.caracteristicas_selecionadas.some((id) => !selectedIds.includes(id)));

  const formatarQtd = (qtd: number) =>
    qtd === 1 ? "1 característica" : `${qtd} características`;

  return (
    <section
      aria-label="Perfil pedagógico portátil"
      className="rounded-xl border border-[#335C67]/20 dark:border-white/15 bg-[#F7F5F7] dark:bg-[#1E103D] hc-inner p-3.5 sm:p-4 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#C9411F] dark:text-[#FF8A70] flex-shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-extrabold text-[#0D0221] dark:text-[#F5EDF0]">
              Perfil pedagógico portátil
            </h2>
          </div>
          <p className="flex items-start gap-1.5 text-xs text-[#3C354D] dark:text-[#D5CFE3]">
            <Lock className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-[#335C67] dark:text-[#9FD0DE]" aria-hidden="true" />
            <span>
              Salvo apenas neste dispositivo com código anônimo (sem nome, laudo ou CID).
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={gerar}
          disabled={selectedIds.length === 0}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#335C67] hover:bg-[#274851] text-white shadow-sm disabled:opacity-45 disabled:cursor-not-allowed transition-colors flex-shrink-0 self-start sm:self-center"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          {perfil ? "Gerar novo código" : "Salvar perfil"}
        </button>
      </div>

      <div aria-live="polite" className="space-y-3">
        {erro && (
          <p
            role="alert"
            className="rounded-xl bg-[#FEF2F2] dark:bg-[#2E1118] border border-[#DC2626]/30 dark:border-[#FCA5A5]/30 px-3 py-2 text-xs font-bold text-[#991B1B] dark:text-[#FCA5A5]"
          >
            {erro}
          </p>
        )}
        {perfil && (
          <div className="rounded-xl bg-white dark:bg-[#160A30] hc-surface border border-[#335C67]/20 dark:border-white/15 p-3 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>
                Código: <strong className="font-mono">{perfil.codigo_anonimo}</strong>
              </span>
              <span aria-hidden="true">•</span>
              <span>{formatarQtd(perfil.caracteristicas_selecionadas.length)}</span>
              <span aria-hidden="true">•</span>
              <span className="text-[#3C354D] dark:text-[#D5CFE3]">
                {new Date(perfil.criado_em).toLocaleDateString("pt-BR")}
              </span>
            </div>

            {desatualizado && (
              <p
                role="status"
                className="rounded-lg bg-[#FFF1DC] dark:bg-[#4A2A08] px-2.5 py-1.5 font-bold text-[#5C2A00] dark:text-[#FFE2B8]"
              >
                A seleção mudou. Gere um novo código antes de baixar.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => exportarArquivo(perfil)}
                disabled={desatualizado}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#C9411F] hover:bg-[#B23618] text-white shadow-sm disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Baixar para reutilizar
              </button>
              <button
                type="button"
                onClick={() => exportarPdf(perfil)}
                disabled={desatualizado || gerandoPdf}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#335C67] hover:bg-[#274851] text-white shadow-sm disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                {gerandoPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {gerandoPdf ? "Gerando PDF..." : "Baixar PDF (PDI)"}
              </button>
            </div>
            <p className="text-[11px] text-[#3C354D] dark:text-[#D5CFE3]">
              Para gerar o PDF, o perfil passa pelo servidor sem ser guardado.
            </p>
          </div>
        )}

        {perfil && (
          <InterventionFeedback
            key={perfil.codigo_anonimo}
            perfil={perfil}
            nomes={nomesCaracteristicas}
            onPerfilAtualizado={atualizarPerfil}
          />
        )}

        {perfisSalvos.length > 0 && (
          <div className="rounded-xl bg-white dark:bg-[#160A30] hc-surface border border-[#335C67]/20 dark:border-white/15 p-3 space-y-2">
            <p className="text-xs font-bold text-[#335C67] dark:text-[#9FD0DE]">
              Perfis salvos neste dispositivo ({perfisSalvos.length})
            </p>
            <ul className="space-y-1.5 text-xs">
              {perfisSalvos.map((salvo) => {
                const ativo = perfil?.codigo_anonimo === salvo.codigo_anonimo;
                return (
                  <li
                    key={salvo.codigo_anonimo}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 border ${
                      ativo
                        ? "bg-[#E6F0F2] dark:bg-[#162C36] border-[#335C67]/40 dark:border-[#9FD0DE]/40 hc-active-nav"
                        : "bg-[#F7F5F7] dark:bg-[#1E103D] border-[#335C67]/15 dark:border-white/10 hc-inner"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-[#0D0221] dark:text-[#F5EDF0]">
                        {salvo.codigo_anonimo}
                      </span>
                      <span className="ml-2 text-[#3C354D] dark:text-[#D5CFE3]">
                        • {formatarQtd(salvo.caracteristicas_selecionadas.length)} •{" "}
                        {new Date(salvo.criado_em).toLocaleDateString("pt-BR")}
                        {(salvo.historico_intervencoes?.length ?? 0) > 0 &&
                          ` • ${salvo.historico_intervencoes?.length} intervenção(ões)`}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {onApplyProfile && (
                        <button
                          type="button"
                          onClick={() => aplicarSalvo(salvo)}
                          className="inline-flex min-h-[44px] items-center gap-1 px-3 py-2 rounded-lg text-[11px] font-bold bg-[#335C67] hover:bg-[#274851] text-white transition-colors"
                        >
                          <Check className="w-3 h-3" aria-hidden="true" />
                          Aplicar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => exportarArquivo(salvo)}
                        aria-label={`Baixar arquivo do perfil ${salvo.codigo_anonimo}`}
                        className="inline-flex min-h-[44px] items-center gap-1 px-3 py-2 rounded-lg text-[11px] font-bold border border-[#335C67]/25 dark:border-white/20 bg-white dark:bg-[#160A30] hc-surface text-[#0D0221] dark:text-[#F5EDF0] hover:border-[#C9411F]/60 transition-colors"
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        Baixar
                      </button>
                      <button
                        type="button"
                        onClick={() => excluirSalvo(salvo.codigo_anonimo)}
                        aria-label={`Remover perfil ${salvo.codigo_anonimo}`}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-transparent text-[#3C354D] dark:text-[#D5CFE3] hover:text-[#991B1B] dark:hover:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#2E1118] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
