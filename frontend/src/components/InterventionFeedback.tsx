"use client";

import React, { useId, useMemo, useRef, useState } from "react";
import { ClipboardCheck, Loader2, Plus } from "lucide-react";
import {
  EFICACIAS,
  historicoOrdenado,
  PerfilPortatilError,
  ROTULO_EFICACIA,
  resumoEficacia,
  type EficaciaIntervencao,
  type PerfilPedagogicoPortatil,
} from "@/services/portableProfile";
import {
  MAX_ESTRATEGIA,
  MAX_OBSERVACAO,
  registrarIntervencao,
  validarIntervencao,
  type NovaIntervencao,
} from "@/services/interventionHistory";

interface Props {
  perfil: PerfilPedagogicoPortatil;
  /** Nome legível por id de característica (catálogo). Sem ele, mostra o próprio id. */
  nomes?: Record<string, string>;
  onPerfilAtualizado: (perfil: PerfilPedagogicoPortatil) => void;
}

const VAZIO: NovaIntervencao = { estrategia: "", id_caracteristica: "", eficacia: "", observacao: "" };

const CLASSE_EFICACIA: Record<EficaciaIntervencao, string> = {
  alta: "bg-[#E1F2E5] text-[#14532D] dark:bg-[#1C3B26] dark:text-[#C8F0D4]",
  media: "bg-[#FFF1DC] text-[#5C2A00] dark:bg-[#4A2A08] dark:text-[#FFE2B8]",
  baixa: "bg-[#FDE4E1] text-[#7A1F14] dark:bg-[#4A1A14] dark:text-[#FFD0CA]",
};

/**
 * Registra se uma estratégia funcionou (eficácia alta, média ou baixa) para uma característica do perfil e mostra o
 * histórico. O servidor valida e devolve o perfil atualizado; nada fica no servidor (RNF-01).
 */
