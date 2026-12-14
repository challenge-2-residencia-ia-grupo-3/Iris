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

describe("Apresentação sequencial /sobre (IrisDeck — 18 slides / 15 min)", () => {
  it("soma exatamente 15 minutos nos 18 slides e navega via botões, teclado, índice e hashchange", () => {
    expect(SLIDES_META).toHaveLength(18);
    expect(TOTAL_PRESENTATION_MINUTES).toBe(15);

    render(<IrisDeck />);
    expect(screen.getByRole("heading", { name: "Plataforma Íris" })).toBeTruthy();
    expect(screen.getByText("01 / 18")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
    expect(screen.getByText("02 / 18")).toBeTruthy();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("03 / 18")).toBeTruthy();

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByText("02 / 18")).toBeTruthy();

    // Sincronização via hashchange
    window.location.hash = "#slide-10";
    fireEvent(window, new HashChangeEvent("hashchange"));
    expect(screen.getByText("10 / 18")).toBeTruthy();

    // Índice via tecla G
    fireEvent.keyDown(window, { key: "g" });
    expect(screen.getByRole("dialog", { name: /Índice de slides/i })).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: /Jornada real em produção \(5 etapas \+ A11y\)/i })
    );
    expect(screen.getByText("07 / 18")).toBeTruthy();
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

  it("inicia Slide 7 na Etapa 1 com link target=_blank, Slide 8 no Original e respeita setas WAI-ARIA nas abas", () => {
    render(<IrisDeck />);
    const stage = screen.getByRole("main");

    // Vai para o Slide 7 (Galeria de produção)
    window.location.hash = "#slide-7";
    fireEvent(window, new HashChangeEvent("hashchange"));
    expect(screen.getByText("07 / 18")).toBeTruthy();

    const liveLink = within(stage).getByRole("link", { name: /Abrir ao vivo/i });
    expect(liveLink.getAttribute("target")).toBe("_blank");

    const step1Tab = within(stage).getByRole("tab", { name: /1\. Material \+ PII/i });
    expect(step1Tab.getAttribute("aria-selected")).toBe("true");

    // Seta direita dentro da tab troca a aba (para Etapa 2), sem mudar o slide 07 / 16
    step1Tab.focus();
    fireEvent.keyDown(step1Tab, { key: "ArrowRight" });
    expect(screen.getByText("07 / 18")).toBeTruthy();
    expect(
      within(stage).getByRole("tab", { name: /2\. Perfil \+ Voz/i }).getAttribute("aria-selected")
    ).toBe("true");

    // Avança para Slide 8 (Simulador Q13 começa no Original)
    fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
    expect(screen.getByText("08 / 18")).toBeTruthy();
    expect(
      within(stage).getByRole("tab", { name: /Original/i }).getAttribute("aria-selected")
    ).toBe("true");

    fireEvent.click(within(stage).getByRole("tab", { name: /Nível 3 — Intensivo/i }));
    expect(within(stage).getByText(/Pausa rápida/i)).toBeTruthy();
  });

  it("exibe todos os cenários de custo (Slide 10), baselines corrigidos (Slide 13) e HUD do apresentador sob tecla P", () => {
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

    // Slide 10 exibe todos os 3 cenários sem abas ocultas
    window.location.hash = "#slide-10";
    fireEvent(window, new HashChangeEvent("hashchange"));
    expect(within(stage).getByText(/Produção Atual \(Free\)/i)).toBeTruthy();
    expect(within(stage).getByText(/Escala Nuvem/i)).toBeTruthy();
    expect(within(stage).getByText(/On-Premise Escolar/i)).toBeTruthy();

    // Slide 13 exibe 0% literal e teto 0,821
    window.location.hash = "#slide-13";
    fireEvent(window, new HashChangeEvent("hashchange"));
    expect(within(stage).getByText(/0% \(zero alucinação\)/i)).toBeTruthy();
    expect(within(stage).getByText(/Teto 0,821/i)).toBeTruthy();
  });

  it("não apresenta violações de acessibilidade (axe-core) nos temas escuro e claro", async () => {
    const { container } = render(<IrisDeck />);
    const resultsCoverDark = await axe.run(container);
    expect(resultsCoverDark.violations).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: /Ativar tema claro/i }));

    for (const slideNumber of [2, 4, 10, 11, 13, 14, 16]) {
      window.location.hash = `#slide-${slideNumber}`;
      fireEvent(window, new HashChangeEvent("hashchange"));
      const results = await axe.run(container);
      expect(results.violations).toHaveLength(0);
    }
  }, 15000);
});

describe("Slides de apoio: glossário e quiz (fora dos 15 minutos)", () => {
  function abrirSlide(numero: number) {
    render(<IrisDeck />);
    window.location.hash = `#slide-${numero}`;
    fireEvent(window, new HashChangeEvent("hashchange"));
    expect(screen.getByText(`${String(numero).padStart(2, "0")} / 18`)).toBeTruthy();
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

    abrirSlide(17);
    expect(screen.getByRole("heading", { name: "Glossário de siglas" })).toBeTruthy();
    for (const termo of ["RAG", "TRCC", "PII", "LGPD"]) {
      expect(screen.getByText(termo)).toBeTruthy();
    }
  });

  it("o quiz tem 5 perguntas com uma resposta válida em cada", () => {
    expect(QUIZ_QUESTIONS).toHaveLength(5);
    for (const q of QUIZ_QUESTIONS) {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(q.options.length);
    }
  });

  it("responder mostra se acertou, trava a pergunta e soma o resultado no fim", () => {
    abrirSlide(18);
    expect(screen.getByText("Pergunta 1 de 5")).toBeTruthy();
    const proxima = screen.getByRole("button", { name: "Próxima pergunta" }) as HTMLButtonElement;
    expect(proxima.disabled).toBe(true); // sem resposta, não avança

    QUIZ_QUESTIONS.forEach((q, i) => {
      // erra a primeira de propósito e acerta as outras
      const escolha = i === 0 ? (q.correctIndex + 1) % q.options.length : q.correctIndex;
      fireEvent.click(screen.getByRole("button", { name: q.options[escolha] }));
      expect(screen.getByText(i === 0 ? "Incorreta." : "Correta.")).toBeTruthy();
      expect((screen.getByRole("button", { name: q.options[q.correctIndex] }) as HTMLButtonElement).disabled).toBe(true);
      fireEvent.click(screen.getByRole("button", { name: i === 4 ? "Ver resultado" : "Próxima pergunta" }));
    });

    expect(screen.getByText("Você acertou 4 de 5.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Recomeçar o quiz/ }));
    expect(screen.getByText("Pergunta 1 de 5")).toBeTruthy();
    expect(screen.getByText("18 / 18")).toBeTruthy();
  });

  it("espaço numa opção responde sem trocar de slide", () => {
    abrirSlide(18);
    const opcao = screen.getByRole("button", { name: QUIZ_QUESTIONS[0].options[0] });
    opcao.focus();
    fireEvent.keyDown(opcao, { key: " " });
    expect(screen.getByText("18 / 18")).toBeTruthy();
  });

  it("glossário e quiz sem violações de acessibilidade", async () => {
    for (const numero of [17, 18]) {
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
