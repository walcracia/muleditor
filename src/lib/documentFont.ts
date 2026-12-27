import { useCallback, useEffect, useRef, useState } from "react";
import { bundledDocumentFonts, DOCUMENT_FONT_IDS, registerFallbackFonts, type DocumentFontId } from "./documentFontAssets";

export { documentFontStack, DOCUMENT_FONT_IDS, type DocumentFontId } from "./documentFontAssets";
export const DOCUMENT_FONT_STORAGE_KEY = "muleditor.documentFont.v1";

export function isDocumentFontId(value: unknown): value is DocumentFontId {
  return typeof value === "string" && DOCUMENT_FONT_IDS.some((id) => id === value);
}

export function loadDocumentFont(): DocumentFontId {
  try {
    const saved = localStorage.getItem(DOCUMENT_FONT_STORAGE_KEY);
    if (isDocumentFontId(saved)) return saved;
  } catch { /* Preferences must not prevent editing. */ }
  return "system";
}

export function saveDocumentFont(id: DocumentFontId): void {
  try { localStorage.setItem(DOCUMENT_FONT_STORAGE_KEY, id); }
  catch { /* Keep the selection in memory if storage is unavailable. */ }
}

const pendingFonts = new Map<DocumentFontId, Promise<void>>();

async function ensureFont(id: DocumentFontId): Promise<void> {
  if (id === "system") return;
  let pending = pendingFonts.get(id);
  if (!pending) {
    pending = (async () => {
      const faces = bundledDocumentFonts[id].faces.map((face) => new FontFace(bundledDocumentFonts[id].family,
        `url("${face.url}") format("woff2")`, { weight: face.weight }));
      let timer: number | undefined;
      try {
        await Promise.race([
          Promise.all(faces.map((face) => face.load())),
          new Promise<never>((_, reject) => { timer = window.setTimeout(() => reject(new Error("Font load timed out")), 30_000); })
        ]);
      } finally { window.clearTimeout(timer); }
      // Add only successful faces. A failed attempt can create fresh faces on retry.
      for (const face of faces) document.fonts.add(face);
    })().catch((error: unknown) => { pendingFonts.delete(id); throw error; });
    pendingFonts.set(id, pending);
  }
  return pending;
}

export function useDocumentFont() {
  const [fontId, setFontId] = useState<DocumentFontId>("system");
  const [selectedFontId, setSelectedFontId] = useState(loadDocumentFont);
  const [loading, setLoading] = useState(selectedFontId !== "system");
  const [failedFont, setFailedFont] = useState<DocumentFontId>();
  const serial = useRef(0);

  const selectFont = useCallback(async (id: DocumentFontId) => {
    const request = ++serial.current;
    setSelectedFontId(id);
    setLoading(id !== "system");
    setFailedFont(undefined);
    try {
      await ensureFont(id);
      if (request !== serial.current) return;
      setFontId(id);
      saveDocumentFont(id);
    } catch {
      if (request !== serial.current) return;
      setFailedFont(id);
      setFontId("system");
      setSelectedFontId("system");
      saveDocumentFont("system");
    } finally {
      if (request === serial.current) setLoading(false);
    }
  }, []);

  useEffect(registerFallbackFonts, []);

  useEffect(() => {
    void selectFont(loadDocumentFont());
    return () => { serial.current++; };
  }, [selectFont]);

  return { fontId, selectedFontId, selectFont, loading, failedFont };
}
