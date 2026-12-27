import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { downloadDocument, immersiveEditor, switchMarkdownMode } from "./helpers/immersive";

const fontKey = "muleditor.documentFont.v1";
const picker = (page: Page) => page.getByRole("combobox", { name: /^(正文字体|Body font)$/ });
const sample = "聚珍字體測試 MWijl0123456789";

async function importDocument(page: Page, name: string, content: string) {
  await page.locator("#fileInput").setInputFiles({ name, mimeType: "text/plain", buffer: Buffer.from(content) });
  await expect(page.locator(".tabs .tab.active .tabName")).toHaveText(name);
}

async function selectFont(page: Page, id: "system" | "notoSans" | "notoSerif" | "wenkai" | "sotyr") {
  await picker(page).selectOption(id);
  await expect(page.locator(".appShell")).toHaveAttribute("data-document-font", id);
  await expect(picker(page)).toHaveAttribute("aria-busy", "false");
}

// fonts.check() alone also returns true for an unknown family. Require actual
// loaded FontFace objects and distinguish the rendered metrics from a fallback.
async function loadedBodyFont(page: Page, selector: string) {
  return page.locator(selector).evaluate(async (element, text) => {
    const computed = getComputedStyle(element);
    const family = computed.fontFamily.split(",")[0].trim().replace(/^["']|["']$/g, "");
    const faces = await document.fonts.load(`400 16px "${family}"`, text);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    context.font = `16px "${family}", sans-serif`;
    const selectedWidth = context.measureText(text).width;
    context.font = "16px sans-serif";
    return {
      family,
      loaded: faces.length > 0 && faces.every((face) => face.status === "loaded"),
      widthDifference: Math.abs(selectedWidth - context.measureText(text).width)
    };
  }, sample);
}

test("body fonts preserve Markdown, code fonts, undo and the saved preference across modes and reload", async ({ page }) => {
  const source = "# 字體切換\r\n\r\n字體切換保留原文。\r\n\r\n```text\r\nconst exact = 1;\r\n```\r\n";
  await page.goto("/");
  await importDocument(page, "fonts.md", source);
  const editor = immersiveEditor(page);
  const code = editor.locator("pre code");
  const before = await code.evaluate((element) => getComputedStyle(element).fontFamily);
  const toolbarFont = await page.locator(".toolbar").evaluate((element) => getComputedStyle(element).fontFamily);
  await selectFont(page, "wenkai");
  expect(await loadedBodyFont(page, ".immersiveDocument")).toMatchObject({ loaded: true });
  expect(await code.evaluate((element) => getComputedStyle(element).fontFamily)).toBe(before);
  expect(await page.locator(".toolbar").evaluate((element) => getComputedStyle(element).fontFamily)).toBe(toolbarFont);
  await expect(page.locator(".statusBar")).toContainText("已保存");
  expect((await downloadDocument(page)).toString("utf8")).toBe(source);
  await page.getByLabel("字体来源与许可", { exact: true }).click();
  const licenses = page.getByRole("textbox", { name: "字体版权与完整许可（可选择复制）" });
  await expect(licenses).toBeVisible();
  await expect(licenses).toHaveAttribute("readonly", "");
  await expect(licenses).toHaveValue(/The Klee Project Authors[\s\S]*Cormorant Project Authors/);
  await licenses.press("Escape");
  await expect(licenses).toBeHidden();

  const paragraph = editor.locator("p").filter({ hasText: /^字體切換保留原文。$/ });
  await paragraph.click();
  await page.keyboard.press("End");
  await page.keyboard.insertText(" 已編輯。");
  await expect(page.locator(".statusBar")).toContainText("已修改");
  await selectFont(page, "sotyr");
  await expect(editor).toContainText("字體切換保留原文。 已編輯。");
  await page.locator(".formatNavLine").getByRole("button", { name: "撤销", exact: true }).click();
  await expect(paragraph).toBeVisible();
  await expect(page.locator(".statusBar")).toContainText("已保存");
  expect((await downloadDocument(page)).toString("utf8")).toBe(source);

  await switchMarkdownMode(page, "source");
  const lines = page.locator(".monaco-editor:visible .view-lines").first();
  await expect(lines).toBeVisible();
  const sourceFont = await lines.evaluate((element) => getComputedStyle(element).fontFamily);
  await selectFont(page, "wenkai");
  expect(await lines.evaluate((element) => getComputedStyle(element).fontFamily)).toBe(sourceFont);
  expect(sourceFont).not.toContain("MulEditor");
  await switchMarkdownMode(page, "immersive");
  const previewFont = await loadedBodyFont(page, ".immersiveDocument");
  expect(previewFont.loaded).toBe(true);
  expect(previewFont.family).toContain("MulEditor");
  expect((await downloadDocument(page)).toString("utf8")).toBe(source);
  await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), fontKey)).toBe("wenkai");
  await page.reload();
  await expect(picker(page)).toHaveValue("wenkai");
  await expect(picker(page)).toHaveAttribute("aria-busy", "false");
  await importDocument(page, "fonts-after-reload.md", source);
  expect(await loadedBodyFont(page, ".immersiveDocument")).toMatchObject({ loaded: true, family: previewFont.family });

  await importDocument(page, "structured.json", '{ "font": "unchanged" }\n');
  await expect(picker(page)).toBeDisabled();
  await expect(picker(page)).toHaveValue("wenkai");
  expect((await downloadDocument(page, "export")).toString("utf8")).toBe('{"font":"unchanged"}');
});

