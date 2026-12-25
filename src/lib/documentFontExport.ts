import wenkaiLicense from "../assets/fonts/wenkai/OFL.txt?raw";
import sotyrLicense from "../assets/fonts/sotyr/OFL.txt?raw";
import cormorantLicense from "../assets/fonts/sotyr/Cormorant-OFL.txt?raw";
import { documentFontStack, isLocalDocumentFont, type DocumentFontId } from "./documentFont";
import { bundledDocumentFonts } from "./documentFontAssets";

export async function getDocumentFontExportStyles(id: DocumentFontId, signal?: AbortSignal): Promise<string> {
  signal?.throwIfAborted();
  if (isLocalDocumentFont(id)) throw new Error("Select a bundled body font before exporting HTML.");
  const selected = id === "wenkai"
    ? { ...bundledDocumentFonts.wenkai, license: wenkaiLicense }
    : id === "sotyr"
      ? { ...bundledDocumentFonts.sotyr, license: `${sotyrLicense}\n\n${cormorantLicense}` }
      : undefined;
  const faces: string[] = [];
  if (selected) {
    for (const face of selected.faces) {
      const data = await embedFont(face.url, signal);
      faces.push(`@font-face{font-family:"${selected.family}";font-weight:${face.weight};src:url("${data}") format("woff2");font-display:swap;}`);
    }
    // Keep the font copyright and complete OFL in every redistributed document.
    // Escape HTML/style terminators even though these are pinned repository files.
    faces.unshift(`/* ${selected.license.replace(/\*\//g, "* /").replace(/</g, "\\3c ")} */`);
  }
  return `${faces.join("\n")}\n:root{--document-font-family:${documentFontStack(id)};}`;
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
