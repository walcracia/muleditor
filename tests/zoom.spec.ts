import { expect, test, type Locator, type Page } from "@playwright/test";
import { mockDesktopFiles } from "./helpers/desktopBridge";
import { downloadDocument, immersiveEditor, switchMarkdownMode } from "./helpers/immersive";

const zoomKey = "muleditor.zoom.v1";
const zoomIn = (page: Page) => page.getByRole("button", { name: /^(放大|Zoom in)$/ });
const zoomOut = (page: Page) => page.getByRole("button", { name: /^(缩小|Zoom out)$/ });
const resetZoom = (page: Page) => page.getByRole("button", { name: /^(重置缩放|Reset zoom)$/ });

async function bounds(locator: Locator) {
  const value = await locator.boundingBox();
  if (!value) throw new Error("Expected a visible zoom target");
  return value;
}

async function controlWheel(page: Page, target: Locator, deltaY: number) {
  await target.hover();
  await page.keyboard.down("Control");
  try { await page.mouse.wheel(0, deltaY); }
  finally { await page.keyboard.up("Control"); }
}

async function importDocument(page: Page, name: string, content: string) {
  await page.locator("#fileInput").setInputFiles({ name, mimeType: "text/plain", buffer: Buffer.from(content) });
  await expect(page.locator(".tabs .tab.active .tabName")).toHaveText(name);
}

async function expectFont(lines: Locator, fontSize: number, lineHeight: number) {
  await expect.poll(() => lines.evaluate((element) => parseFloat(getComputedStyle(element).fontSize))).toBeCloseTo(fontSize, 1);
  // Monaco rounds its configured line height to a physical CSS pixel.
  expect(await lines.evaluate((element) => parseFloat(getComputedStyle(element).lineHeight))).toBeCloseTo(Math.round(lineHeight), 0);
}

test("Ctrl+wheel scales rendered content once while ordinary wheel scrolls and exports stay unscaled", async ({ page, context }) => {
  const source = "# Zoom document\n\nZoom target paragraph.\n\n" +
    Array.from({ length: 45 }, (_, index) => `Paragraph ${index + 1}: keep the original Markdown bytes.\n\n`).join("");
  await page.goto("/");
  await importDocument(page, "zoom.md", source);
  const heading = immersiveEditor(page).getByRole("heading", { name: "Zoom document", exact: true });
  const original = await bounds(heading);
  const toolbarHeight = (await bounds(page.locator(".toolbar"))).height;
  const browserScale = await page.evaluate(() => ({ dpr: devicePixelRatio, scale: visualViewport?.scale }));
  await expect(resetZoom(page)).toHaveText("100%");

  await controlWheel(page, heading, -100);
  await expect(resetZoom(page)).toHaveText("110%");
  await expect.poll(async () => (await bounds(heading)).height).toBeGreaterThan(original.height * 1.08);
  expect((await bounds(heading)).height).toBeLessThan(original.height * 1.12);
  expect((await bounds(page.locator(".toolbar"))).height).toBe(toolbarHeight);
  expect(await page.evaluate(() => ({ dpr: devicePixelRatio, scale: visualViewport?.scale }))).toEqual(browserScale);
  const shell = page.locator(".immersiveEditorShell:visible");
  await shell.hover();
  await page.mouse.wheel(0, 500);
  await expect.poll(() => shell.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expect(resetZoom(page)).toHaveText("110%");
  await expect(page.locator(".tabs .tab.active .tabName")).toHaveText("zoom.md");
  expect((await downloadDocument(page)).toString("utf8")).toBe(source);

  const html = (await downloadDocument(page, "export")).toString("utf8");
  await expect(page.locator(".statusMessage")).toContainText("zoom.html");
  const standalone = await context.newPage();
  await standalone.route("**/*", (route) => route.abort());
  await standalone.setContent(html);
  const exportedHeading = standalone.locator("h1#zoom-document");
  await expect(exportedHeading).toBeVisible();
  await expect(exportedHeading).toContainText("Zoom document");
  expect((await bounds(exportedHeading)).height).toBeCloseTo(original.height, 0);
  expect(await standalone.locator("html, body, article").evaluateAll((elements) => elements.every((element) =>
    !((element as HTMLElement).style.zoom) && ["1", "normal"].includes(getComputedStyle(element).zoom)))).toBe(true);
  await standalone.close();

  const paragraph = immersiveEditor(page).locator("p").filter({ hasText: /^Zoom target paragraph\.$/ });
  await paragraph.click();
  await page.keyboard.press("End");
  await page.keyboard.insertText(" Edited while zoomed.");
  await expect(page.locator(".statusBar")).toContainText("已修改");
  const editedParagraph = immersiveEditor(page).locator("p").filter({ hasText: /^Zoom target paragraph\. Edited while zoomed\.$/ });
  await controlWheel(page, editedParagraph, 100);
  await expect(resetZoom(page)).toHaveText("100%");
  await expect(editedParagraph).toBeVisible();
  await expect(page.locator(".statusBar")).toContainText("已修改");
  await page.locator(".formatNavLine").getByRole("button", { name: "撤销", exact: true }).click();
  await expect(paragraph).toBeVisible();
  await expect(page.locator(".statusBar")).toContainText("已保存");
  expect((await downloadDocument(page)).toString("utf8")).toBe(source);
});

test("zoom buttons clamp at 50–200%, reset, and persist across reload without changing source", async ({ page }) => {
  await page.goto("/");
  await importDocument(page, "limits.md", "# Limits\n\nUnchanged source.\n");
  const browserScale = await page.evaluate(() => devicePixelRatio);
  for (let index = 0; index < 10; index++) await zoomIn(page).click();
  await expect(resetZoom(page)).toHaveText("200%");
  await expect(zoomIn(page)).toBeDisabled();
  await controlWheel(page, page.locator(".toolbar"), -100);
  await expect(resetZoom(page)).toHaveText("200%");
  expect(await page.evaluate(() => devicePixelRatio)).toBe(browserScale);
  await resetZoom(page).click();
  await expect(resetZoom(page)).toHaveText("100%");
  for (let index = 0; index < 5; index++) await zoomOut(page).click();
  await expect(resetZoom(page)).toHaveText("50%");
  await expect(zoomOut(page)).toBeDisabled();
  await controlWheel(page, page.locator(".toolbar"), 100);
  await expect(resetZoom(page)).toHaveText("50%");
  expect(await page.evaluate(() => devicePixelRatio)).toBe(browserScale);
  await resetZoom(page).click();
  for (let index = 0; index < 3; index++) await zoomIn(page).click();
  await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), zoomKey)).toBe("130");
  await page.reload();
  await expect(resetZoom(page)).toHaveText("130%");
  const source = "# After reload\n\nStill an ordinary Markdown document.\n";
  await importDocument(page, "after-reload.md", source);
  await expect(resetZoom(page)).toHaveText("130%");
  expect((await downloadDocument(page)).toString("utf8")).toBe(source);
  await resetZoom(page).click();
  await expect(resetZoom(page)).toHaveText("100%");
  await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), zoomKey)).toBe("100");
});

