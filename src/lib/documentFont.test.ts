import { afterEach, describe, expect, it, vi } from "vitest";
import { DOCUMENT_FONT_STORAGE_KEY, loadDocumentFont, saveDocumentFont } from "./documentFont";
import { requiredFallbacks } from "./documentFontExport";
import { fontNotices } from "./fontNotices";
import { DOCUMENT_FONT_IDS } from "./documentFontAssets";

afterEach(() => { localStorage.removeItem(DOCUMENT_FONT_STORAGE_KEY); vi.restoreAllMocks(); });

describe("body font preference recovery", () => {
  it("restores supported fonts and rejects stale or malformed values", () => {
    for (const value of ["wenkai", "sotyr", "notoSans", "notoSerif", "system"] as const) {
      saveDocumentFont(value);
      expect(loadDocumentFont()).toBe(value);
    }
    for (const value of ["fz-juzhen", "wenyue", "obsolete-font", '{"id":"wenkai"}', "null", "", "WENKAI"]) {
      localStorage.setItem(DOCUMENT_FONT_STORAGE_KEY, value);
      expect(loadDocumentFont()).toBe("system");
    }
  });

  it("keeps editing available when preference storage is denied", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new DOMException("Denied", "SecurityError"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Full", "QuotaExceededError"); });
    expect(loadDocumentFont()).toBe("system");
    expect(() => saveDocumentFont("sotyr")).not.toThrow();
  });
});

describe("licensed body font coverage", () => {
  it("offers only built-in open fonts and the system family", () => {
    expect(DOCUMENT_FONT_IDS).toEqual(["system", "notoSans", "notoSerif", "wenkai", "sotyr"]);
    const notices = fontNotices();
    for (const source of ["LXGW", "hulenkius", "Cormorant", "Adobe", "Fitzgerald", "Google LLC", "Khan Academy"]) {
      expect(notices).toContain(source);
    }
    expect(fontNotices(["notoSans"])).not.toContain("LXGW");
    expect(fontNotices(["han1", "han2"]).match(/Fitzgerald P\. Köeingsegg/g)).toHaveLength(1);
  });

  it("selects each required family once, including supplementary Han and math", () => {
    for (const id of DOCUMENT_FONT_IDS) {
      expect(requiredFallbacks(id, "中文字体 ABC 123")).toEqual([]);
      expect(requiredFallbacks(id, "𮥠𲎭𳑹𮥠⟹🜁♜🧭")).toEqual(["han1", "han2", "math", "symbols", "symbols2", "emoji"]);
    }
    expect(requiredFallbacks("notoSans", "𠮷龘𰻞")).toEqual([]);
    expect(requiredFallbacks("sotyr", "𠮷")).toEqual(["han1"]);
  });
});
