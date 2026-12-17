// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import axe from "axe-core";
import { IrisDeck } from "../src/components/sobre/IrisDeck";
import {
  GLOSSARY_ITEMS,
  QUIZ_QUESTIONS,
  SLIDES_META,
  TOTAL_PRESENTATION_MINUTES,
} from "../src/components/sobre/slidesData";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

describe("Apresentação sequencial /sobre (IrisDeck — 17 slides / 15 min)", () => {
  it("soma exatamente 15 minutos nos 17 slides e navega via botões, teclado, índice e hashchange", () => {
    expect(SLIDES_META).toHaveLength(17);
    expect(TOTAL_PRESENTATION_MINUTES).toBe(15);

    render(<IrisDeck />);
    expect(screen.getByRole("heading", { name: "Plataforma Íris" })).toBeTruthy();
    expect(screen.getByText("01 / 17")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
    expect(screen.getByText("02 / 17")).toBeTruthy();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("03 / 17")).toBeTruthy();

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByText("02 / 17")).toBeTruthy();

    // Sincronização via hashchange
    window.location.hash = "#slide-9";
    fireEvent(window, new HashChangeEvent("hashchange"));
    expect(screen.getByText("09 / 17")).toBeTruthy();

    // Índice via tecla G
    fireEvent.keyDown(window, { key: "g" });
    expect(screen.getByRole("dialog", { name: /Índice de slides/i })).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: /Jornada docente em produção \(5 etapas \+ A11y\)/i })
    );
    expect(screen.getByText("04 / 17")).toBeTruthy();
  });

  it("não sequestra atalhos do navegador (Ctrl+C, Ctrl+F, Ctrl+T, Ctrl+G)", () => {
    render(<IrisDeck />);

    fireEvent.keyDown(window, { key: "c", ctrlKey: true });
    expect(screen.queryByLabelText(/Painel do apresentador/i)).toBeNull();

    fireEvent.keyDown(window, { key: "g", ctrlKey: true });
    expect(screen.queryByRole("dialog", { name: /Índice de slides/i })).toBeNull();

    fireEvent.keyDown(window, { key: "t", ctrlKey: true });
    expect(screen.getByRole("button", { name: /Ativar tema claro/i })).toBeTruthy();
  });

  it("apresenta o simulador Q13 no Slide 3 (no Original) e a Galeria em produção no Slide 4 com WAI-ARIA", () => {
    render(<IrisDeck />);
    const stage = screen.getByRole("main");

    // Slide 3: Simulador Q13 começa no Original logo após o problema
    window.location.hash = "#slide-3";
    fireEvent(window, new HashChangeEvent("hashchange"));
    expect(screen.getByText("03 / 17")).toBeTruthy();
    expect(
      within(stage).getByRole("tab", { name: /Original/i }).getAttribute("aria-selected")
    ).toBe("true");

    fireEvent.click(within(stage).getByRole("tab", { name: /Nível 3 — Intensivo/i }));
    expect(within(stage).getByText(/Pausa rápida/i)).toBeTruthy();

    // Avança para Slide 4 (Galeria de produção começa na Etapa 1)
    fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
    expect(screen.getByText("04 / 17")).toBeTruthy();

    const liveLink = within(stage).getByRole("link", { name: /Abrir ao vivo/i });
    expect(liveLink.getAttribute("target")).toBe("_blank");

    const step1Tab = within(stage).getByRole("tab", { name: /1\. Material \+ PII/i });
    expect(step1Tab.getAttribute("aria-selected")).toBe("true");

    // Seta direita dentro da tab troca a aba (para Etapa 2), sem mudar o slide 04 / 17
    step1Tab.focus();
    fireEvent.keyDown(step1Tab, { key: "ArrowRight" });
    expect(screen.getByText("04 / 17")).toBeTruthy();
    expect(
      within(stage).getByRole("tab", { name: /2\. Perfil \+ Voz/i }).getAttribute("aria-selected")
    ).toBe("true");
  });

  it("exibe todos os cenários de custo (Slide 9), baselines corrigidos (Slide 12) e HUD do apresentador sob tecla P", () => {
    render(<IrisDeck />);
    const stage = screen.getByRole("main");

    // HUD do apresentador começa oculto; tecla P ativa e tecla C inicia o cronômetro
    expect(screen.queryByLabelText(/Painel do apresentador/i)).toBeNull();
    fireEvent.keyDown(window, { key: "p" });
    expect(screen.getByLabelText(/Painel do apresentador/i)).toBeTruthy();
    fireEvent.keyDown(window, { key: "c" });
    expect(
      screen.getByRole("button", { name: /Pausar cronômetro de 15 minutos/i })
    ).toBeTruthy();

    // Slide 9 exibe todos os 3 cenários sem abas ocultas
    window.location.hash = "#slide-9";
    fireEvent(window, new HashChangeEvent("hashchange"));
    expect(within(stage).getByText(/Produção Atual \(Free\)/i)).toBeTruthy();
    expect(within(stage).getByText(/Escala Nuvem/i)).toBeTruthy();
    expect(within(stage).getByText(/On-Premise Escolar/i)).toBeTruthy();

    // Slide 12 exibe 0% literal e teto 0,821
    window.location.hash = "#slide-12";
    fireEvent(window, new HashChangeEvent("hashchange"));
    expect(within(stage).getByText(/0% \(zero alucinação\)/i)).toBeTruthy();
    expect(within(stage).getByText(/Teto 0,821/i)).toBeTruthy();
  });

  it("não apresenta violações de acessibilidade (axe-core) nos temas escuro e claro", async () => {
    const { container } = render(<IrisDeck />);
    const resultsCoverDark = await axe.run(container);
    expect(resultsCoverDark.violations).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: /Ativar tema claro/i }));

    for (const slideNumber of [2, 5, 9, 10, 12, 13, 15]) {
      window.location.hash = `#slide-${slideNumber}`;
      fireEvent(window, new HashChangeEvent("hashchange"));
      const results = await axe.run(container);
      expect(results.violations).toHaveLength(0);
    }
  }, 15000);
});