for (const font of ["wenkai", "sotyr", "notoSans", "notoSerif"] as const) {
  test(`${font} embeds real body fonts in the downloaded offline HTML alongside diagrams, formulas and images`, async ({ page, context }) => {
    await page.goto("/");
    const fixtureDir = path.resolve("tests/fixtures/markdown");
    await page.locator("#fileInput").setInputFiles([
      path.join(fixtureDir, "rendering.md"), path.join(fixtureDir, "图片.png")
    ]);
    await selectFont(page, font);
    const editor = immersiveEditor(page);
    await expect(editor.locator(".mermaidDiagram svg")).toHaveCount(1);
    const liveFont = await loadedBodyFont(page, ".immersiveDocument");
    expect(liveFont.loaded).toBe(true);
    expect(liveFont.family).toContain("MulEditor");
    expect(liveFont.widthDifference).toBeGreaterThan(0.1);
    const html = (await downloadDocument(page, "export")).toString("utf8");
    expect(html).toContain(liveFont.family);
    expect(html).toContain("SIL OPEN FONT LICENSE");
    expect(html).toMatch(/data:font\/woff2;base64,/);

    await context.setOffline(true);
    const standalone = await context.newPage();
    try {
      await standalone.route("**/*", (route) => route.abort());
      await standalone.setContent(html);
      const exportedFont = await loadedBodyFont(standalone, ".markdownBody");
      expect(exportedFont).toEqual(liveFont);
      await expect(standalone.locator(".mermaidDiagram svg")).toHaveCount(1);
      await expect(standalone.locator(".katex")).toHaveCount(3);
      await expect(standalone.getByRole("img", { name: "本地图片", exact: true })).toHaveJSProperty("naturalWidth", 1);
      expect(await standalone.evaluate(async () => {
        const faces = await document.fonts.load("16px KaTeX_Main");
        return faces.length > 0 && faces.every((face) => face.status === "loaded");
      })).toBe(true);
      expect(await standalone.locator("pre code").first().evaluate((element) => getComputedStyle(element).fontFamily)).not.toContain("MulEditor");
      if (font === "wenkai") {
        expect(await standalone.evaluate(async (family) => {
          const faces = await document.fonts.load(`650 28px "${family}"`, "標題");
          return faces.length > 0 && faces.every((face) => face.status === "loaded");
        }, liveFont.family)).toBe(true);
      }
    } finally {
      await standalone.close();
      await context.setOffline(false);
    }
  });
}

test("invalid font preferences recover and failed font requests keep editing usable with an explicit fallback", async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, "unknown-font"), fontKey);
  await page.goto("/");
  await expect(picker(page)).toHaveValue("system");
  await importDocument(page, "font-recovery.md", "# Font recovery\n\nUnchanged bytes.\n");
  await page.route("**/*.woff2", (route) => route.abort());
  await picker(page).selectOption("wenkai");
  await expect(page.locator(".statusFontFeedback[role=alert]")).toContainText("字体加载失败");
  await expect(picker(page)).toHaveAttribute("aria-busy", "false");
  await expect(picker(page)).toHaveValue("system");
  await expect(page.locator(".appShell")).toHaveAttribute("data-document-font", "system");
  await expect(page.locator(".statusBar")).toContainText("已保存");
  expect((await downloadDocument(page)).toString("utf8")).toBe("# Font recovery\n\nUnchanged bytes.\n");
  await page.unroute("**/*.woff2");
  await selectFont(page, "wenkai");
  await expect(page.locator(".statusFontFeedback[role=alert]")).toHaveCount(0);
  expect(await loadedBodyFont(page, ".immersiveDocument")).toMatchObject({ loaded: true });
});

