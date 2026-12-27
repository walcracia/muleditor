import { useEffect, useState } from "react";

export const PREFERENCES_KEY = "muleditor.preferences.v1";
export const themes = ["paper", "light", "dark", "system"] as const;
export const measures = ["compact", "wide", "full"] as const;
export const lineHeights = [1.5, 1.75, 2] as const;
export type Theme = Exclude<typeof themes[number], "system">;

export interface Preferences {
  theme: typeof themes[number];
  bodySize: number;
  lineHeight: typeof lineHeights[number];
  measure: typeof measures[number];
  codeSize: number;
  wordWrap: boolean;
  lineNumbers: boolean;
  minimap: boolean;
}

export const defaults: Readonly<Preferences> = {
  theme: "paper", bodySize: 16, lineHeight: 1.75, measure: "wide",
  codeSize: 13, wordWrap: true, lineNumbers: true, minimap: true
};

export const bodySizeRange = [13, 24] as const;
export const codeSizeRange = [11, 22] as const;

function integer(value: unknown, [low, high]: readonly number[], fallback: number): number {
  return typeof value === "number" && Number.isInteger(value) && value >= low && value <= high ? value : fallback;
}

export function parsePreferences(value: unknown): Preferences {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ...defaults };
  const item = value as Partial<Preferences>;
  return {
    theme: themes.find((v) => v === item.theme) ?? defaults.theme,
    bodySize: integer(item.bodySize, bodySizeRange, defaults.bodySize),
    lineHeight: lineHeights.find((v) => v === item.lineHeight) ?? defaults.lineHeight,
    measure: measures.find((v) => v === item.measure) ?? defaults.measure,
    codeSize: integer(item.codeSize, codeSizeRange, defaults.codeSize),
    wordWrap: typeof item.wordWrap === "boolean" ? item.wordWrap : defaults.wordWrap,
    lineNumbers: typeof item.lineNumbers === "boolean" ? item.lineNumbers : defaults.lineNumbers,
    minimap: typeof item.minimap === "boolean" ? item.minimap : defaults.minimap
  };
}

export function loadPreferences(): Preferences {
  try { return parsePreferences(JSON.parse(localStorage.getItem(PREFERENCES_KEY) ?? "null")); }
  catch { return { ...defaults }; }
}

export function usePreferences() {
  const [preferences, setPreferences] = useState(loadPreferences);
  const [storageFailed, setStorageFailed] = useState(false);
  const [dark, setDark] = useState(() => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false);
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!media) return;
    const changed = () => setDark(media.matches);
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
      setStorageFailed(false);
    } catch { setStorageFailed(true); }
  }, [preferences]);
  const theme: Theme = preferences.theme === "system" ? (dark ? "dark" : "light") : preferences.theme;
  const update = (patch: Partial<Preferences>) => setPreferences((current) => parsePreferences({ ...current, ...patch }));
  return { preferences, theme, storageFailed, update };
}

// Keep document typography portable, with no workbench width, application zoom
// or arbitrary storage strings in the standalone stylesheet.
export function readingStyles(preferences: Preferences) {
  return { "--reading-size": preferences.bodySize + "px", "--reading-height": String(preferences.lineHeight) };
}
