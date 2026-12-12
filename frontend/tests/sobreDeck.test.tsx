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

describe("Apresentação embutida /sobre (IrisDeck — Critérios Finais RES IA ELD UNB)", () => {
  it("soma exatamente 15 minutos planejados nos 12 slides e navega via botões, teclado e índice", () => {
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
    const dialog = screen.getByRole("dialog", { name: /Índice de slides/i });
    expect(dialog).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Demonstração em produção: jornada de 5 etapas/i })
    );
    expect(screen.getByText("06 / 12")).toBeTruthy();
  });

  it("permite explorar Multiagentes/ADRs (Slide 5), Prints de Produção (Slide 6), Andaime (Slide 7) e Avaliação/Baselines (Slide 11)", () => {
    render(<IrisDeck />);
    const stage = screen.getByRole("main");

    // Vai para o Slide 5 (Multiagentes e Decisões)
    fireEvent.keyDown(window, { key: "g" });
    fireEvent.click(
      screen.getByRole("button", { name: /Multiagentes, decisões arquiteturais e alternativas/i })
    );
    expect(screen.getByText("05 / 12")).toBeTruthy();

    const estrategistaTab = within(stage).getByRole("tab", { name: /Agente Estrategista RAG/i });
    fireEvent.click(estrategistaTab);
    expect(estrategistaTab.getAttribute("aria-selected")).toBe("true");
    expect(within(stage).getByText(/strategist_agent\.py/i)).toBeTruthy();

    const adrsTab = within(stage).getByRole("tab", { name: /Decisões arquiteturais e alternativas/i });
    fireEvent.click(adrsTab);
    expect(adrsTab.getAttribute("aria-selected")).toBe("true");
    expect(within(stage).getByText(/LangGraph com checkpointer/i)).toBeTruthy();

    // Avança para Slide 6 (Galeria de prints reais)
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("06 / 12")).toBeTruthy();
    const etapa1Tab = within(stage).getByRole("tab", { name: /Etapa 1 · Material/i });
    fireEvent.click(etapa1Tab);
    expect(etapa1Tab.getAttribute("aria-selected")).toBe("true");
    expect(within(stage).getByText(/Zero-Retention/i)).toBeTruthy();

    // Avança para Slide 7 (Simulador de andaime em 3 níveis)
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText("07 / 12")).toBeTruthy();
    const nivel3Tab = within(stage).getByRole("tab", { name: /Nível 3 — Intensivo/i });
    fireEvent.click(nivel3Tab);
    expect(nivel3Tab.getAttribute("aria-selected")).toBe("true");
    expect(within(stage).getByText(/Etapa A/i)).toBeTruthy();

    // Vai para Slide 11 (Avaliação, Baselines, Erros e Limitações)
    fireEvent.keyDown(window, { key: "g" });
    fireEvent.click(
      screen.getByRole("button", {
        name: /Resultados, baselines, análise de erros e limitações/i,
      })
    );
    expect(screen.getByText("11 / 12")).toBeTruthy();
    expect(within(stage).getByText(/LLM Puro \(A\): 44%/i)).toBeTruthy();

    fireEvent.click(within(stage).getByRole("tab", { name: /Análise de Erros e Gargalos/i }));
    expect(within(stage).getByText(/55\/90 saídas do llama3\.1:8b/i)).toBeTruthy();

    fireEvent.click(within(stage).getByRole("tab", { name: /RAG, Juízes e Limitações/i }));
    expect(within(stage).getByText(/κ = −0,118 a 0,133/i)).toBeTruthy();
  });

  it("controla o cronômetro de 15 minutos e mantém o tema claro/escuro uniforme entre slides", () => {
    render(<IrisDeck />);

    const timerBtn = screen.getByRole("button", { name: /Iniciar cronômetro de 15 minutos/i });
    expect(timerBtn.textContent).toContain("15:00");
    expect(timerBtn.getAttribute("aria-pressed")).toBe("false");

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
    const darkBtn = screen.getByRole("button", { name: /Ativar tema escuro/i });

    expect(darkBtn.getAttribute("aria-pressed")).toBe("true");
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

    // Alterna para tema claro e testa Slide 9 (Custos / Build vs Buy), Slide 10 (Monitoramento / Drift) e Slide 12 (Encerramento)
    fireEvent.click(screen.getByRole("button", { name: /Ativar tema claro/i }));

    for (const slideName of [
      /Análise de custos e decisões construir vs\. comprar/i,
      /Observabilidade Zero-PII, drift e ciclo de atualização/i,
      /Limitações críticas, roadmap e divisão da equipe/i,
    ]) {
      fireEvent.keyDown(window, { key: "g" });
      fireEvent.click(screen.getByRole("button", { name: slideName }));
      const results = await axe.run(container);
      expect(results.violations).toHaveLength(0);
    }
  });
});
