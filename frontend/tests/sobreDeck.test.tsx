// @vitest-environment jsdom
import React from "react";
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import axe from "axe-core";
import { IrisDeck } from "../src/components/sobre/IrisDeck";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

describe("Apresentação embutida /sobre (IrisDeck)", () => {
  it("renderiza a capa, navega pelos 10 slides via botões e teclado e abre o índice", () => {
    render(<IrisDeck />);

    expect(screen.getByRole("heading", { name: "Plataforma Íris" })).toBeTruthy();
    expect(screen.getByText("01 / 10")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
    expect(screen.getByText("02 / 10")).toBeTruthy();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("03 / 10")).toBeTruthy();

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByText("02 / 10")).toBeTruthy();

    // Abre índice com tecla G e pula para o slide 4 (demo interativa)
    fireEvent.keyDown(window, { key: "g" });
    const dialog = screen.getByRole("dialog", { name: /Índice de slides/i });
    expect(dialog).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Jornada docente e andaime em 3 níveis/i }));
    expect(screen.getByText("04 / 10")).toBeTruthy();
  });

  it("permite alternar os 3 níveis de andaime no Slide 4 e inspecionar agentes no Slide 6", () => {
    render(<IrisDeck />);

    // Vai para o Slide 4
    fireEvent.keyDown(window, { key: "g" });
    fireEvent.click(screen.getByRole("button", { name: /Jornada docente e andaime em 3 níveis/i }));

    const nivel3Tab = screen.getByRole("tab", { name: /Nível 3 — Intensivo/i });
    fireEvent.click(nivel3Tab);
    expect(nivel3Tab.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText(/Etapa A/i)).toBeTruthy();

    // Vai para o Slide 6 (Multiagentes)
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("06 / 10")).toBeTruthy();

    const estrategistaTab = screen.getByRole("tab", { name: /Agente Estrategista RAG/i });
    fireEvent.click(estrategistaTab);
    expect(estrategistaTab.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText(/strategist_agent\.py/i)).toBeTruthy();
  });

  it("permite escolher tema claro ou escuro de forma uniforme em todos os slides", () => {
    render(<IrisDeck />);

    const lightBtn = screen.getByRole("button", { name: /Ativar tema claro/i });
    const darkBtn = screen.getByRole("button", { name: /Ativar tema escuro/i });

    expect(darkBtn.getAttribute("aria-pressed")).toBe("true");
    expect(lightBtn.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(lightBtn);
    expect(lightBtn.getAttribute("aria-pressed")).toBe("true");
    expect(darkBtn.getAttribute("aria-pressed")).toBe("false");

    // Avança para o próximo slide e confirma que o tema escolhido permanece fixo
    fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
    expect(screen.getByText("02 / 10")).toBeTruthy();
    expect(lightBtn.getAttribute("aria-pressed")).toBe("true");
  });

  it("não apresenta violações de acessibilidade (axe-core) nos temas escuro e claro", async () => {
    const { container } = render(<IrisDeck />);
    const resultsCoverDark = await axe.run(container);
    expect(resultsCoverDark.violations).toHaveLength(0);

    // Alterna para tema claro e navega ao slide 8 (Validação RAG e Juízes)
    fireEvent.click(screen.getByRole("button", { name: /Ativar tema claro/i }));
    fireEvent.keyDown(window, { key: "g" });
    fireEvent.click(screen.getByRole("button", { name: /Validação: RAG, juízes de IA/i }));
    const resultsValidationLight = await axe.run(container);
    expect(resultsValidationLight.violations).toHaveLength(0);
  });
});
