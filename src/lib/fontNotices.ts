import credits from "../assets/fonts/credits.json";
import type { BundledFont } from "./documentFontAssets";

const licenses = import.meta.glob<string>("../assets/fonts/*/*.txt", {
  eager: true, query: "?raw", import: "default"
});

// The app and portable README show all credits. HTML always contains KaTeX,
// plus the selected body face and any supplementary fonts it actually needs.
export function fontNotices(keys?: BundledFont[]): string {
  const included = new Set<string>(["katex", ...keys ?? []]);
  return credits.filter((entry) => !keys || entry.ids.some((id) => included.has(id))).map((entry) => {
    const texts = entry.licenses.map((name) => {
      const license = licenses["../assets/fonts/" + name];
      if (!license) throw new Error("Missing font license: " + name);
      return license;
    });
    return [entry.credit, ...texts].join("\n\n");
  }).join("\n\n");
}
