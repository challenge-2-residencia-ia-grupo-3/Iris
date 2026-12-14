"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export const ACCESSIBILITY_STORAGE_KEY = "iris.a11y.preferences.v1";
const LEGACY_DARK_STORAGE_KEY = "iris.theme.dark_mode";
const LEGACY_HC_STORAGE_KEY = "iris.theme.high_contrast";

export type ThemePreference = "system" | "light" | "dark";
export type ColorVisionMode = "default" | "protanopia" | "deuteranopia" | "tritanopia";
export type SpacingScale = "normal" | "wide" | "wider";
export type LineHeightScale = "normal" | "relaxed" | "loose";
export type ReadingWidthMode = "default" | "comfortable";
export type FontSizePercent = 100 | 112 | 125 | 137 | 150;
export type UiScalePercent = 100 | 110 | 125;
export type ReducedMotionPreference = "system" | "reduce" | "normal";

export interface AccessibilityPreferences {
  theme: ThemePreference;
  highContrast: boolean;
  colorVision: ColorVisionMode;
  dyslexiaFriendly: boolean;
  fontSize: FontSizePercent;
  letterSpacing: SpacingScale;
  wordSpacing: SpacingScale;
  lineHeight: LineHeightScale;
  readingWidth: ReadingWidthMode;
  uiScale: UiScalePercent;
  enhancedCues: boolean;
  reducedMotion: ReducedMotionPreference;
}

export const DEFAULT_ACCESSIBILITY_PREFS: AccessibilityPreferences = {
  theme: "system",
  highContrast: false,
  colorVision: "default",
  dyslexiaFriendly: false,
  fontSize: 100,
  letterSpacing: "normal",
  wordSpacing: "normal",
  lineHeight: "normal",
  readingWidth: "default",
  uiScale: 100,
  enhancedCues: false,
  reducedMotion: "system",
};

const VALID_THEMES = new Set<ThemePreference>(["system", "light", "dark"]);
const VALID_COLOR_VISIONS = new Set<ColorVisionMode>(["default", "protanopia", "deuteranopia", "tritanopia"]);
const VALID_SPACINGS = new Set<SpacingScale>(["normal", "wide", "wider"]);
const VALID_LINE_HEIGHTS = new Set<LineHeightScale>(["normal", "relaxed", "loose"]);
const VALID_READING_WIDTHS = new Set<ReadingWidthMode>(["default", "comfortable"]);
const VALID_FONT_SIZES = new Set<FontSizePercent>([100, 112, 125, 137, 150]);
const VALID_UI_SCALES = new Set<UiScalePercent>([100, 110, 125]);
const VALID_REDUCED_MOTIONS = new Set<ReducedMotionPreference>(["system", "reduce", "normal"]);

const LETTER_SPACING_MAP: Record<SpacingScale, string> = {
  normal: "0em",
  wide: "0.06em",
  wider: "0.12em",
};

const WORD_SPACING_MAP: Record<SpacingScale, string> = {
  normal: "0em",
  wide: "0.14em",
  wider: "0.28em",
};

const LINE_HEIGHT_MAP: Record<LineHeightScale, string> = {
  normal: "1.5",
  relaxed: "1.75",
  loose: "2",
};

