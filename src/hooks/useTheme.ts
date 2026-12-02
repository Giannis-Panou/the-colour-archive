import { useCallback, useEffect, useState } from "react";

export type ThemeChoice = "system" | "light" | "dark" | "lamplight" | "atelier";

export interface ThemeOption {
  id: ThemeChoice;
  name: string;
  description: string;
  /** Page, card and button colours, for the little preview in the theme menu. */
  swatches: [string, string, string];
}

/** In menu order. "system" follows the device between Workbench light and dark. */
export const THEME_OPTIONS: readonly ThemeOption[] = [
  { id: "system", name: "Match my device", description: "Workbench, set by your device", swatches: ["#ebece8", "#151a18", "#2e5e4e"] },
  { id: "light", name: "Workbench", description: "Cutting-mat green on primer grey", swatches: ["#ebece8", "#2e5e4e", "#e2a316"] },
  { id: "dark", name: "Workbench at night", description: "The same desk, with the lights down", swatches: ["#151a18", "#1b3a30", "#7cc4a4"] },
  { id: "lamplight", name: "Lamplight", description: "Charcoal, gold leaf and blood red", swatches: ["#16151a", "#c9a24a", "#c4483b"] },
  { id: "atelier", name: "Atelier", description: "Parchment, oxblood and brass", swatches: ["#f5f0e6", "#7d2a25", "#a2752a"] },
];

// public/theme.js reads the same key before the page paints, so a saved theme never flashes.
export const THEME_KEY = "the-colour-archive-theme";
const SAVED: ThemeChoice[] = ["light", "dark", "lamplight", "atelier"];
const isSaved = (value: string | null): value is ThemeChoice => SAVED.includes(value as ThemeChoice);

/** Phones tint their status bar with theme-color. */
const THEME_COLORS: Record<Exclude<ThemeChoice, "system">, string> = {
  light: "#ebece8", dark: "#151a18", lamplight: "#16151a", atelier: "#f5f0e6",
};

/**
 * Lamplight and Atelier bring their own typefaces. They load only once the theme is picked (or
 * previewed in the menu), so Workbench users never download them. Same list as public/theme.js.
 */
const THEME_FONTS: Partial<Record<ThemeChoice, string>> = {
  lamplight: "family=Cinzel:wght@500;600;700&family=Alegreya+Sans:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500",
  atelier: "family=Cormorant+Garamond:wght@500;600;700&family=Karla:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500",
};

export function loadThemeFonts(choice: ThemeChoice) {
  const families = THEME_FONTS[choice];
  if (!families || document.querySelector(`link[data-theme-fonts="${choice}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
  link.dataset.themeFonts = choice;
  document.head.appendChild(link);
}

function readChoice(): ThemeChoice {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return isSaved(saved) ? saved : "system";
  } catch {
    return "system";
  }
}

const systemPrefersDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

/** Which theme is in use. Applied as data-theme on <html>; "system" removes it. */
export function useTheme() {
  const [choice, setChoice] = useState<ThemeChoice>(readChoice);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }, []);

  const resolved = choice === "system" ? (systemDark ? "dark" : "light") : choice;

  useEffect(() => {
    const root = document.documentElement;
    loadThemeFonts(choice);
    if (choice === "system") delete root.dataset.theme;
    else root.dataset.theme = choice;
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute("content", THEME_COLORS[resolved]));
  }, [choice, resolved]);

  const setTheme = useCallback((next: ThemeChoice) => {
    setChoice(next);
    try {
      if (next === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch { /* storage unavailable: the choice lasts for this visit */ }
  }, []);

  return { choice, setTheme };
}