describe("Slides de apoio: glossário e quiz de 10 perguntas (fora dos 15 minutos)", () => {
  function abrirSlide(numero: number) {
    render(<IrisDeck />);
    window.location.hash = `#slide-${numero}`;
    fireEvent(window, new HashChangeEvent("hashchange"));
    expect(screen.getByText(`${String(numero).padStart(2, "0")} / 17`)).toBeTruthy();
  }

  it("os dois slides de apoio ficam no fim e não entram no tempo da fala", () => {
    const apoio = SLIDES_META.slice(-2);
    expect(apoio.map((s) => s.id)).toEqual(["glossario", "quiz"]);
    expect(apoio.every((s) => s.durationMin === 0)).toBe(true);
    expect(SLIDES_META.map((s) => s.number)).toEqual(SLIDES_META.map((_, i) => i + 1));
  });

  it("o glossário lista as siglas em ordem alfabética, sem repetição", () => {
    const termos = GLOSSARY_ITEMS.map((g) => g.term);
    expect(termos).toEqual([...termos].sort((a, b) => a.localeCompare(b, "pt-BR")));
    expect(new Set(termos).size).toBe(termos.length);

    abrirSlide(16);
    expect(screen.getByRole("heading", { name: "Glossário de siglas" })).toBeTruthy();
    for (const termo of ["RAG", "TRCC", "PII", "LGPD"]) {
      expect(screen.getByText(termo)).toBeTruthy();
    }
  });

  it("o quiz tem 10 perguntas válidas com posições distribuídas e sem viés da alternativa mais longa", () => {
    expect(QUIZ_QUESTIONS).toHaveLength(10);

    const usedPositions = new Set<number>();
    let strictlyLongestCorrect = 0;

    for (const q of QUIZ_QUESTIONS) {
      expect(q.options).toHaveLength(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
      usedPositions.add(q.correctIndex);

      const correctLen = q.options[q.correctIndex].length;
      const otherLens = q.options.filter((_, idx) => idx !== q.correctIndex).map((opt) => opt.length);
      if (otherLens.every((len) => correctLen > len)) {
        strictlyLongestCorrect += 1;
      }
    }

    // Todas as 4 posições (A, B, C, D) são usadas como gabarito
    expect(usedPositions.size).toBe(4);
    // Evita o padrão em que a alternativa mais longa denuncia a resposta correta
    expect(strictlyLongestCorrect).toBeLessThanOrEqual(3);
  });

  it("responder mostra se acertou, trava a pergunta e soma o resultado das 10 questões no fim", () => {
    abrirSlide(17);
    expect(screen.getByText("Pergunta 1 de 10")).toBeTruthy();
    const proxima = screen.getByRole("button", { name: "Próxima pergunta" }) as HTMLButtonElement;
    expect(proxima.disabled).toBe(true); // sem resposta, não avança

    QUIZ_QUESTIONS.forEach((q, i) => {
      // erra a primeira de propósito e acerta as outras 9
      const escolha = i === 0 ? (q.correctIndex + 1) % q.options.length : q.correctIndex;
      fireEvent.click(screen.getByRole("button", { name: q.options[escolha] }));
      expect(screen.getByText(i === 0 ? "Incorreta." : "Correta.")).toBeTruthy();
      expect(
        (screen.getByRole("button", { name: q.options[q.correctIndex] }) as HTMLButtonElement).disabled
      ).toBe(true);
      fireEvent.click(
        screen.getByRole("button", {
          name: i === QUIZ_QUESTIONS.length - 1 ? "Ver resultado" : "Próxima pergunta",
        })
      );
    });

    expect(screen.getByText("Você acertou 9 de 10.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Recomeçar o quiz/ }));
    expect(screen.getByText("Pergunta 1 de 10")).toBeTruthy();
    expect(screen.getByText("17 / 17")).toBeTruthy();
  });

  it("espaço numa opção responde sem trocar de slide", () => {
    abrirSlide(17);
    const opcao = screen.getByRole("button", { name: QUIZ_QUESTIONS[0].options[0] });
    opcao.focus();
    fireEvent.keyDown(opcao, { key: " " });
    expect(screen.getByText("17 / 17")).toBeTruthy();
  });

  it("glossário e quiz sem violações de acessibilidade", async () => {
    for (const numero of [16, 17]) {
      const { container, unmount } = render(<IrisDeck />);
      window.location.hash = `#slide-${numero}`;
      fireEvent(window, new HashChangeEvent("hashchange"));
      const results = await axe.run(container, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
      });
      expect(results.violations.map((v) => v.id)).toEqual([]);
      unmount();
    }
  });
});
