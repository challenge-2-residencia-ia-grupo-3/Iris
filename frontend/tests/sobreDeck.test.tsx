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

describe("Apresentação visual embutida /sobre (IrisDeck — RES IA ELD UNB)", () => {
  it("soma exatamente 15 minutos nos 12 slides e navega via botões, teclado e índice", () => {
    expect(SLIDES_META).toHaveLength(12);
    expect(TOTAL_PRESENTATION_MINUTES).toBe(15);

    render(<IrisDeck />);

    expect(screen.getByRole("heading", { name: "Plataforma Íris" })).toBeTruthy();
    expect(screen.getByText("01 / 12")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
    expect(screen.getByText("02 / 12")).toBeTruthy();

    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("03 / 12")).toBeTruthy();

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByText("02 / 12")).toBeTruthy();

    // Abre índice com tecla G e pula para o slide 6 (demonstração em produção)
    fireEvent.keyDown(window, { key: "g" });
    expect(screen.getByRole("dialog", { name: /Índice de slides/i })).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Demonstração em produção \(5 etapas\)/i })
    );
    expect(screen.getByText("06 / 12")).toBeTruthy();
  });

  it("oferece interações visuais reais nos slides de Problema, Arquitetura, Multiagentes, Prints, Andaime, Custos, Drift e Baselines", () => {
    render(<IrisDeck />);
    const stage = screen.getByRole("main");

    // Slide 2: alterna Chat genérico vs. Plataforma Íris
    fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
    const genericoTab = within(stage).getByRole("tab", { name: /LLM genérico/i });
    fireEvent.click(genericoTab);
    expect(genericoTab.getAttribute("aria-selected")).toBe("true");
    expect(within(stage).getByText(/Pacote clínico/i)).toBeTruthy();

    // Slide 4: alterna Diagrama SVG End-to-End e ML × LLM
    fireEvent.keyDown(window, { key: "g" });
    fireEvent.click(
      screen.getByRole("button", { name: /Arquitetura end-to-end e fluxo de dados/i })
    );
    expect(screen.getByText("04 / 12")).toBeTruthy();
    expect(within(stage).getByAltText(/Diagrama vetorial da arquitetura/i)).toBeTruthy();
    fireEvent.click(within(stage).getByRole("tab", { name: /Papel de ML × LLM/i }));
    expect(within(stage).getByText(/Modelos de ML locais/i)).toBeTruthy();

    // Slide 5: Multiagentes + ADRs
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("05 / 12")).toBeTruthy();
    fireEvent.click(within(stage).getByRole("tab", { name: /Estrategista RAG/i }));
    expect(within(stage).getByText(/strategist_agent\.py/i)).toBeTruthy();
    fireEvent.click(within(stage).getByRole("tab", { name: /Decisões arquiteturais/i }));
    expect(within(stage).getByText(/LangGraph com checkpointer/i)).toBeTruthy();

    // Slide 6: Galeria de prints reais em produção
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("06 / 12")).toBeTruthy();
    fireEvent.click(within(stage).getByRole("tab", { name: /1\. Material \+ PII/i }));
    expect(within(stage).getByText(/Zero-Retention/i)).toBeTruthy();

    // Slide 7: Andaime em 3 níveis
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("07 / 12")).toBeTruthy();
    fireEvent.click(within(stage).getByRole("tab", { name: /Nível 3 — Intensivo/i }));
    expect(within(stage).getByText(/Etapa A/i)).toBeTruthy();

    // Slide 9: Custos e Build vs. Buy
    fireEvent.keyDown(window, { key: "g" });
    fireEvent.click(screen.getByRole("button", { name: /Custos e construir vs\. comprar/i }));
    expect(screen.getByText("09 / 12")).toBeTruthy();
    fireEvent.click(within(stage).getByRole("tab", { name: /On-Premise Escolar/i }));
    expect(within(stage).getByText(/US\$ 0 \/ prova/i)).toBeTruthy();

    // Slide 10: Observabilidade real + Drift + Atualização
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("10 / 12")).toBeTruthy();
    expect(within(stage).getByAltText(/Evidência real de produção/i)).toBeTruthy();
    fireEvent.click(within(stage).getByRole("tab", { name: /^Drift$/i }));
    expect(within(stage).getByText(/Detecção de drift/i)).toBeTruthy();

    // Slide 11: Gráfico de Baselines + Erros + Âncora Humana
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("11 / 12")).toBeTruthy();
    expect(within(stage).getByText(/Frases sustentadas pela base/i)).toBeTruthy();
    fireEvent.click(within(stage).getByRole("tab", { name: /Análise de Erros/i }));
    expect(within(stage).getByText(/55 \/ 90 retidas/i)).toBeTruthy();
    fireEvent.click(within(stage).getByRole("tab", { name: /Âncora Humana/i }));
    expect(within(stage).getByText(/κ = −0,118 a 0,133/i)).toBeTruthy();
  });

  it("controla o cronômetro de 15 minutos e mantém o tema claro/escuro uniforme", () => {
    render(<IrisDeck />);

    const timerBtn = screen.getByRole("button", { name: /Iniciar cronômetro de 15 minutos/i });
    expect(timerBtn.textContent).toContain("15:00");
    fireEvent.keyDown(window, { key: "c" });
    expect(
      screen
        .getByRole("button", { name: /Pausar cronômetro de 15 minutos/i })
        .getAttribute("aria-pressed")
    ).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: /Reiniciar cronômetro para 15 minutos/i }));
    expect(
      screen
        .getByRole("button", { name: /Iniciar cronômetro de 15 minutos/i })
        .getAttribute("aria-pressed")
    ).toBe("false");

    const lightBtn = screen.getByRole("button", { name: /Ativar tema claro/i });
    fireEvent.click(lightBtn);
    expect(lightBtn.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Próximo slide" }));
    expect(screen.getByText("02 / 12")).toBeTruthy();
    expect(lightBtn.getAttribute("aria-pressed")).toBe("true");
  });

  it("não apresenta violações de acessibilidade (axe-core) nos temas escuro e claro", async () => {
    const { container } = render(<IrisDeck />);
    const resultsCoverDark = await axe.run(container);
    expect(resultsCoverDark.violations).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: /Ativar tema claro/i }));

    for (const slideName of [
      /Arquitetura end-to-end e fluxo de dados/i,
      /Logs Zero-PII, drift e atualização/i,
      /Baselines, resultados e análise de erros/i,
      /Limitações, roadmap e divisão/i,
    ]) {
      fireEvent.keyDown(window, { key: "g" });
      fireEvent.click(screen.getByRole("button", { name: slideName }));
      const results = await axe.run(container);
      expect(results.violations).toHaveLength(0);
    }
  });
});
