import React from "react";

/** Texto com **negrito** do Agente Adaptador, sem mostrar os asteriscos. */
export function Negrito({ texto }: { texto: string }) {
  return (
    <>
      {texto.split(/(\*\*[^*\n]+\*\*)/g).map((parte, i) =>
        /^\*\*[^*\n]+\*\*$/.test(parte) ? <strong key={i}>{parte.slice(2, -2)}</strong> : <React.Fragment key={i}>{parte}</React.Fragment>
      )}
    </>
  );
}

/** `[ ]` e `[x]` do andaime viram uma caixa de conferência desenhada, com nome para leitor de tela. */
function ComCaixas({ linha }: { linha: string }) {
  return (
    <>
      {linha.split(/(\[[ xX]\])/g).map((parte, i) => {
        if (!/^\[[ xX]\]$/.test(parte)) return <Negrito key={i} texto={parte} />;
        const marcada = parte !== "[ ]";
        return (
          <span key={i} role="img" aria-label={marcada ? "caixa marcada" : "caixa para marcar"} className="inline-block align-[-0.2em]">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false" className="inline-block">
              <rect x="1.5" y="1.5" width="13" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
              {marcada && <path d="M4.5 8.5l2.5 2.5 4.5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />}
            </svg>
          </span>
        );
      })}
    </>
  );
}

interface PreviaProps {
  texto: string;
  /** Número da questão ou bloco, para o nome acessível do bloco. */
  numero: number;
  /** Tipo de unidade para o nome acessível (padrão: "questão"). */
  unidade?: "questão" | "bloco";
}

/**
 * Como o aluno verá a questão ou bloco adaptado: o mesmo texto da caixa de edição, sem a marcação
 * (`**negrito**`, `[ ]`). Acompanha o que o professor digita. A caixa de edição continua sendo a fonte de verdade.
 */
export function PreviaAdaptada({ texto, numero, unidade = "questão" }: PreviaProps) {
  const linhas = texto.split("\n");
  const artigo = unidade === "bloco" ? "o bloco" : "a questão";
  return (
    <div
      role="group"
      aria-label={`Como o aluno verá ${artigo} ${numero}`}
      data-testid={`previa-adaptada-${numero}`}
      className="mt-2.5 rounded-xl border border-dashed border-[#335C67]/35 bg-[#F7F5F7] p-3.5 text-sm leading-relaxed text-[#1C152B] dark:border-white/25 dark:bg-[#1E103D] dark:text-[#F2EFF8] hc-inner"
    >
      <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#335C67] dark:text-[#9FD0DE]">
        Como o aluno verá
      </p>
      {texto.trim() === "" ? (
        <p className="text-[#3C354D] dark:text-[#D5CFE3]">A versão adaptada está vazia.</p>
      ) : (
        <div className="iris-reading-surface space-y-1 break-words">
          {linhas.map((linha, i) =>
            linha.trim() === "" ? <div key={i} className="h-2" aria-hidden="true" /> : (
              <p key={i} className="whitespace-pre-wrap">
                <ComCaixas linha={linha} />
              </p>
            )
          )}
        </div>
      )}
    </div>
  );
}
