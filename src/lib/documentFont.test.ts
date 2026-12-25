import { afterEach, describe, expect, it, vi } from "vitest";
import { DOCUMENT_FONT_STORAGE_KEY, loadDocumentFont, saveDocumentFont } from "./documentFont";

afterEach(() => { localStorage.removeItem(DOCUMENT_FONT_STORAGE_KEY); vi.restoreAllMocks(); });

describe("body font preference recovery", () => {
  it("restores supported fonts and rejects stale or malformed values", () => {
    for (const value of ["wenkai", "sotyr", "fz-juzhen", "wenyue", "system"] as const) {
      saveDocumentFont(value);
      expect(loadDocumentFont()).toBe(value);
    }
    for (const value of ["obsolete-font", '{"id":"wenkai"}', "null", "", "WENKAI"]) {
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
