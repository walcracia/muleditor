// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { defaults, loadPreferences, parsePreferences, PREFERENCES_KEY, readingStyles, usePreferences } from "./preferences";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.removeItem(PREFERENCES_KEY);
});

it("recovers each field independently from obsolete, malformed or unsupported values", () => {
  localStorage.setItem(PREFERENCES_KEY, "{bad");
  expect(loadPreferences()).toEqual(defaults);
  for (const value of [false, "dark", ["paper"], null, 1]) expect(parsePreferences(value)).toEqual(defaults);
  const preferences = parsePreferences({
    bodySize: 90, lineHeight: "1.5", codeSize: 14, theme: "<style>", measure: "compact", minimap: false,
    lineNumbers: "false", wordWrap: 1, file: "sensitive.md"
  });
  expect(preferences).toEqual({ ...defaults, codeSize: 14, measure: "compact", minimap: false });
  expect(parsePreferences({ bodySize: 14.5, codeSize: 10, lineHeight: 1.77 })).toEqual(defaults);
});

it("persists valid preferences while limiting portable typography to size and line height", () => {
  const preferences = { ...defaults, theme: "system", lineHeight: 2, bodySize: 24, codeSize: 22, measure: "full", wordWrap: false };
  localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
  expect(loadPreferences()).toEqual(preferences);
  expect(readingStyles(loadPreferences())).toEqual({ "--reading-size": "24px", "--reading-height": "2" });
});

it("keeps controls usable when storage is denied and retries on the next change", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.spyOn(Storage.prototype, "getItem").mockImplementationOnce(() => { throw new Error("Denied"); });
  vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => { throw new Error("Full"); });
  let state!: ReturnType<typeof usePreferences>;
  function Probe() { state = usePreferences(); return null; }
  const root = createRoot(document.createElement("div"));
  try {
    act(() => root.render(createElement(Probe)));
    expect(state.preferences).toEqual(defaults);
    expect(state.storageFailed).toBe(true);
    act(() => state.update({ theme: "light", codeSize: 17 }));
    expect(state.storageFailed).toBe(false);
    expect(loadPreferences()).toEqual({ ...defaults, theme: "light", codeSize: 17 });
  } finally { act(() => root.unmount()); }
});
