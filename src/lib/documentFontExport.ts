import ranges from "../assets/fonts/ranges.json";
import {
  bundledDocumentFonts, documentFontStack, fallbackFamily, fallbackFonts,
  type BundledFont, type DocumentFontId
} from "./documentFontAssets";
import { fontNotices } from "./fontNotices";

const intervals = new Map<BundledFont, number[][]>();

function contains(key: BundledFont, point: number): boolean {
  let table = intervals.get(key);
  if (!table) {
    table = ranges[key].split(",").map((range) => {
      const [lo, hi = lo] = range.slice(2).split("-");
      return [parseInt(lo, 16), parseInt(hi, 16)];
    });
    intervals.set(key, table);
  }
  let start = 0;
  let end = table.length - 1;
  while (start <= end) {
    const mid = (start + end) >>> 1;
    const [lo, hi] = table[mid];
    if (point < lo) end = mid - 1;
    else if (point > hi) start = mid + 1;
    else return true;
  }
  return false;
}

// Inspect decoded, rendered body text, never raw Markdown, URLs or data URIs.
// Preserve the live fallback order. A supplementary Han character is one scalar.
export function requiredFallbacks(id: DocumentFontId, text: string): BundledFont[] {
  const order = fallbackFonts(id);
  const seen = new Set<number>();
  const required = new Set<BundledFont>();
  for (const char of text) {
    const cp = char.codePointAt(0)!;
    if (cp < 0x80 || seen.has(cp)) continue;
    seen.add(cp);
    if (id !== "system" && contains(id, cp)) continue;
    const match = order.find((key) => contains(key, cp));
    if (match) required.add(match);
  }
  return order.filter((key) => required.has(key));
}

export async function getDocumentFontExportStyles(id: DocumentFontId, bodyText: string, signal?: AbortSignal): Promise<string> {
  signal?.throwIfAborted();
  const fallbacks = requiredFallbacks(id, bodyText);
  const keys: BundledFont[] = id === "system" ? fallbacks : [id, ...fallbacks];
  const rules: string[] = [];
  for (const key of keys) {
    const font = bundledDocumentFonts[key];
    const family = key === id ? font.family : fallbackFamily(key);
    for (const face of key === id ? font.faces : font.faces.slice(0, 1)) {
      const data = await embedFont(face.url, signal);
      rules.push(`@font-face{font-family:"${family}";font-weight:${face.weight};src:url("${data}") format("woff2");font-display:swap;}`);
    }
  }
  // KaTeX is always embedded. Include each body/fallback face's original notice too.
  const license = fontNotices(keys).replace(/\*\//g, "* /").replace(/<\/style/gi, "<\\/style");
  return `/* ${license} */\n${rules.join("\n")}\n:root{--document-font-family:${documentFontStack(id, fallbacks)};}`;
}

async function embedFont(url: string, signal?: AbortSignal): Promise<string> {
  const controller = new AbortController();
  const abort = () => controller.abort(signal?.reason);
  signal?.throwIfAborted();
  signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(() => controller.abort(new Error("Font export timed out")), 30_000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Cannot embed body font (${response.status})`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    signal?.throwIfAborted();
    // Validate the pinned asset instead of exporting a server's HTML error page.
    if (bytes.length < 4 || String.fromCharCode(...bytes.subarray(0, 4)) !== "wOF2") throw new Error("Invalid body font asset");
    const chunks: string[] = [];
    for (let offset = 0; offset < bytes.length; offset += 32_768) {
      chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 32_768)));
    }
    return `data:font/woff2;base64,${btoa(chunks.join(""))}`;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
