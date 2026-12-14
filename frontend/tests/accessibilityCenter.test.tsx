// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import React, { StrictMode } from "react";
import axe from "axe-core";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "../src/app/page";
import HistoricoPage from "../src/app/historico/page";
import { AuthProvider } from "../src/contexts/AuthContext";
import { ThemeProvider } from "../src/contexts/ThemeContext";
import {
  ACCESSIBILITY_STORAGE_KEY,
  DEFAULT_ACCESSIBILITY_PREFS,
} from "../src/contexts/AccessibilityContext";
import { Step1MaterialIntake } from "../src/components/Step1MaterialIntake";
import { Step5Review } from "../src/components/Step5Review";
import { IrisIntroOverlay } from "../src/components/iris-intro/IrisIntroOverlay";
import { ETAPA5_DEMO } from "../src/services/etapa5Demo";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: pushMock }),
  usePathname: () => "/etapa-1",
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/iris-intro/IrisIntro", () => ({
  IrisIntro: ({
    reducedMotion,
    onComplete,
  }: {
    reducedMotion?: boolean;
    onComplete?: () => void;
  }) => (
    <div
      data-testid="mock-iris-intro"
      data-reduced-motion={reducedMotion === undefined ? "undefined" : String(reducedMotion)}
    >
      <button type="button" onClick={onComplete}>
        Concluir abertura
      </button>
    </div>
  ),
}));

