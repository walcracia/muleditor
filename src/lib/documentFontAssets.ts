import wenkaiRegular from "../assets/fonts/wenkai/MulEditorWenKai-Regular.woff2?url";
import wenkaiMedium from "../assets/fonts/wenkai/MulEditorWenKai-Medium.woff2?url";
import sotyrRegular from "../assets/fonts/sotyr/MulEditorFangsong-Regular.woff2?url";
import notoSans from "../assets/fonts/noto/NotoSansCJKsc-Regular.woff2?url";
import notoSerif from "../assets/fonts/noto/NotoSerifCJKsc-Regular.woff2?url";
import symbols from "../assets/fonts/noto/NotoSansSymbols.woff2?url";
import symbols2 from "../assets/fonts/noto/NotoSansSymbols2-Regular.woff2?url";
import math from "../assets/fonts/noto/NotoSansMath-Regular.woff2?url";
import emoji from "../assets/fonts/noto/NotoEmoji.woff2?url";
import han1 from "../assets/fonts/han/MulEditorHan1-Regular.woff2?url";
import han2 from "../assets/fonts/han/MulEditorHan2-Regular.woff2?url";
import ranges from "../assets/fonts/ranges.json";

function regular(family: string, url: string) {
  return { family, faces: [{ url, weight: "400" }] };
}

export const bundledDocumentFonts = {
  wenkai: { family: "MulEditor WenKai", faces: [{ url: wenkaiRegular, weight: "400" }, { url: wenkaiMedium, weight: "500" }] },
  sotyr: regular("MulEditor Fangsong", sotyrRegular),
  notoSans: regular("MulEditor Sans", notoSans),
  notoSerif: regular("MulEditor Serif", notoSerif),
  math: regular("MulEditor Math", math),
  symbols: regular("MulEditor Symbols", symbols),
  symbols2: regular("MulEditor Symbols 2", symbols2),
  emoji: regular("MulEditor Emoji", emoji),
  han1: regular("MulEditor Han 1", han1),
  han2: regular("MulEditor Han 2", han2)
};

export type BundledFont = keyof typeof bundledDocumentFonts;
export const DOCUMENT_FONT_IDS = ["system", "notoSans", "notoSerif", "wenkai", "sotyr"] as const;
export type DocumentFontId = typeof DOCUMENT_FONT_IDS[number];

const supplements = ["han1", "han2", "math", "symbols", "symbols2", "emoji"] as const;
const fallbackOrder: BundledFont[] = [...supplements, "notoSans", "wenkai", "notoSerif", "sotyr"];

export function fallbackFonts(id: DocumentFontId): readonly BundledFont[] {
  // System mode deliberately doesn't embed an entire CJK family for plain text.
  return id === "system" ? supplements : fallbackOrder.filter((key) => key !== id);
}

export function fallbackFamily(key: BundledFont): string {
  return bundledDocumentFonts[key].family + " Fallback";
}

export function documentFontStack(id: DocumentFontId, fallbacks = fallbackFonts(id)): string {
  const first = id === "system" ? "system-ui" : '"' + bundledDocumentFonts[id].family + '"';
  return [first, ...fallbacks.map((key) => '"' + fallbackFamily(key) + '"'),
    ...(id === "system" ? [] : ["system-ui"]), "sans-serif"].join(", ");
}

// These faces are available for CSS matching, not preloaded. The browser fetches
// only missing characters in the exact cmap. Keep primary and fallback names
// separate so a failed or cancelled explicit choice never poisons a retry.
export function registerFallbackFonts() {
  if (typeof FontFace === "undefined" || !document.fonts) return;
  const faces = fallbackOrder.map((key) => {
    const url = bundledDocumentFonts[key].faces[0].url;
    return new FontFace(fallbackFamily(key), `url("${url}") format("woff2")`, {
      unicodeRange: ranges[key]
    });
  });
  for (const face of faces) document.fonts.add(face);
  return () => { for (const face of faces) document.fonts.delete(face); };
}
