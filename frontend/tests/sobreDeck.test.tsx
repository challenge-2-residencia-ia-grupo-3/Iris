// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import axe from "axe-core";
import { IrisDeck } from "../src/components/sobre/IrisDeck";
import { SLIDES_META, TOTAL_PRESENTATION_MINUTES } from "../src/components/sobre/slidesData";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

describe("Apresentação sequencial /sobre (IrisDeck — 16 slides / 15 min)", () => {
  it("soma exatamente 15 minutos nos 16 slides e navega via botões, teclado, índice e hashchange", () => {
    expect(SLIDES_META).toHaveLength(16);
    expect(TOTAL_PRESENTATION_MINUTES).toBe(15);

    render(<IrisDeck />);
    expect(screen.getByRole("heading", { name: "Plataforma Íris" })).toBeTruthy();
    expect(screen.getByText("01 / 16")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
    expect(screen.getByText("02 / 16")).toBeTruthy();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("03 / 16")).toBeTruthy();

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByText("02 / 16")).toBeTruthy();

    // Sincronização via hashchange
    window.location.hash = "#slide-10";
    fireEvent(window, new HashChangeEvent("hashchange"));
    expect(screen.getByText("10 / 16")).toBeTruthy();

    // Índice via tecla G
    fireEvent.keyDown(window, { key: "g" });
    expect(screen.getByRole("dialog", { name: /Índice de slides/i })).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: /Jornada real em produção \(5 etapas \+ A11y\)/i })
    );
    expect(screen.getByText("07 / 16")).toBeTruthy();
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
    expect(screen.getByText("07 / 16")).toBeTruthy();

    const liveLink = within(stage).getByRole("link", { name: /Abrir ao vivo/i });
    expect(liveLink.getAttribute("target")).toBe("_blank");

    const step1Tab = within(stage).getByRole("tab", { name: /1\. Material \+ PII/i });
    expect(step1Tab.getAttribute("aria-selected")).toBe("true");

    // Seta direita dentro da tab troca a aba (para Etapa 2), sem mudar o slide 07 / 16
    step1Tab.focus();
    fireEvent.keyDown(step1Tab, { key: "ArrowRight" });
    expect(screen.getByText("07 / 16")).toBeTruthy();
    expect(
      within(stage).getByRole("tab", { name: /2\. Perfil \+ Voz/i }).getAttribute("aria-selected")
    ).toBe("true");

    // Avança para Slide 8 (Simulador Q13 começa no Original)
    fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
    expect(screen.getByText("08 / 16")).toBeTruthy();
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