test("source, read-only Diff, and structured content share zoom across modes and files", async ({ page }) => {
  const source = "# Source zoom\n\nKeep **exact** Markdown.\n";
  await page.goto("/");
  await importDocument(page, "source.md", source);
  for (let index = 0; index < 3; index++) await zoomIn(page).click();
  await switchMarkdownMode(page, "source");
  const lines = page.locator(".monaco-editor:visible .view-lines").first();
  await expectFont(lines, 16.9, 27.3);
  await controlWheel(page, lines, -100);
  await expect(resetZoom(page)).toHaveText("140%");
  await expectFont(lines, 18.2, 29.4);
  await page.locator(".toolbar").getByRole("button", { name: /^(对比|Diff)$/, exact: true }).click();
  const diffLines = page.locator(".diffShell .monaco-editor .view-lines");
  await expect(diffLines).toHaveCount(2);
  for (const pane of await diffLines.all()) await expectFont(pane, 18.2, 29.4);
  await controlWheel(page, diffLines.last(), 100);
  await expect(resetZoom(page)).toHaveText("130%");
  for (const pane of await diffLines.all()) await expectFont(pane, 16.9, 27.3);
  await page.locator(".toolbar").getByRole("button", { name: /^(对比|Diff)$/, exact: true }).click();
  await switchMarkdownMode(page, "immersive");
  await expect(resetZoom(page)).toHaveText("130%");
  await expect(page.locator(".tabs .tab.active .tabName")).toHaveText("source.md");
  expect((await downloadDocument(page)).toString("utf8")).toBe(source);

  const json = '{ "name": "Structured zoom", "count": 2 }\n';
  await importDocument(page, "structured.json", json);
  await expect(resetZoom(page)).toHaveText("130%");
  const row = page.locator(".structuredPreviewContent .treeItem").first();
  await expect(row).toBeVisible();
  const before = await bounds(row);
  await zoomIn(page).click();
  await expect(resetZoom(page)).toHaveText("140%");
  await expect.poll(async () => (await bounds(row)).height).toBeGreaterThan(before.height * 1.05);
  expect((await downloadDocument(page)).toString("utf8")).toBe(json);
});