export function sanitizeAccessibilityPreferences(raw: unknown): AccessibilityPreferences {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_ACCESSIBILITY_PREFS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    theme: VALID_THEMES.has(obj.theme as ThemePreference)
      ? (obj.theme as ThemePreference)
      : DEFAULT_ACCESSIBILITY_PREFS.theme,
    highContrast:
      typeof obj.highContrast === "boolean"
        ? obj.highContrast
        : DEFAULT_ACCESSIBILITY_PREFS.highContrast,
    colorVision: VALID_COLOR_VISIONS.has(obj.colorVision as ColorVisionMode)
      ? (obj.colorVision as ColorVisionMode)
      : DEFAULT_ACCESSIBILITY_PREFS.colorVision,
    dyslexiaFriendly:
      typeof obj.dyslexiaFriendly === "boolean"
        ? obj.dyslexiaFriendly
        : DEFAULT_ACCESSIBILITY_PREFS.dyslexiaFriendly,
    fontSize: VALID_FONT_SIZES.has(obj.fontSize as FontSizePercent)
      ? (obj.fontSize as FontSizePercent)
      : DEFAULT_ACCESSIBILITY_PREFS.fontSize,
    letterSpacing: VALID_SPACINGS.has(obj.letterSpacing as SpacingScale)
      ? (obj.letterSpacing as SpacingScale)
      : DEFAULT_ACCESSIBILITY_PREFS.letterSpacing,
    wordSpacing: VALID_SPACINGS.has(obj.wordSpacing as SpacingScale)
      ? (obj.wordSpacing as SpacingScale)
      : DEFAULT_ACCESSIBILITY_PREFS.wordSpacing,
    lineHeight: VALID_LINE_HEIGHTS.has(obj.lineHeight as LineHeightScale)
      ? (obj.lineHeight as LineHeightScale)
      : DEFAULT_ACCESSIBILITY_PREFS.lineHeight,
    readingWidth: VALID_READING_WIDTHS.has(obj.readingWidth as ReadingWidthMode)
      ? (obj.readingWidth as ReadingWidthMode)
      : DEFAULT_ACCESSIBILITY_PREFS.readingWidth,
    uiScale: VALID_UI_SCALES.has(obj.uiScale as UiScalePercent)
      ? (obj.uiScale as UiScalePercent)
      : DEFAULT_ACCESSIBILITY_PREFS.uiScale,
    enhancedCues:
      typeof obj.enhancedCues === "boolean"
        ? obj.enhancedCues
        : DEFAULT_ACCESSIBILITY_PREFS.enhancedCues,
    reducedMotion: VALID_REDUCED_MOTIONS.has(obj.reducedMotion as ReducedMotionPreference)
      ? (obj.reducedMotion as ReducedMotionPreference)
      : DEFAULT_ACCESSIBILITY_PREFS.reducedMotion,
  };
}

export function countActiveCustomizations(prefs: AccessibilityPreferences): number {
  let count = 0;
  if (prefs.theme !== DEFAULT_ACCESSIBILITY_PREFS.theme) count += 1;
  if (prefs.highContrast !== DEFAULT_ACCESSIBILITY_PREFS.highContrast) count += 1;
  if (prefs.colorVision !== DEFAULT_ACCESSIBILITY_PREFS.colorVision) count += 1;
  if (prefs.dyslexiaFriendly !== DEFAULT_ACCESSIBILITY_PREFS.dyslexiaFriendly) count += 1;
  if (prefs.fontSize !== DEFAULT_ACCESSIBILITY_PREFS.fontSize) count += 1;
  if (prefs.letterSpacing !== DEFAULT_ACCESSIBILITY_PREFS.letterSpacing) count += 1;
  if (prefs.wordSpacing !== DEFAULT_ACCESSIBILITY_PREFS.wordSpacing) count += 1;
  if (prefs.lineHeight !== DEFAULT_ACCESSIBILITY_PREFS.lineHeight) count += 1;
  if (prefs.readingWidth !== DEFAULT_ACCESSIBILITY_PREFS.readingWidth) count += 1;
  if (prefs.uiScale !== DEFAULT_ACCESSIBILITY_PREFS.uiScale) count += 1;
  if (prefs.enhancedCues !== DEFAULT_ACCESSIBILITY_PREFS.enhancedCues) count += 1;
  if (prefs.reducedMotion !== DEFAULT_ACCESSIBILITY_PREFS.reducedMotion) count += 1;
  return count;
}

function readMediaMatch(query: string): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return Boolean(window.matchMedia(query).matches);
  } catch {
    return false;
  }
}

export interface AccessibilityContextValue {
  preferences: AccessibilityPreferences;
  hydrated: boolean;
  effectiveDarkMode: boolean;
  effectiveReducedMotion: boolean;
  osDarkMode: boolean;
  osReducedMotion: boolean;
  activeCustomizationsCount: number;
  isOpen: boolean;
  announcement: string;
  openCenter: (triggerEl?: HTMLElement | null) => void;
  closeCenter: () => void;
  toggleCenter: (triggerEl?: HTMLElement | null) => void;
  updatePreference: <K extends keyof AccessibilityPreferences>(
    key: K,
    value: AccessibilityPreferences[K],
    statusMessage?: string
  ) => void;
  resetPreferences: () => void;
  announce: (message: string) => void;
}

const FALLBACK_CONTEXT: AccessibilityContextValue = {
  preferences: { ...DEFAULT_ACCESSIBILITY_PREFS },
  hydrated: true,
  effectiveDarkMode: false,
  effectiveReducedMotion: false,
  osDarkMode: false,
  osReducedMotion: false,
  activeCustomizationsCount: 0,
  isOpen: false,
  announcement: "",
  openCenter: () => {},
  closeCenter: () => {},
  toggleCenter: () => {},
  updatePreference: () => {},
  resetPreferences: () => {},
  announce: () => {},
};

