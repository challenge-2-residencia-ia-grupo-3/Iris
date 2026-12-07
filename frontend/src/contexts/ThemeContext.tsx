"use client";

import React, { createContext, useCallback, useContext, useMemo } from "react";
import { AccessibilityProvider, useAccessibility } from "@/contexts/AccessibilityContext";
import { AccessibilityCenter } from "@/components/AccessibilityCenter";

interface ThemeContextValue {
  darkMode: boolean;
  setDarkMode: (value: boolean) => void;
  toggleDarkMode: () => void;
  highContrast: boolean;
  setHighContrast: (value: boolean) => void;
  toggleHighContrast: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function ThemeBridge({ children }: { children: React.ReactNode }) {
  const {
    preferences,
    effectiveDarkMode,
    updatePreference,
  } = useAccessibility();

  const setDarkMode = useCallback(
    (value: boolean) => {
      updatePreference("theme", value ? "dark" : "light", value ? "Tema escuro ativado." : "Tema claro ativado.");
    },
    [updatePreference]
  );

  const toggleDarkMode = useCallback(() => {
    const next = !effectiveDarkMode;
    updatePreference("theme", next ? "dark" : "light", next ? "Tema escuro ativado." : "Tema claro ativado.");
  }, [effectiveDarkMode, updatePreference]);

  const setHighContrast = useCallback(
    (value: boolean) => {
      updatePreference("highContrast", value, value ? "Alto contraste ativado." : "Alto contraste desativado.");
    },
    [updatePreference]
  );

  const toggleHighContrast = useCallback(() => {
    const next = !preferences.highContrast;
    updatePreference("highContrast", next, next ? "Alto contraste ativado." : "Alto contraste desativado.");
  }, [preferences.highContrast, updatePreference]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      darkMode: effectiveDarkMode,
      setDarkMode,
      toggleDarkMode,
      highContrast: preferences.highContrast,
      setHighContrast,
      toggleHighContrast,
    }),
    [effectiveDarkMode, setDarkMode, toggleDarkMode, preferences.highContrast, setHighContrast, toggleHighContrast]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
      <AccessibilityCenter />
    </ThemeContext.Provider>
  );
}

/**
 * Provider global de tema e acessibilidade compartilhado via `app/layout.tsx`
 * entre todas as rotas (`/`, `/etapa-1`, `/etapa-2`, ...).
 * Compõe `<AccessibilityProvider>` e monta a `<AccessibilityCenter />` transversalmente.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <AccessibilityProvider>
      <ThemeBridge>{children}</ThemeBridge>
    </AccessibilityProvider>
  );
}

/**
 * Hook para ler e alternar o tema compartilhado em qualquer página ou componente cliente.
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme deve ser usado dentro de <ThemeProvider>.");
  }
  return context;
}