test("Ctrl+wheel inside HTML iframe zooms once while sandbox protection and source bytes remain intact", async ({ page }) => {
  const source = '<!doctype html><html><head><style>body{font:16px/1.5 sans-serif}h1{font-size:24px}</style></head>' +
    '<body><h1>Frame zoom</h1><p>HTML stays unchanged.</p><script>document.body.dataset.scriptRan="yes"</script></body></html>\n';
  await page.goto("/");
  await importDocument(page, "frame.html", source);
  const frameElement = page.locator(".htmlPreviewFrame");
  const frame = page.frameLocator(".htmlPreviewFrame");
  const heading = frame.getByRole("heading", { name: "Frame zoom", exact: true });
  await expect(heading).toBeVisible();
  await expect(frameElement).toHaveAttribute("sandbox", "allow-same-origin");
  const original = await bounds(heading);
  const toolbarHeight = (await bounds(page.locator(".toolbar"))).height;
  const browserScale = await page.evaluate(() => devicePixelRatio);
  await controlWheel(page, heading, -100);
  await expect(resetZoom(page)).toHaveText("110%");
  await expect.poll(async () => (await bounds(heading)).height).toBeGreaterThan(original.height * 1.08);
  expect((await bounds(heading)).height).toBeLessThan(original.height * 1.12);
  expect((await bounds(page.locator(".toolbar"))).height).toBe(toolbarHeight);
  expect(await page.evaluate(() => devicePixelRatio)).toBe(browserScale);
  await controlWheel(page, heading, 100);
  await expect(resetZoom(page)).toHaveText("100%");
  await heading.click();
  await page.keyboard.press("Control+=");
  await expect(resetZoom(page)).toHaveText("110%");
  await page.keyboard.press("Control+0");
  await expect(resetZoom(page)).toHaveText("100%");
  await expect(frame.locator("body")).not.toHaveAttribute("data-script-ran", "yes");
  await expect(frameElement).toHaveAttribute("srcdoc", source);
  await expect(page.locator(".tabs .tab.active .tabName")).toHaveText("frame.html");
  expect((await downloadDocument(page)).toString("utf8")).toBe(source);
  expect((await downloadDocument(page, "export")).toString("utf8")).toBe(source);
});

test("status shows the full file path once and keeps zoom controls, language feedback, and errors visible", async ({ page }, testInfo) => {
  const path = "C:\\Fixtures\\Project documents\\Design and handoff\\Portable editor requirements.md";
  const missingPath = "C:\\Fixtures\\missing.md";
  const source = "# Public layout fixture\n\nThe status bar identifies this document by its complete path.\n";
  await mockDesktopFiles(page, {
    files: { [path]: source },
    startupFiles: [{ path, name: "Portable editor requirements.md", content: source }]
  });
  await page.addInitScript((missing) => {
    localStorage.setItem("muleditor.recentFiles.v1", JSON.stringify([{ path: missing, name: "missing.md", openedAt: 1 }]));
  }, missingPath);
  await page.goto("/");
  const filePath = page.locator(".statusFilePath");
  await expect(filePath).toHaveText(path);
  await expect(filePath).toHaveAttribute("title", path);
  await expect(page.locator(".statusMessage")).toHaveCount(0);
  await expect(page.locator(".statusBar")).not.toContainText("已打开");
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.locator(".statusMessage")).toHaveCount(0);
  for (const [locale, width] of [["zh", 1600], ["en", 1040]] as const) {
    if (locale === "en") await page.locator(".toolbar").getByRole("button", { name: "EN", exact: true }).click();
    await page.setViewportSize({ width, height: width === 1040 ? 680 : 1000 });
    await expect(zoomIn(page)).toHaveAttribute("aria-label", locale === "zh" ? "放大" : "Zoom in");
    await expect(zoomOut(page)).toHaveAttribute("aria-label", locale === "zh" ? "缩小" : "Zoom out");
    await expect(resetZoom(page)).toHaveAttribute("aria-label", locale === "zh" ? "重置缩放" : "Reset zoom");
    for (const item of [filePath, page.locator(".statusZoom"), ...await page.locator(".statusFormat").all()]) {
      const box = await bounds(item);
      expect(box.width).toBeGreaterThan(0);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
    }
    await page.screenshot({ path: testInfo.outputPath(`zoom-status-${locale}-${width}.png`) });
  }
  await expect(page.locator(".statusMessage")).toContainText(/English|language/i);
  await page.locator(".toolbar").getByRole("button", { name: "Recent files", exact: true }).click();
  await page.getByRole("menuitem", { name: `Open missing.md: ${missingPath}`, exact: true }).click();
  await expect(page.locator(".statusMessage")).toContainText("Cannot open missing.md:");
  await expect(filePath).toHaveText(path);
});