const AccessibilityContext = createContext<AccessibilityContextValue>(FALLBACK_CONTEXT);

const PREFERENCE_LABELS: Record<keyof AccessibilityPreferences, string> = {
  theme: "Tema",
  highContrast: "Alto contraste",
  colorVision: "Paleta de cores",
  dyslexiaFriendly: "Fonte amigável à dislexia",
  fontSize: "Tamanho da fonte",
  letterSpacing: "Espaçamento entre letras",
  wordSpacing: "Espaçamento entre palavras",
  lineHeight: "Altura de linha",
  readingWidth: "Largura de leitura",
  uiScale: "Escala da interface",
  enhancedCues: "Reforço visual de bordas e links",
  reducedMotion: "Movimento reduzido",
};

/**
 * Provider transversal de acessibilidade da Plataforma Íris.
 * Persiste apenas preferências visuais/interativas não sensíveis em `localStorage`
 * (mantendo estritamente a arquitetura Zero-Database de estudantes).
 */
export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<AccessibilityPreferences>({
    ...DEFAULT_ACCESSIBILITY_PREFS,
  });
  const [osDarkMode, setOsDarkMode] = useState<boolean>(false);
  const [osReducedMotion, setOsReducedMotion] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState<boolean>(false);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [announcement, setAnnouncement] = useState<string>("");

  const lastTriggerRef = useRef<HTMLElement | null>(null);

  // Hidrata preferências do navegador e detecta preferências do sistema operacional
  useEffect(() => {
    let loaded: AccessibilityPreferences | null = null;
    try {
      const raw = window.localStorage.getItem(ACCESSIBILITY_STORAGE_KEY);
      if (raw) {
        loaded = sanitizeAccessibilityPreferences(JSON.parse(raw));
      }
    } catch {
      loaded = null;
    }

    if (!loaded) {
      try {
        const legacyDark = window.sessionStorage.getItem(LEGACY_DARK_STORAGE_KEY);
        const legacyHc = window.sessionStorage.getItem(LEGACY_HC_STORAGE_KEY);
        if (legacyDark !== null || legacyHc !== null) {
          loaded = {
            ...DEFAULT_ACCESSIBILITY_PREFS,
            theme: legacyDark === "true" ? "dark" : legacyDark === "false" ? "light" : "system",
            highContrast: legacyHc === "true",
          };
        }
      } catch {
        // Ignora caso sessionStorage não esteja acessível
      }
    }

    if (loaded) {
      setPreferences(loaded);
    }

    setOsDarkMode(readMediaMatch("(prefers-color-scheme: dark)"));
    setOsReducedMotion(readMediaMatch("(prefers-reduced-motion: reduce)"));
    setHydrated(true);
  }, []);

  // Escuta mudanças nas preferências do sistema operacional (sem sobrescrever escolhas manuais)
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mqDark = window.matchMedia("(prefers-color-scheme: dark)");
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const onDarkChange = (ev: MediaQueryListEvent) => setOsDarkMode(ev.matches);
    const onMotionChange = (ev: MediaQueryListEvent) => setOsReducedMotion(ev.matches);

    if (typeof mqDark.addEventListener === "function") {
      mqDark.addEventListener("change", onDarkChange);
      mqMotion.addEventListener("change", onMotionChange);
      return () => {
        mqDark.removeEventListener("change", onDarkChange);
        mqMotion.removeEventListener("change", onMotionChange);
      };
    }

    mqDark.addListener?.(onDarkChange);
    mqMotion.addListener?.(onMotionChange);
    return () => {
      mqDark.removeListener?.(onDarkChange);
      mqMotion.removeListener?.(onMotionChange);
    };
  }, []);

  const effectiveDarkMode =
    preferences.theme === "dark" || (preferences.theme === "system" && osDarkMode);
  const effectiveReducedMotion =
    preferences.reducedMotion === "reduce" ||
    (preferences.reducedMotion === "system" && osReducedMotion);

  // Aplica classes, atributos e variáveis CSS imediatamente na camada de apresentação
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;

    root.classList.toggle("dark", effectiveDarkMode);
    root.classList.toggle("high-contrast", preferences.highContrast);
    root.classList.toggle("a11y-dyslexia", preferences.dyslexiaFriendly);
    root.classList.toggle("a11y-enhanced-cues", preferences.enhancedCues);
    root.classList.toggle("a11y-reduce-motion", effectiveReducedMotion);

    if (preferences.colorVision === "default") {
      delete root.dataset.colorVision;
    } else {
      root.dataset.colorVision = preferences.colorVision;
    }

    if (preferences.readingWidth === "default") {
      delete root.dataset.readingWidth;
    } else {
      root.dataset.readingWidth = preferences.readingWidth;
    }

    const combinedScale = Math.min(165, Math.round((preferences.fontSize * preferences.uiScale) / 100));
    root.style.setProperty("--a11y-root-font-size", `${combinedScale}%`);
    root.style.setProperty("--a11y-letter-spacing", LETTER_SPACING_MAP[preferences.letterSpacing]);
    root.style.setProperty("--a11y-word-spacing", WORD_SPACING_MAP[preferences.wordSpacing]);
    root.style.setProperty("--a11y-line-height", LINE_HEIGHT_MAP[preferences.lineHeight]);
    root.style.setProperty(
      "--a11y-reading-max-width",
      preferences.readingWidth === "comfortable" ? "68ch" : "none"
    );

    if (!hydrated) return;

    try {
      window.localStorage.setItem(ACCESSIBILITY_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignora caso localStorage esteja indisponível
    }
    try {
      window.sessionStorage.setItem(LEGACY_DARK_STORAGE_KEY, effectiveDarkMode ? "true" : "false");
      window.sessionStorage.setItem(
        LEGACY_HC_STORAGE_KEY,
        preferences.highContrast ? "true" : "false"
      );
    } catch {
      // Ignora caso sessionStorage esteja indisponível
    }
  }, [preferences, effectiveDarkMode, effectiveReducedMotion, hydrated]);

  const announce = useCallback((message: string) => {
    setAnnouncement(message);
  }, []);

  const openCenter = useCallback((triggerEl?: HTMLElement | null) => {
    if (triggerEl) {
      lastTriggerRef.current = triggerEl;
    } else if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      lastTriggerRef.current = document.activeElement;
    }
    setIsOpen(true);
  }, []);

  const closeCenter = useCallback(() => {
    setIsOpen(false);
    const trigger = lastTriggerRef.current;
    lastTriggerRef.current = null;
    if (trigger && trigger.isConnected) {
      window.setTimeout(() => {
        trigger.focus();
      }, 0);
    }
  }, []);

  const toggleCenter = useCallback(
    (triggerEl?: HTMLElement | null) => {
      if (isOpen) {
        closeCenter();
      } else {
        openCenter(triggerEl);
      }
    },
    [isOpen, openCenter, closeCenter]
  );

  const updatePreference = useCallback(
    <K extends keyof AccessibilityPreferences>(
      key: K,
      value: AccessibilityPreferences[K],
      statusMessage?: string
    ) => {
      setPreferences((prev) => ({
        ...prev,
        [key]: value,
      }));
      setAnnouncement(statusMessage ?? `${PREFERENCE_LABELS[key]} atualizado.`);
    },
    []
  );

  const resetPreferences = useCallback(() => {
    setPreferences({ ...DEFAULT_ACCESSIBILITY_PREFS });
    setAnnouncement("Configurações padrão de acessibilidade restauradas.");
  }, []);

  const activeCustomizationsCount = useMemo(
    () => countActiveCustomizations(preferences),
    [preferences]
  );

  const value = useMemo<AccessibilityContextValue>(
    () => ({
      preferences,
      hydrated,
      effectiveDarkMode,
      effectiveReducedMotion,
      osDarkMode,
      osReducedMotion,
      activeCustomizationsCount,
      isOpen,
      announcement,
      openCenter,
      closeCenter,
      toggleCenter,
      updatePreference,
      resetPreferences,
      announce,
    }),
    [
      preferences,
      hydrated,
      effectiveDarkMode,
      effectiveReducedMotion,
      osDarkMode,
      osReducedMotion,
      activeCustomizationsCount,
      isOpen,
      announcement,
      openCenter,
      closeCenter,
      toggleCenter,
      updatePreference,
      resetPreferences,
      announce,
    ]
  );

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}

/**
 * Hook de acessibilidade transversal. Retorna um fallback seguro se usado fora do Provider
 * (por exemplo, em testes unitários isolados de componentes filhos).
 */
export function useAccessibility(): AccessibilityContextValue {
  return useContext(AccessibilityContext);
}
