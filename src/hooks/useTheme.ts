import { useCallback, useEffect, useState } from "react";

/** The app's three looks. Each comes in a light and a dark version. */
export type Look = "workbench" | "lamplight" | "atelier";
/** Light, dark, or following the device. */
export type ThemeChoice = "system" | "light" | "dark";
export type Scheme = "light" | "dark";

export interface LookOption {
  id: Look;
  name: string;
  description: string;
  /** Page, button and accent colours for the menu's preview, in light and dark. */
  swatches: Record<Scheme, [string, string, string]>;
}

export const LOOK_OPTIONS: readonly LookOption[] = [
  {
    id: "workbench", name: "Workbench", description: "Cutting-mat green, primer grey, pot-cap yellow",
    swatches: { light: ["#ebece8", "#2e5e4e", "#e2a316"], dark: ["#151a18", "#7cc4a4", "#e8ad2a"] },
  },
  {
    id: "lamplight", name: "Lamplight", description: "Gold leaf and blood red, inscription capitals",
    swatches: { light: ["#eeebe4", "#7f6118", "#b03a2e"], dark: ["#16151a", "#c9a24a", "#c4483b"] },
  },
  {
    id: "atelier", name: "Atelier", description: "Parchment, oxblood and brass, gallery serifs",
    swatches: { light: ["#f5f0e6", "#7d2a25", "#a2752a"], dark: ["#1a1513", "#d4847a", "#c79a4a"] },
  },
];

// public/theme.js reads the same keys before the page paints, so a saved theme never flashes.
// The mode keeps the original key, so light or dark chosen before looks existed still applies.
export const THEME_KEY = "the-colour-archive-theme";
export const LOOK_KEY = "the-colour-archive-look";

/** Phones tint their status bar with theme-color. */
const THEME_COLORS: Record<Look, Record<Scheme, string>> = {
  workbench: { light: "#ebece8", dark: "#151a18" },
  lamplight: { light: "#eeebe4", dark: "#16151a" },
  atelier: { light: "#f5f0e6", dark: "#1a1513" },
};

/**
 * Lamplight and Atelier bring their own typefaces. They load only once the look is picked (or the
 * menu opens), so Workbench users never download them. Same list as public/theme.js.
 */
const LOOK_FONTS: Partial<Record<Look, string>> = {
  lamplight: "family=Cinzel:wght@500;600;700&family=Alegreya+Sans:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500",
  atelier: "family=Cormorant+Garamond:wght@500;600;700&family=Karla:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500",
};

export function loadLookFonts(look: Look) {
  const families = LOOK_FONTS[look];
  if (!families || document.querySelector(`link[data-theme-fonts="${look}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
  link.dataset.themeFonts = look;
  document.head.appendChild(link);
}

function read<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return allowed.includes(saved as T) ? (saved as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { /* storage unavailable: the choice lasts for this visit */ }
}

const MODE_ORDER: ThemeChoice[] = ["system", "light", "dark"];
const systemPrefersDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

/**
 * The look and whether it's light or dark. On <html>: data-look (none for Workbench), data-theme
 * (the mode chosen, none when following the device) and data-scheme (the light or dark in use).
 */
export function useTheme() {
  const [look, setLookState] = useState<Look>(() => read(LOOK_KEY, ["lamplight", "atelier"], "workbench"));
  const [choice, setChoice] = useState<ThemeChoice>(() => read(THEME_KEY, ["light", "dark"], "system"));
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }, []);

  const scheme: Scheme = choice === "system" ? (systemDark ? "dark" : "light") : choice;

  useEffect(() => {
    const root = document.documentElement;
    loadLookFonts(look);
    if (look === "workbench") delete root.dataset.look;
    else root.dataset.look = look;
    if (choice === "system") delete root.dataset.theme;
    else root.dataset.theme = choice;
    root.dataset.scheme = scheme;
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute("content", THEME_COLORS[look][scheme]));
  }, [look, choice, scheme]);

  const setLook = useCallback((next: Look) => {
    setLookState(next);
    save(LOOK_KEY, next === "workbench" ? null : next);
  }, []);

  const cycleMode = useCallback(() => {
    setChoice((current) => {
      const next = MODE_ORDER[(MODE_ORDER.indexOf(current) + 1) % MODE_ORDER.length];
      save(THEME_KEY, next === "system" ? null : next);
      return next;
    });
  }, []);

  return { look, setLook, choice, scheme, cycleMode };
}
