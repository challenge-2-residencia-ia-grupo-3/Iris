// @vitest-environment jsdom
import React from "react";
import axe from "axe-core";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import InicioPage from "../src/app/inicio/page";
import { IrisSidebar } from "../src/components/IrisSidebar";
import { AuthProvider } from "../src/contexts/AuthContext";
import { ThemeProvider } from "../src/contexts/ThemeContext";
import { saveStoredAuthSession, type AuthSession } from "../src/services/authApi";

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockFetchAuthProviders = vi.fn();
const mockFetchCurrentTeacher = vi.fn();
const mockLogoutTeacher = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
  usePathname: () => "/inicio",
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/services/authApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/services/authApi")>();
  return {
    ...actual,
    fetchAuthProviders: (...args: Parameters<typeof actual.fetchAuthProviders>) => mockFetchAuthProviders(...args),
    fetchCurrentTeacher: (...args: Parameters<typeof actual.fetchCurrentTeacher>) => mockFetchCurrentTeacher(...args),
    logoutTeacher: (...args: Parameters<typeof actual.logoutTeacher>) => mockLogoutTeacher(...args),
  };
});

const SAMPLE_SESSION: AuthSession = {
  token_type: "bearer",
  access_token: "jwt-token-inicio-test",
  refresh_token: "refresh-token-inicio-test",
  expires_in: 1800,
  teacher: {
    id: "prof-inicio-1",
    email: "marina@escola.edu.br",
    email_verificado: true,
    nome_exibicao: "Profa. Marina",
    possui_senha_local: true,
    oauth_providers: [],
    criado_em: "2026-12-01T10:00:00Z",
  },
};

function renderInicio() {
  return render(
    <ThemeProvider>
      <AuthProvider>
        <InicioPage />
      </AuthProvider>
    </ThemeProvider>
  );
}

async function checkAxeViolations(container: HTMLElement) {
  const result = await axe.run(container, {
    runOnly: {
      type: "tag",
      values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
    },
    rules: {
      "color-contrast": { enabled: false },
    },
  });
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(" | ")}`);
}

beforeEach(() => {
  mockPush.mockClear();
  mockReplace.mockClear();
  mockFetchAuthProviders.mockReset().mockResolvedValue({
    local_enabled: true,
    google_enabled: false,
    guest_mode_enabled: true,
    database_online: true,
  });
  mockFetchCurrentTeacher.mockReset().mockResolvedValue(SAMPLE_SESSION.teacher);
  mockLogoutTeacher.mockReset().mockResolvedValue(undefined);
  window.sessionStorage.clear();
  window.localStorage.clear();
  document.documentElement.classList.remove("dark", "high-contrast");
});

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  window.localStorage.clear();
  vi.clearAllMocks();
});

describe("Home Interna Autenticada — Íris (/inicio)", () => {
  it("protege a rota redirecionando usuários não autenticados para o login (/)", async () => {
    renderInicio();

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/");
    });
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });

  it("exibe boas-vindas ao professor autenticado, CTA 'Começar uma adaptação' e acessos secundários", async () => {
    saveStoredAuthSession(SAMPLE_SESSION);
    renderInicio();

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: /Olá, Profa\. Marina/i })).toBeTruthy();
    });

    const startLink = screen.getByRole("link", { name: /Começar uma adaptação/i });
    expect(startLink.getAttribute("href")).toBe("/etapa-1");

    const apoioLink = screen.getByRole("link", { name: /Materiais de apoio/i });
    expect(apoioLink.getAttribute("href")).toBe("/historico");

    const atividadesLinks = screen.getAllByRole("link", { name: /Minhas atividades/i });
    expect(atividadesLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of atividadesLinks) {
      expect(link.getAttribute("href")).toBe("/historico");
    }

    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("no menu lateral, 'Início' leva para /inicio quando autenticado e 'Sair da conta' retorna ao login (/)", async () => {
    saveStoredAuthSession(SAMPLE_SESSION);
    render(
      <ThemeProvider>
        <AuthProvider>
          <IrisSidebar currentStep={1} enabledSteps={[1, 2, 3, 4, 5]} />
        </AuthProvider>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("link", { name: /^Início$/i }).getAttribute("href")).toBe("/inicio");
    });

    fireEvent.click(screen.getByRole("button", { name: /Sair da conta/i }));
    await waitFor(() => {
      expect(mockLogoutTeacher).toHaveBeenCalled();
      expect(mockPush).toHaveBeenCalledWith("/");
    });
  });

  it("mantém alternância de tema claro/escuro e alto contraste na Home interna", async () => {
    saveStoredAuthSession(SAMPLE_SESSION);
    renderInicio();

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: /Olá, Profa\. Marina/i })).toBeTruthy();
    });

    const themeSwitch = screen.getByRole("switch");
    expect(themeSwitch.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(themeSwitch);
    expect(themeSwitch.getAttribute("aria-checked")).toBe("true");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    const hcButton = screen.getByRole("button", { name: /Alternar modo de alto contraste/i });
    expect(hcButton.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(hcButton);
    expect(hcButton.getAttribute("aria-pressed")).toBe("true");
  });

  it("não possui violações de acessibilidade no axe-core (WCAG 2.1 AA)", async () => {
    saveStoredAuthSession(SAMPLE_SESSION);
    const { container } = renderInicio();

    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: /Olá, Profa\. Marina/i })).toBeTruthy();
    });

    const violations = await checkAxeViolations(container);
    expect(violations).toEqual([]);
  });
});
