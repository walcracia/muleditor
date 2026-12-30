import { describe, expect, it } from "vitest";
import { commands, markdownHint, matchesQuery, matchShortcut, shortcutHint, shortcutList } from "./shortcuts";

function key(key: string, options: KeyboardEventInit = {}) {
  return new KeyboardEvent("keydown", { key, ctrlKey: true, cancelable: true, ...options });
}

describe("workbench shortcuts", () => {
  it("routes every documented application chord once without taking editor shortcuts", () => {
    const seen = new Set<string>();
    for (const [id, row] of Object.entries(commands)) {
      for (const chord of row.keys) {
        expect(seen.has(chord)).toBe(false);
        seen.add(chord);
        const parts = chord.split("+");
        const last = parts.pop()!;
        const event = key(last === "Plus" ? "+" : last, {
          ctrlKey: parts.includes("Ctrl"), altKey: parts.includes("Alt"), shiftKey: parts.includes("Shift")
        });
        expect(matchShortcut(event), chord).toBe(id);
      }
    }
    for (const k of ["a", "c", "x", "v", "k", "b", "z", "i", "g", "h", "/", "Enter", "Home", "F1"]) {
      expect(matchShortcut(key(k))).toBeUndefined();
    }
  });

  it("handles shifted punctuation, Chinese punctuation, keypad zoom and Meta", () => {
    expect(matchShortcut(key("!", { code: "Digit1", shiftKey: true }))).toBe("workspace");
    expect(matchShortcut(key("？", { code: "Slash", shiftKey: true }))).toBe("shortcuts");
    expect(matchShortcut(key("，", { code: "Comma" }))).toBe("settings");
    expect(matchShortcut(key("s", { ctrlKey: false, metaKey: true }))).toBe("save");
    expect(matchShortcut(key("="))).toBe("zoomIn");
    expect(matchShortcut(key("+", { shiftKey: true }))).toBe("zoomIn");
    expect(matchShortcut(key("+", { code: "NumpadAdd" }))).toBe("zoomIn");
    expect(matchShortcut(key("-", { code: "NumpadSubtract" }))).toBe("zoomOut");
    expect(matchShortcut(key("0", { code: "Numpad0" }))).toBe("zoomReset");
  });

  it("leaves composition, plain text, AltGr and previously consumed events alone", () => {
    for (const options of [{ isComposing: true }, { ctrlKey: false }, { altKey: true }, { metaKey: true }]) {
      expect(matchShortcut(key("s", options))).toBeUndefined();
    }
    expect(matchShortcut(key("Process", { code: "KeyW" }))).toBeUndefined();
    const ime = key("n");
    Object.defineProperty(ime, "keyCode", { value: 229 });
    expect(matchShortcut(ime)).toBeUndefined();
    const consumed = key("s");
    consumed.preventDefault();
    expect(matchShortcut(consumed)).toBeUndefined();
  });

  it("finds actions in either language and distinguishes complete shortcuts from modifier prefixes", () => {
    const search = (q: string) => shortcutList.filter((row) => matchesQuery(row, q, "zh")).map((row) => row.id);
    expect(search("保存")).toEqual(["save"]);
    expect(search("save as")).toEqual(["saveAs"]);
    expect(search("control + s")).toEqual(["save"]);
    expect(search("ctrl s")).toEqual(["save"]);
    expect(search("切换模式")).toEqual(["toggleMode"]);
    expect(search("源码")).toContain("toggleMode");
    expect(search("Ctrl+Shift")).toEqual(expect.arrayContaining(["export", "saveAs", "previousTab", "outline"]));
    expect(search("Ctrl+Shift")).not.toContain("save");
    expect(search("ctrl++")).toEqual(["zoomIn"]);
    expect(search("⌘ + E")).toEqual(["toggleMode"]);
    expect(search("alt+pagedown")).toEqual(["nextTab"]);
    expect(search("Ctrl+/")).toEqual(["comment"]);
    expect(search("unknown action")).toEqual([]);
  });

  it("advertises only bindings appropriate to the active editor", () => {
    expect(shortcutHint("settings", "Settings")["aria-keyshortcuts"]).toBe("Control+, Meta+,");
    expect(markdownHint("md-link", "Link", true).title).toContain("Ctrl + K");
    expect(markdownHint("md-link", "Link", false).title).toBe("Link");
    expect(markdownHint("md-undo", "Undo", false).title).toContain("Ctrl + Z");
    expect(markdownHint("md-image", "Image", true).title).toBe("Image");
  });
});