async function runAxe(container: HTMLElement) {
  const result = await axe.run(container, {
    runOnly: {
      type: "tag",
      values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
    },
    rules: {
      // jsdom não calcula cores reais nem layout geométrico; contraste e targets reais ficam no E2E Chromium
      "color-contrast": { enabled: false },
    },
  });
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(" | ")}`);
}

function clearA11yDom() {
  document.documentElement.classList.remove(
    "dark",
    "high-contrast",
    "a11y-dyslexia",
    "a11y-enhanced-cues",
    "a11y-reduce-motion"
  );
  delete document.documentElement.dataset.colorVision;
  delete document.documentElement.dataset.readingWidth;
  document.documentElement.removeAttribute("style");
}

function mockMatchMedia(options: { dark?: boolean; reducedMotion?: boolean } = {}) {
  const listeners = new Map<string, Set<(e: MediaQueryListEvent) => void>>();
  window.matchMedia = vi.fn().mockImplementation((query: string) => {
    const isDarkQuery = query === "(prefers-color-scheme: dark)";
    const isMotionQuery = query === "(prefers-reduced-motion: reduce)";
    const matches = isDarkQuery ? Boolean(options.dark) : isMotionQuery ? Boolean(options.reducedMotion) : false;

    return {
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => {
        if (!listeners.has(query)) listeners.set(query, new Set());
        listeners.get(query)!.add(cb);
      },
      removeEventListener: (_: string, cb: (e: MediaQueryListEvent) => void) => {
        listeners.get(query)?.delete(cb);
      },
      dispatchEvent: vi.fn(),
    };
  });
}

describe("Central de Acessibilidade da Íris (AURA Inclusive / WCAG 2.1 -> 2.2 AA)", () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    clearA11yDom();
    mockMatchMedia();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.sessionStorage.clear();
    clearA11yDom();
    window.matchMedia = originalMatchMedia;
    vi.unstubAllGlobals();
    pushMock.mockReset();
    vi.useRealTimers();
  });

  it("abre a Central via navegação na Etapa 1, navega por todas as abas e passa no axe-core sem violações", async () => {
    const { container } = render(
      <ThemeProvider>
        <AuthProvider>
          <Step1MaterialIntake />
        </AuthProvider>
      </ThemeProvider>
    );

    const triggerButtons = screen.getAllByRole("button", { name: /Abrir Central de Acessibilidade/i });
    expect(triggerButtons.length).toBeGreaterThanOrEqual(2); // cabeçalho + sidebar
    for (const btn of triggerButtons) {
      expect(btn.className).toContain("min-h-[44px]");
    }

    fireEvent.click(triggerButtons[0]);

    const dialog = await screen.findByRole("dialog", { name: /Central de Acessibilidade da Íris/i });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(await runAxe(container)).toEqual([]);

    const tabNames = [
      /Daltonismo/i,
      /Leitura e Dislexia/i,
      /Baixa Visão/i,
      /Movimento e Teclado/i,
      /Temas e Contraste/i,
    ];

    for (const name of tabNames) {
      const tab = within(dialog).getByRole("tab", { name });
      fireEvent.click(tab);
      expect(tab.getAttribute("aria-selected")).toBe("true");
      expect(await runAxe(container)).toEqual([]);
    }
  }, 15_000);

  it("permite fechar com Escape, mantém focus trap e restaura o foco para o botão que abriu", async () => {
    render(
      <ThemeProvider>
        <AuthProvider>
          <Step1MaterialIntake />
        </AuthProvider>
      </ThemeProvider>
    );

    const trigger = screen.getAllByRole("button", { name: /Abrir Central de Acessibilidade/i })[0];
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = await screen.findByRole("dialog", { name: /Central de Acessibilidade da Íris/i });
    const closeBtn = within(dialog).getByRole("button", { name: /Fechar Central de Acessibilidade/i });
    await waitFor(() => {
      expect(document.activeElement).toBe(closeBtn);
    });

    // Shift+Tab no primeiro elemento focável do diálogo deve circular para o último elemento dentro do diálogo
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(dialog.contains(document.activeElement)).toBe(true);

    // Tab no último elemento focável deve voltar ao primeiro dentro do diálogo
    const concludeBtn = within(dialog).getByRole("button", { name: /Concluir/i });
    concludeBtn.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: false });
    expect(dialog.contains(document.activeElement)).toBe(true);

    // Escape fecha o modal e retorna foco para o gatilho
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: /Central de Acessibilidade da Íris/i })).toBeNull();
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(trigger);
    });
  });

  it("aplica alto contraste independente dos modos claro e escuro e combina com daltonismo, dislexia, baixa visão e movimento reduzido", async () => {
    render(
      <ThemeProvider>
        <AuthProvider>
          <Step1MaterialIntake />
        </AuthProvider>
      </ThemeProvider>
    );

    fireEvent.click(screen.getAllByRole("button", { name: /Abrir Central de Acessibilidade/i })[0]);
    const dialog = await screen.findByRole("dialog");

    // 1. Tema claro + Alto Contraste independente
    fireEvent.click(within(dialog).getByRole("button", { name: /Tema claro/i }));
    fireEvent.click(within(dialog).getByRole("switch", { name: /Ativar modo de alto contraste/i }));
    expect(document.documentElement.classList.contains("high-contrast")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    // Alterna para Tema escuro mantendo Alto Contraste
    fireEvent.click(within(dialog).getByRole("button", { name: /Tema escuro/i }));
    expect(document.documentElement.classList.contains("high-contrast")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    // 2. Daltonismo (Protanopia / Deuteranopia / Tritanopia)
    fireEvent.click(within(dialog).getByRole("tab", { name: /Daltonismo/i }));
    fireEvent.click(within(dialog).getByRole("button", { name: /Protanopia/i }));
    expect(document.documentElement.dataset.colorVision).toBe("protanopia");
    fireEvent.click(within(dialog).getByRole("button", { name: /Deuteranopia/i }));
    expect(document.documentElement.dataset.colorVision).toBe("deuteranopia");
    fireEvent.click(within(dialog).getByRole("button", { name: /Tritanopia/i }));
    expect(document.documentElement.dataset.colorVision).toBe("tritanopia");

    // 3. Dislexia e leitura
    fireEvent.click(within(dialog).getByRole("tab", { name: /Leitura e Dislexia/i }));
    fireEvent.click(within(dialog).getByRole("switch", { name: /Ativar fonte amigável à dislexia/i }));
    fireEvent.click(within(dialog).getByRole("button", { name: "125%" }));
    const letterGroup = within(dialog).getByRole("group", { name: /Espaçamento entre letras/i });
    fireEvent.click(within(letterGroup).getByRole("button", { name: /Amplo/i }));
    fireEvent.click(within(dialog).getByRole("button", { name: /Confortável/i }));

    expect(document.documentElement.classList.contains("a11y-dyslexia")).toBe(true);
    expect(document.documentElement.style.getPropertyValue("--a11y-root-font-size")).toBe("125%");
    expect(document.documentElement.style.getPropertyValue("--a11y-letter-spacing")).toBe("0.06em");
    expect(document.documentElement.style.getPropertyValue("--a11y-reading-max-width")).toBe("68ch");
    expect(document.documentElement.dataset.readingWidth).toBe("comfortable");

    // 4. Baixa Visão (escala + reforço visual)
    fireEvent.click(within(dialog).getByRole("tab", { name: /Baixa Visão/i }));
    fireEvent.click(within(dialog).getByRole("button", { name: "110%" }));
    fireEvent.click(within(dialog).getByRole("switch", { name: /Ativar reforço visual de bordas e links/i }));
    expect(document.documentElement.classList.contains("a11y-enhanced-cues")).toBe(true);
    expect(document.documentElement.style.getPropertyValue("--a11y-root-font-size")).toBe("138%");

    // 5. Movimento reduzido manual
    fireEvent.click(within(dialog).getByRole("tab", { name: /Movimento e Teclado/i }));
    fireEvent.click(within(dialog).getByRole("button", { name: /Reduzir movimento/i }));
    expect(document.documentElement.classList.contains("a11y-reduce-motion")).toBe(true);

    // Anúncio em região aria-live
    expect(within(dialog).getByRole("status").textContent).toMatch(/movimento/i);

    // Persistência em localStorage apenas com preferências (sem conteúdo pedagógico ou dados de alunos)
    const saved = JSON.parse(window.localStorage.getItem(ACCESSIBILITY_STORAGE_KEY) || "{}");
    expect(saved).toMatchObject({
      theme: "dark",
      highContrast: true,
      colorVision: "tritanopia",
      dyslexiaFriendly: true,
      fontSize: 125,
      uiScale: 110,
      enhancedCues: true,
      reducedMotion: "reduce",
    });

    // Restaurar padrões limpa todos os ajustes
    fireEvent.click(within(dialog).getByRole("button", { name: /Restaurar padrões/i }));
    expect(document.documentElement.classList.contains("high-contrast")).toBe(false);
    expect(document.documentElement.classList.contains("a11y-dyslexia")).toBe(false);
    expect(document.documentElement.classList.contains("a11y-enhanced-cues")).toBe(false);
    expect(document.documentElement.dataset.colorVision).toBeUndefined();
    expect(JSON.parse(window.localStorage.getItem(ACCESSIBILITY_STORAGE_KEY) || "{}")).toEqual(
      DEFAULT_ACCESSIBILITY_PREFS
    );
  });

  it("persiste preferências entre sessões/remontagens e aplica preferências do sistema operacional sem sobrescrever escolhas manuais", async () => {
    mockMatchMedia({ dark: true, reducedMotion: true });

    const { unmount } = render(
      <ThemeProvider>
        <AuthProvider>
          <Step1MaterialIntake />
        </AuthProvider>
      </ThemeProvider>
    );

    // No modo padrão ("system"), acompanha dark e reduced-motion do sistema operacional
    await waitFor(() => {
      expect(document.documentElement.classList.contains("dark")).toBe(true);
      expect(document.documentElement.classList.contains("a11y-reduce-motion")).toBe(true);
    });

    // Usuário escolhe manualmente tema claro + deuteranopia
    fireEvent.click(screen.getAllByRole("button", { name: /Abrir Central de Acessibilidade/i })[0]);
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Tema claro/i }));
    fireEvent.click(within(dialog).getByRole("tab", { name: /Daltonismo/i }));
    fireEvent.click(within(dialog).getByRole("button", { name: /Deuteranopia/i }));

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.dataset.colorVision).toBe("deuteranopia");

    unmount();
    clearA11yDom();

    // Remonta em outra tela (Histórico): escolha manual não deve ser sobrescrita pelo SO
    render(
      <ThemeProvider>
        <AuthProvider>
          <HistoricoPage />
        </AuthProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(document.documentElement.classList.contains("dark")).toBe(false);
      expect(document.documentElement.dataset.colorVision).toBe("deuteranopia");
    });
  });

  it("aplica leitura acessível na Etapa 5 preservando integralmente o texto original e adaptado do material", async () => {
    window.localStorage.setItem(
      ACCESSIBILITY_STORAGE_KEY,
      JSON.stringify({
        ...DEFAULT_ACCESSIBILITY_PREFS,
        dyslexiaFriendly: true,
        colorVision: "protanopia",
        highContrast: true,
        fontSize: 125,
        readingWidth: "comfortable",
      })
    );

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          id: "sess-a11y-1",
          titulo: ETAPA5_DEMO.titulo,
          revisao: 0,
          homologada: false,
          pode_exportar: false,
          pode_homologar: false,
          versao_final: "",
          questoes: ETAPA5_DEMO.questoes.map((q) => ({
            id: q.id,
            original: q.original,
            adaptado: q.adaptado,
            aprovada: false,
            editada: false,
          })),
        }),
      })
    );

    const { container } = render(
      <ThemeProvider>
        <AuthProvider>
          <Step5Review entrada={ETAPA5_DEMO} demo />
        </AuthProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getAllByRole("textbox").length).toBe(ETAPA5_DEMO.questoes.length);
    });

    // Verifica classes e superfícies de leitura na camada de apresentação
    expect(document.documentElement.classList.contains("a11y-dyslexia")).toBe(true);
    expect(document.documentElement.dataset.colorVision).toBe("protanopia");
    expect(container.querySelectorAll(".iris-reading-surface").length).toBeGreaterThanOrEqual(
      ETAPA5_DEMO.questoes.length * 2
    );

    // Conteúdo original e adaptado preservado exatamente igual ao de entrada
    const textboxes = screen.getAllByRole("textbox") as HTMLTextAreaElement[];
    ETAPA5_DEMO.questoes.forEach((q, idx) => {
      expect(textboxes[idx].value).toBe(q.adaptado);
      expect(container.textContent).toContain(q.original.slice(0, 40));
    });

    expect(await runAxe(container)).toEqual([]);
  });

  it("disponibiliza a Central de Acessibilidade também na tela de Login e no /historico sem violações axe-core", async () => {
    vi.useFakeTimers();
    const loginRender = render(
      <ThemeProvider>
        <AuthProvider>
          <HomePage />
        </AuthProvider>
      </ThemeProvider>
    );

    const introDone = screen.queryByRole("button", { name: /Concluir abertura/i });
    if (introDone) {
      fireEvent.click(introDone);
      act(() => {
        vi.advanceTimersByTime(1200);
      });
    }
    vi.useRealTimers();

    const loginA11yBtn = screen.getByRole("button", { name: /Abrir Central de Acessibilidade/i });
    expect(loginA11yBtn.className).toContain("min-h-[44px]");
    expect(await runAxe(loginRender.container)).toEqual([]);
    loginRender.unmount();

    const historicoRender = render(
      <ThemeProvider>
        <AuthProvider>
          <HistoricoPage />
        </AuthProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: /Histórico de Atividades Adaptadas/i })).toBeTruthy();
    });
    expect(screen.getAllByRole("button", { name: /Abrir Central de Acessibilidade/i }).length).toBeGreaterThanOrEqual(2);
    expect(await runAxe(historicoRender.container)).toEqual([]);
  });

  it("respeita preferência manual de movimento reduzido no IrisIntroOverlay", () => {
    vi.useFakeTimers();
    window.localStorage.setItem(
      ACCESSIBILITY_STORAGE_KEY,
      JSON.stringify({
        ...DEFAULT_ACCESSIBILITY_PREFS,
        reducedMotion: "reduce",
      })
    );

    const onExitStart = vi.fn();
    const onFinished = vi.fn();

    render(
      <StrictMode>
        <ThemeProvider>
          <IrisIntroOverlay onExitStart={onExitStart} onFinished={onFinished} />
        </ThemeProvider>
      </StrictMode>
    );

    expect(screen.getByTestId("mock-iris-intro").getAttribute("data-reduced-motion")).toBe("true");

    act(() => {
      vi.advanceTimersByTime(650);
    });
    expect(onExitStart).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(350);
    });
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it("permite preferência manual 'normal' no IrisIntroOverlay mesmo quando o SO pede prefers-reduced-motion", () => {
    vi.useFakeTimers();
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    window.localStorage.setItem(
      ACCESSIBILITY_STORAGE_KEY,
      JSON.stringify({
        ...DEFAULT_ACCESSIBILITY_PREFS,
        reducedMotion: "normal",
      })
    );

    const onExitStart = vi.fn();
    const onFinished = vi.fn();

    try {
      render(
        <StrictMode>
          <ThemeProvider>
            <IrisIntroOverlay onExitStart={onExitStart} onFinished={onFinished} />
          </ThemeProvider>
        </StrictMode>
      );

      expect(screen.getByTestId("mock-iris-intro").getAttribute("data-reduced-motion")).toBe("false");

      act(() => {
        vi.advanceTimersByTime(1500);
      });
      expect(onExitStart).not.toHaveBeenCalled();
      expect(onFinished).not.toHaveBeenCalled();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });

  it("condiciona aria-controls do gatilho ao estado do diálogo e mantém contorno visível em Claro + Alto Contraste no Login", async () => {
    vi.useFakeTimers();
    const { container, unmount } = render(
      <ThemeProvider>
        <AuthProvider>
          <HomePage />
        </AuthProvider>
      </ThemeProvider>
    );

    const introDone = screen.queryByRole("button", { name: /Concluir abertura/i });
    if (introDone) {
      fireEvent.click(introDone);
      act(() => {
        vi.advanceTimersByTime(1200);
      });
    }
    vi.useRealTimers();

    const triggerBtn = screen.getByRole("button", { name: /Abrir Central de Acessibilidade/i });
    expect(triggerBtn.getAttribute("aria-expanded")).toBe("false");
    expect(triggerBtn.getAttribute("aria-controls")).toBeNull();

    const hcBtn = screen.getByRole("button", { name: /Alternar modo de alto contraste/i });
    fireEvent.click(hcBtn);

    expect(hcBtn.getAttribute("aria-pressed")).toBe("true");
    expect(hcBtn.className).toContain("bg-[#0D0221]");
    expect(hcBtn.className).toContain("text-white");
    expect(hcBtn.className).toContain("border-[#0D0221]");
    expect(hcBtn.className).toContain("dark:bg-white");
    expect(hcBtn.className).toContain("dark:text-[#0D0221]");
    expect(hcBtn.className).toContain("dark:border-white");
    expect(triggerBtn.className).toContain("border-[#0D0221]");

    fireEvent.click(triggerBtn);
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(triggerBtn.getAttribute("aria-expanded")).toBe("true");
    expect(triggerBtn.getAttribute("aria-controls")).toBe("iris-accessibility-center");

    expect(await runAxe(container)).toEqual([]);
    unmount();
  });

  it("define tokens de status para daltonismo no tema escuro e evita sobrescrever --iris-accent em Claro + Alto Contraste", () => {
    const cssPath = path.resolve(__dirname, "../src/app/globals.css");
    const css = fs.readFileSync(cssPath, "utf8");

    expect(css).not.toMatch(/html\.dark\s+\.iris-badge-(success|warning|danger)\s*\{/);
    expect(css).toMatch(/html\.dark\s*\{[\s\S]*?--iris-status-success:/);
    expect(css).toMatch(/html\.dark\s*\{[\s\S]*?--iris-status-warning:/);
    expect(css).toMatch(/html\.dark\s*\{[\s\S]*?--iris-status-danger:/);

    for (const mode of ["protanopia", "deuteranopia", "tritanopia"]) {
      const darkVisionRegex = new RegExp(`html\\.dark\\[data-color-vision="${mode}"\\][\\s\\S]*?--iris-status-success:`);
      expect(css).toMatch(darkVisionRegex);
    }

    const lightHcMatch = css.match(/html\.high-contrast:not\(\.dark\)\s*\{([^}]*)\}/);
    expect(lightHcMatch).toBeTruthy();
    expect(lightHcMatch?.[1] || "").not.toContain("--iris-accent");
  });
});