test("a pending font blocks export and a cancelled selection cannot replace the applied font when loading finishes", async ({ page }) => {
  await page.goto("/");
  await importDocument(page, "pending-font.md", "# Pending font\n\nKeep the original document.\n");
  let releaseFonts!: () => void;
  const gate = new Promise<void>((resolve) => { releaseFonts = resolve; });
  let heldRequests = 0;
  const downloads: string[] = [];
  page.on("download", (download) => downloads.push(download.suggestedFilename()));
  await page.route("**/*.woff2", async (route) => {
    heldRequests++;
    await gate;
    await route.continue();
  });

  try {
    await picker(page).selectOption("wenkai");
    await expect.poll(() => heldRequests).toBeGreaterThan(0);
    await expect(picker(page)).toHaveValue("wenkai");
    await expect(picker(page)).toHaveAttribute("aria-busy", "true");
    await expect(page.locator(".appShell")).toHaveAttribute("data-document-font", "system");
    await page.getByRole("button", { name: /^(导出|Export)$/ }).click();
    await expect(page.locator(".statusMessage")).toContainText(/字体.*加载|加载.*字体/);
    expect(downloads).toEqual([]);

    await selectFont(page, "system");
    await expect(picker(page)).toHaveValue("system");
    await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), fontKey)).toBe("system");
    releaseFonts();
    // A successful response alone does not prove that the font decoded. Wait
    // until the real FontFace instances have loaded before checking the race.
    await expect.poll(() => page.evaluate(() => {
      const faces = Array.from(document.fonts).filter((face) => face.family.replace(/^["']|["']$/g, "") === "MulEditor WenKai");
      return faces.length > 0 && faces.every((face) => face.status === "loaded");
    })).toBe(true);
    await expect(page.locator(".appShell")).toHaveAttribute("data-document-font", "system");
    await expect(picker(page)).toHaveValue("system");
    await expect(picker(page)).toHaveAttribute("aria-busy", "false");
    expect(await page.evaluate((key) => localStorage.getItem(key), fontKey)).toBe("system");
    expect(downloads).toEqual([]);
    await expect(page.locator(".statusBar")).toContainText("已保存");
  } finally {
    releaseFonts();
    await page.unroute("**/*.woff2");
  }
});

test("retired local fonts recover to system and rare characters carry the right offline faces", async ({ page, context }) => {
  await page.addInitScript((key) => { if (location.protocol !== "about:") localStorage.setItem(key, "fz-juzhen"); }, fontKey);
  await page.goto("/");
  await expect(picker(page)).toHaveValue("system");
  await expect(picker(page).locator("option")).toHaveCount(5);
  await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), fontKey)).toBe("system");
  const source = "# 字符覆盖\n\n𮥠 𲎭 ⟹ 🜁 ♜ 🧭\n";
  await importDocument(page, "coverage.md", source);
  await selectFont(page, "notoSans");
  const html = (await downloadDocument(page, "export")).toString("utf8");
  expect(html).not.toContain("MulEditor WenKai");
  expect(html).not.toContain("MulEditor Serif");
  expect(html).toContain("Fitzgerald P. Köeingsegg");
  expect(html).toContain("KaTeX_Main");
  expect(html).toContain("Copyright 2013 Google LLC");
  await context.setOffline(true);
  const standalone = await context.newPage();
  try {
    await standalone.setContent(html);
    const actual = await standalone.evaluate(async () => Promise.all([
      ["Han 1", "𮥠"], ["Han 2", "𲎭"], ["Math", "⟹"], ["Symbols", "🜁"], ["Symbols 2", "♜"], ["Emoji", "🧭"]
    ].map(async ([family, char]) => {
      const fonts = await document.fonts.load(`16px "MulEditor ${family} Fallback"`, char);
      return fonts.length === 1 && fonts[0].status === "loaded";
    })));
    expect(actual).toEqual([true, true, true, true, true, true]);
    await expect(standalone.locator("article p")).toContainText("𮥠 𲎭 ⟹ 🜁 ♜ 🧭");
  } finally {
    await standalone.close();
    await context.setOffline(false);
  }
});