export function InterventionFeedback({ perfil, nomes = {}, onPerfilAtualizado }: Props) {
  const uid = useId();
  const [dados, setDados] = useState<NovaIntervencao>(VAZIO);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const estrategiaRef = useRef<HTMLInputElement>(null);

  const nome = (id: string) => nomes[id] ?? id;
  const historico = useMemo(() => historicoOrdenado(perfil), [perfil]);
  const resumo = useMemo(() => resumoEficacia(perfil), [perfil]);
  const recentesPrimeiro = useMemo(() => [...historico].reverse(), [historico]);

  const mudar = <K extends keyof NovaIntervencao>(campo: K, valor: NovaIntervencao[K]) => {
    setDados((d) => ({ ...d, [campo]: valor }));
    setErro(null);
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    const problema = validarIntervencao(dados, perfil.caracteristicas_selecionadas);
    if (problema) {
      setErro(problema);
      setAviso(null);
      return;
    }
    setEnviando(true);
    setErro(null);
    setAviso(null);
    try {
      const atualizado = await registrarIntervencao(perfil, dados);
      onPerfilAtualizado(atualizado);
      setDados((d) => ({ ...VAZIO, id_caracteristica: d.id_caracteristica }));
      setAviso("Registro adicionado ao histórico do perfil.");
      estrategiaRef.current?.focus();
    } catch (err) {
      setErro(err instanceof PerfilPortatilError ? err.message : "Não foi possível registrar a eficácia.");
    } finally {
      setEnviando(false);
    }
  };

  const campo =
    "w-full min-h-[44px] rounded-xl border border-[#335C67]/30 dark:border-white/20 bg-white dark:bg-[#0D0221] hc-inner px-3 py-2 text-sm text-[#0D0221] dark:text-[#F5EDF0] placeholder:text-[#575266] dark:placeholder:text-[#A9A1BD] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E35336]";

  return (
    <section
      aria-labelledby={`${uid}-titulo`}
      className="rounded-xl border border-[#335C67]/20 dark:border-white/15 bg-white dark:bg-[#160A30] hc-surface p-3.5 space-y-3"
    >
      <div className="flex items-center gap-2">
        <ClipboardCheck className="w-4 h-4 text-[#C9411F] dark:text-[#FF8A70]" aria-hidden="true" />
        <h3 id={`${uid}-titulo`} className="text-sm font-extrabold text-[#0D0221] dark:text-[#F5EDF0]">
          Eficácia das intervenções
        </h3>
      </div>
      <p className="text-xs text-[#3C354D] dark:text-[#D5CFE3]">
        Registre se uma estratégia funcionou para o aluno. Descreva só o que foi feito e observado; não inclua nome, laudo ou medicação.
      </p>

      <form onSubmit={enviar} className="space-y-3" noValidate>
        <div>
          <label htmlFor={`${uid}-car`} className="block text-xs font-bold mb-1">
            Característica
          </label>
          <select
            id={`${uid}-car`}
            value={dados.id_caracteristica}
            onChange={(e) => mudar("id_caracteristica", e.target.value)}
            className={campo}
          >
            <option value="">Selecione…</option>
            {perfil.caracteristicas_selecionadas.map((id) => (
              <option key={id} value={id}>
                {nome(id)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${uid}-est`} className="block text-xs font-bold mb-1">
            Estratégia utilizada
          </label>
          <input
            id={`${uid}-est`}
            ref={estrategiaRef}
            type="text"
            value={dados.estrategia}
            maxLength={MAX_ESTRATEGIA}
            onChange={(e) => mudar("estrategia", e.target.value)}
            placeholder="Ex.: fragmentação da prova em checklist"
            className={campo}
          />
        </div>

        <fieldset>
          <legend className="text-xs font-bold mb-1">Eficácia</legend>
          <div className="flex flex-wrap gap-2">
            {EFICACIAS.map((ef) => {
              const marcado = dados.eficacia === ef;
              return (
                <label
                  key={ef}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border text-sm font-bold cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-[#E35336] ${
                    marcado
                      ? "border-[#C9411F] dark:border-[#FF8A70] bg-[#FDF1EE] dark:bg-[#2D1426] hc-active-nav"
                      : "border-[#335C67]/30 dark:border-white/20 bg-[#F7F5F7] dark:bg-[#1E103D] hc-inner"
                  }`}
                >
                  <input
                    type="radio"
                    name={`${uid}-eficacia`}
                    value={ef}
                    checked={marcado}
                    onChange={() => mudar("eficacia", ef)}
                    className="accent-[#C9411F]"
                  />
                  {ROTULO_EFICACIA[ef]}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor={`${uid}-obs`} className="block text-xs font-bold mb-1">
            Observação pedagógica <span className="font-normal">(opcional)</span>
          </label>
          <textarea
            id={`${uid}-obs`}
            rows={3}
            value={dados.observacao}
            maxLength={MAX_OBSERVACAO}
            onChange={(e) => mudar("observacao", e.target.value)}
            placeholder="Ex.: terminou a prova inteira e ficou mais calmo."
            aria-describedby={`${uid}-cont`}
            className={campo}
          />
          <p id={`${uid}-cont`} className="mt-1 text-[11px] text-[#3C354D] dark:text-[#D5CFE3]">
            {dados.observacao.length}/{MAX_OBSERVACAO} caracteres
          </p>
        </div>

        <button
          type="submit"
          disabled={enviando}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl text-sm font-bold bg-[#335C67] hover:bg-[#274851] text-white shadow-sm disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
        >
          {enviando ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Plus className="w-4 h-4" aria-hidden="true" />
          )}
          {enviando ? "Registrando…" : "Registrar eficácia"}
        </button>
      </form>

      <div aria-live="polite" className="space-y-1">
        {erro && (
          <p
            role="alert"
            className="rounded-lg bg-[#FEF2F2] dark:bg-[#2E1118] px-3 py-2 text-xs font-bold text-[#991B1B] dark:text-[#FCA5A5]"
          >
            {erro}
          </p>
        )}
        {aviso && (
          <p
            role="status"
            className="rounded-lg bg-[#E6F4EE] dark:bg-[#112E24] px-3 py-2 text-xs font-bold text-[#0F5132] dark:text-[#A7F3D0]"
          >
            {aviso}
          </p>
        )}
      </div>

      <div>
        <h4 className="text-xs font-extrabold text-[#335C67] dark:text-[#9FD0DE]">
          Histórico ({historico.length})
        </h4>
        {historico.length === 0 ? (
          <p className="text-xs text-[#3C354D] dark:text-[#D5CFE3] mt-1">Nenhuma intervenção registrada ainda.</p>
        ) : (
          <>
            <ul className="mt-1 space-y-1 text-xs" aria-label="Resumo por característica">
              {Object.entries(resumo).map(([id, r]) => (
                <li key={id}>
                  <span className="font-bold">{nome(id)}:</span> alta {r.alta} • média {r.media} • baixa {r.baixa}
                  {" "}(última: {ROTULO_EFICACIA[r.ultima].toLowerCase()})
                </li>
              ))}
            </ul>
            <ol className="mt-2 space-y-2" aria-label="Intervenções registradas, das mais recentes para as mais antigas">
              {recentesPrimeiro.map((r, i) => (
                <li
                  key={`${r.registrado_em}-${i}`}
                  className="rounded-xl bg-[#F7F5F7] dark:bg-[#1E103D] hc-inner border border-[#335C67]/15 dark:border-white/15 p-2.5 text-xs space-y-1"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{r.estrategia}</span>
                    <span className={`px-2 py-0.5 rounded-full font-bold ${CLASSE_EFICACIA[r.eficacia]}`}>
                      Eficácia {ROTULO_EFICACIA[r.eficacia].toLowerCase()}
                    </span>
                  </div>
                  <p className="text-[#3C354D] dark:text-[#D5CFE3]">
                    {nome(r.id_caracteristica)} • {new Date(r.registrado_em).toLocaleDateString("pt-BR")}
                  </p>
                  {r.observacao && <p>{r.observacao}</p>}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </section>
  );
}
