import { expect, test, type Page } from "@playwright/test";
import { downloadDocument, immersiveEditor, switchMarkdownMode } from "./helpers/immersive";

const settings = (page: Page) => page.getByRole("dialog");
const gear = (page: Page) => page.locator(".toolbar .settingsTrigger");
const shell = (page: Page) => page.locator(".appShell");
const sample = "# 山中手记\r\n\r\n雨停了。\r\n\r\n> 松林间有风。\r\n";

async function openSample(page: Page) {
  await page.goto("/");
  await page.locator("#fileInput").setInputFiles({ name: "sample.md", mimeType: "text/plain", buffer: Buffer.from(sample) });
  await expect(immersiveEditor(page)).toContainText("雨停了");
}

test("reading settings affect the live document and offline HTML while preserving source, focus and undo", async ({ page, context }) => {
  await openSample(page);
  const editor = immersiveEditor(page);
  const dialog = settings(page);
  const before = await editor.locator("p").first().textContent();
  await editor.locator("p").first().click();
  await page.keyboard.press("Control+,");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("radio", { name: "夜间" }).check();
  await dialog.getByRole("radio", { name: "宽松" }).check();
  await dialog.getByRole("radio", { name: "标准" }).check();
  await dialog.getByRole("slider", { name: "正文字号" }).press("ArrowRight");
  await dialog.getByRole("combobox", { name: "正文字体" }).selectOption("wenkai");
  await expect(dialog.locator("select")).toHaveAttribute("aria-busy", "false");
  await expect(shell(page)).toHaveAttribute("data-document-font", "wenkai");
  await expect(dialog.locator(".typePreview")).toHaveCSS("font-size", "17px");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(editor).toBeFocused();
  await expect(editor).toHaveCSS("max-width", "840px");
  await expect(editor).toHaveCSS("line-height", "34px");
  await expect(page.locator(".statusFont select")).toHaveValue("wenkai");
  await expect(page.locator(".statusBar")).toContainText("已保存");
  expect((await downloadDocument(page)).toString("utf8")).toBe(sample);
  const html = (await downloadDocument(page, "export")).toString("utf8");
  const output = await context.newPage();
  await output.route("**/*", (route) => route.abort());
  await output.setContent(html);
  await expect(output.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(output.locator("article")).toHaveCSS("font-size", "17px");
  await expect(output.locator("article")).toHaveCSS("line-height", "34px");
  await expect(output.locator("article")).toHaveCSS("color", await editor.evaluate((e) => getComputedStyle(e).color));
  await output.close();
  await editor.locator("p").first().click();
  await page.keyboard.press("End");
  await page.keyboard.insertText("云散了。");
  await gear(page).click();
  await dialog.getByRole("radio", { name: "铺满" }).check();
  await dialog.getByRole("button", { name: "关闭设置" }).click();
  await expect(gear(page)).toBeFocused();
  await expect(editor).toHaveCSS("max-width", "none");
  await editor.locator("p").first().click();
  await page.keyboard.press("Control+z");
  await expect(editor.locator("p").first()).toHaveText(before!);
  expect((await downloadDocument(page)).toString("utf8")).toBe(sample);
});

test("system appearance, local panel choices, zoom and language survive a restart and reset per page", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await gear(page).click();
  const dialog = settings(page);
  const nav = dialog.getByRole("tab", { name: "阅读排版" });
  await expect(nav).toBeFocused();
  await dialog.getByRole("radio", { name: "跟随系统" }).check();
  await expect(shell(page)).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(shell(page)).toHaveAttribute("data-theme", "light");
  await nav.press("End");
  await expect(dialog.getByRole("tab", { name: "字体许可" })).toBeFocused();
  await expect(dialog.getByRole("textbox")).toHaveValue(/SIL OPEN FONT LICENSE/i);
  await page.keyboard.press("ArrowUp");
  await dialog.getByRole("switch", { name: "工作区" }).uncheck();
  await dialog.getByRole("switch", { name: "问题" }).uncheck();
  await dialog.getByRole("combobox", { name: "文档缩放" }).selectOption("120");
  await dialog.getByRole("radio", { name: "English" }).check();
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(shell(page)).toHaveAttribute("lang", "en");
  await expect(shell(page)).toHaveAttribute("data-theme", "light");
  await expect(page.locator(".workbench")).toHaveClass(/workspaceClosed/);
  await expect(shell(page)).toHaveClass(/problemsClosed/);
  await expect(page.locator(".statusZoomReset")).toHaveText("120%");
  for (const width of [1040, 1210, 1340, 1440, 1600]) {
    await page.setViewportSize({ width, height: 680 });
    await expect(gear(page)).toBeInViewport({ ratio: 1 });
    expect(await page.locator(".toolbar").evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  }
  await gear(page).click();
  await dialog.getByRole("button", { name: "Reset this page" }).click();
  await expect(shell(page)).toHaveAttribute("data-theme", "paper");
  await expect(page.locator(".statusZoomReset")).toHaveText("120%");
  await dialog.getByRole("tab", { name: "Workspace" }).click();
  await dialog.getByRole("button", { name: "Reset this page" }).click();
  await expect(shell(page)).toHaveAttribute("lang", "zh-CN");
  await expect(page.locator(".statusZoomReset")).toHaveText("100%");
  await expect(shell(page)).not.toHaveClass(/problemsClosed/);
  await expect(page.locator(".workbench")).not.toHaveClass(/workspaceClosed/);
});

test("source controls change Monaco and both sides of read-only comparison without editing Markdown", async ({ page }) => {
  await openSample(page);
  await switchMarkdownMode(page, "source");
  const lines = page.locator(".monaco-editor:visible .view-lines").first();
  await expect(lines).toBeVisible();
  await lines.click({ position: { x: 15, y: 8 } });
  await page.keyboard.press("Control+,");
  const dialog = settings(page);
  await dialog.getByRole("radio", { name: "夜间" }).check();
  await dialog.getByRole("tab", { name: "源码编辑" }).click();
  await dialog.getByRole("slider", { name: "源码字号" }).press("ArrowRight");
  for (const name of ["显示行号", "显示缩略图", "自动换行"]) await dialog.getByRole("switch", { name }).uncheck();
  await page.keyboard.press("Escape");
  await expect(lines).toHaveCSS("font-size", "14px");
  await expect(page.locator(".monaco-editor.vs-dark:visible").first()).toBeVisible();
  await expect(page.locator(".monaco-editor .line-numbers:visible")).toHaveCount(0);
  await expect(page.locator(".monaco-editor .minimap:visible")).toHaveCount(0);
  await page.getByRole("button", { name: "对比", exact: true }).click();
  const diff = page.locator(".diffShell .monaco-editor .view-lines");
  await expect(diff).toHaveCount(2);
  for (const line of await diff.all()) await expect(line).toHaveCSS("font-size", "14px");
  await expect(page.locator(".statusBar")).toContainText("已保存");
  expect((await downloadDocument(page)).toString("utf8")).toBe(sample);
});
