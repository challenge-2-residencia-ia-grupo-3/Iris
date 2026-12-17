"use client";

import React, { useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { GLOSSARY_ITEMS, QUIZ_QUESTIONS } from "./slidesData";

interface SupportSlideProps {
  isDark: boolean;
  printMode?: boolean;
}

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

function palette(isDark: boolean) {
  return {
    title: isDark ? "text-white" : "text-[#0D0221]",
    body: isDark ? "text-[#F5EDF0]/90" : "text-[#0D0221]/88",
    muted: isDark ? "text-[#F5EDF0]/76" : "text-[#0D0221]/74",
    teal: isDark ? "text-[#9FD0DE]" : "text-[#1D4E59]",
    good: isDark ? "text-[#7CE0AE]" : "text-[#1E5E42]",
    warm: isDark ? "text-[#F28C6B]" : "text-[#B33717]",
    surface: isDark ? "bg-[#160A30] border-white/15" : "bg-white border-[#0D0221]/14",
    badge: isDark ? "bg-white/10 text-[#9FD0DE]" : "bg-[#335C67]/12 text-[#1D4E59]",
    letter: isDark ? "bg-white/12 text-white" : "bg-[#0D0221]/8 text-[#0D0221]",
    option: isDark
      ? "border-white/20 hover:bg-white/10 text-[#F5EDF0]"
      : "border-[#0D0221]/20 hover:bg-[#0D0221]/6 text-[#0D0221]",
    goodBox: isDark ? "border-[#7CE0AE] bg-[#7CE0AE]/14" : "border-[#1E5E42] bg-[#1E5E42]/10",
    warmBox: isDark ? "border-[#F28C6B] bg-[#F28C6B]/14" : "border-[#B33717] bg-[#B33717]/10",
  };
}

/** Slide de apoio com as siglas usadas na apresentação. */
export function GlossarySlide({ isDark }: SupportSlideProps) {
  const c = palette(isDark);
  return (
    <div className="space-y-5">
      <h1 className={`text-3xl sm:text-4xl lg:text-[2.85rem] font-extrabold tracking-[-0.025em] leading-[1.08] ${c.title}`}>
        Glossário de siglas
      </h1>
      <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3.5">
        {GLOSSARY_ITEMS.map((item) => (
          <div key={item.term} className="grid grid-cols-[5.5rem_1fr] gap-3 items-baseline">
            <dt className={`font-mono font-extrabold text-lg lg:text-xl ${c.teal}`}>{item.term}</dt>
            <dd className={`text-base lg:text-[17px] leading-snug ${c.body}`}>
              <span className={`font-bold ${c.title}`}>{item.expansion}.</span> {item.meaning}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Slide de apoio com 10 perguntas equilibradas, uma por vez.
 * Ao escolher uma opção, a resposta é travada e a explicação aparece.
 * No modo de impressão, todas as 10 perguntas saem em 2 colunas com a resposta correta marcada.
 */
export function QuizSlide({ isDark, printMode = false }: SupportSlideProps) {
  const c = palette(isDark);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => QUIZ_QUESTIONS.map(() => null));

  const total = QUIZ_QUESTIONS.length;

  if (printMode) {
    return (
      <div className="space-y-4">
        <h1 className={`text-3xl font-extrabold tracking-[-0.025em] ${c.title}`}>
          Quiz: {total} perguntas sobre a Íris
        </h1>
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5 list-decimal pl-5">
          {QUIZ_QUESTIONS.map((q) => (
            <li key={q.id} className={`text-xs sm:text-sm leading-snug ${c.body}`}>
              <p className={`font-bold ${c.title}`}>{q.question}</p>
              <p>
                Resposta: <span className={`font-bold ${c.good}`}>{q.options[q.correctIndex]}</span>{" "}
                <span className={c.muted}>({q.slideRef})</span>
              </p>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  const finished = current >= total;
  const answeredCount = answers.filter((a) => a !== null).length;
  const correctCount = answers.filter((a, i) => a === QUIZ_QUESTIONS[i].correctIndex).length;

  if (finished) {
    const feedback =
      correctCount >= 9
        ? "Domínio excelente dos pilares técnicos e pedagógicos da Íris."
        : correctCount >= 7
          ? "Ótimo desempenho — a maior parte da arquitetura e das evidências ficou clara."
          : "Vale revisar os slides indicados abaixo para fixar os detalhes da plataforma.";

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className={`text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.025em] ${c.title}`}>
            Quiz: {total} perguntas sobre a Íris
          </h1>
          <button
            type="button"
            onClick={() => {
              setAnswers(QUIZ_QUESTIONS.map(() => null));
              setCurrent(0);
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C9411F] hover:bg-[#B03516] text-white text-base font-bold transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Recomeçar o quiz
          </button>
        </div>

        <div className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${c.surface}`} role="status">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className={`text-2xl sm:text-3xl font-extrabold ${c.title}`}>
              Você acertou {correctCount} de {total}.
            </p>
            <p className={`text-base sm:text-lg ${c.muted}`}>{feedback}</p>
          </div>

          <ol className={`grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5 text-sm sm:text-base list-decimal pl-5 ${c.body}`}>
            {QUIZ_QUESTIONS.map((q, i) => {
              const right = answers[i] === q.correctIndex;
              return (
                <li key={q.id} className="leading-snug">
                  <span className={`font-bold ${right ? c.good : c.warm}`}>
                    {right ? "Correta" : "Incorreta"}
                  </span>
                  {" · "}
                  <span className={`font-semibold ${c.title}`}>{q.topic}:</span>{" "}
                  {q.options[q.correctIndex]}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    );
  }

  const q = QUIZ_QUESTIONS[current];
  const chosen = answers[current];
  const answered = chosen !== null;
  const isRight = chosen === q.correctIndex;
  const questionId = `quiz-pergunta-${q.id}`;
  const quizProgressPct = ((current + 1) / total) * 100;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className={`text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-[-0.025em] ${c.title}`}>
          Quiz: {total} perguntas sobre a Íris
        </h1>
        <div className="flex items-center gap-3 font-mono text-sm sm:text-base font-bold">
          <span className={`px-3 py-1 rounded-md ${c.badge}`}>{q.topic}</span>
          <span className={c.muted}>
            Pergunta {current + 1} de {total}
          </span>
          {answeredCount > 0 && (
            <span className={c.good}>
              Acertos: {correctCount}/{answeredCount}
            </span>
          )}
        </div>
      </div>

      {/* Barra de progresso do quiz */}
      <div
        className={`w-full h-2 rounded-full overflow-hidden ${
          isDark ? "bg-white/12" : "bg-[#0D0221]/10"
        }`}
        aria-hidden="true"
      >
        <div
          className="h-full bg-[#C9411F] transition-all duration-300"
          style={{ width: `${quizProgressPct}%` }}
        />
      </div>

      <div className={`rounded-2xl border p-6 sm:p-7 space-y-5 ${c.surface}`}>
        <p id={questionId} className={`text-xl sm:text-2xl lg:text-[1.7rem] font-extrabold leading-snug ${c.title}`}>
          {q.question}
        </p>

        <div role="group" aria-labelledby={questionId} className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {q.options.map((option, idx) => {
            const isCorrectOption = idx === q.correctIndex;
            const isChosen = idx === chosen;
            const state = !answered
              ? c.option
              : isCorrectOption
                ? c.goodBox
                : isChosen
                  ? c.warmBox
                  : `${c.option} opacity-60`;
            return (
              <button
                key={option}
                type="button"
                disabled={answered}
                aria-pressed={isChosen}
                onClick={() =>
                  setAnswers((prev) => prev.map((a, i) => (i === current ? idx : a)))
                }
                className={`min-h-[56px] text-left rounded-xl border-2 px-4 py-3.5 text-base sm:text-lg lg:text-[1.2rem] leading-snug transition-colors disabled:cursor-default ${state}`}
              >
                <span className="inline-flex items-start gap-3">
                  <span
                    className={`mt-0.5 inline-flex items-center justify-center w-7 h-7 rounded-md font-mono text-sm font-extrabold flex-shrink-0 ${c.letter}`}
                    aria-hidden="true"
                  >
                    {OPTION_LETTERS[idx] ?? idx + 1}
                  </span>
                  <span className="flex-1">{option}</span>
                  {answered && isCorrectOption && (
                    <CheckCircle2 className={`w-6 h-6 mt-0.5 shrink-0 ${c.good}`} aria-hidden="true" />
                  )}
                  {answered && isChosen && !isCorrectOption && (
                    <XCircle className={`w-6 h-6 mt-0.5 shrink-0 ${c.warm}`} aria-hidden="true" />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div aria-live="polite" className="min-h-[3.5rem]">
          {answered && (
            <p className={`text-base sm:text-lg lg:text-xl leading-relaxed ${c.body}`}>
              <span className={`font-extrabold ${isRight ? c.good : c.warm}`}>
                {isRight ? "Correta." : "Incorreta."}
              </span>{" "}
              {q.explanation} <span className={c.muted}>({q.slideRef})</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setCurrent((prev) => Math.max(0, prev - 1))}
            disabled={current === 0}
            className={`min-h-[44px] px-5 py-2.5 rounded-xl border-2 text-base font-bold disabled:opacity-40 ${c.option}`}
          >
            Pergunta anterior
          </button>
          <button
            type="button"
            onClick={() => setCurrent((prev) => prev + 1)}
            disabled={!answered}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#C9411F] hover:bg-[#B03516] disabled:opacity-40 text-white text-base font-bold transition-colors"
          >
            {current === total - 1 ? "Ver resultado" : "Próxima pergunta"}
          </button>
        </div>

        {answeredCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setAnswers(QUIZ_QUESTIONS.map(() => null));
              setCurrent(0);
            }}
            className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm sm:text-base font-bold transition-colors ${c.muted} hover:underline`}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Reiniciar
          </button>
        )}
      </div>
    </div>
  );
}
