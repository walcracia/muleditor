import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { mockDesktopFiles } from "./helpers/desktopBridge";
import { immersiveEditor } from "./helpers/immersive";

const doc = (name: string, text: string) => ({ name, mimeType: "text/markdown", buffer: Buffer.from(text) });
const active = (page: Page) => page.locator(".tab.active .tabName");
const tabs = (page: Page) => page.locator(".tabs .tab");

async function downloadWithKey(page: Page, key: string) {
  const pending = page.waitForEvent("download");
  await page.keyboard.press(key);
  const download = await pending;
  return readFileSync((await download.path())!);
}

test("the shortcut reference is searchable, grouped, bilingual and modal", async ({ page }) => {
  await page.setViewportSize({ width: 1040, height: 680 });
  await page.goto("/");
  await expect(immersiveEditor(page)).toBeVisible();
  const originalTitle = await active(page).textContent();
  await page.keyboard.press("Control+Shift+/");
  const dialog = page.getByRole("dialog");
  const search = dialog.getByRole("textbox", { name: "搜索操作或按键" });
  await expect(search).toBeFocused();
  const rows = dialog.locator(".shortcutRow dt");
  await expect(rows).toHaveCount(33);
  await search.fill("ctrl+s");
  await expect(rows).toHaveText(["保存"]);
  await search.fill("Ctrl+Shift");
  await expect(rows).toContainText(["另存为", "导出", "上一个标签"]);
  await search.fill("line");
  await dialog.getByRole("combobox").selectOption("source");
  await expect(rows).toHaveText(["跳转到行", "切换行注释（支持的语言）"]);
  await search.fill("保存");
  await dialog.getByRole("button", { name: "查看全部快捷键" }).click();
  await expect(rows).toHaveCount(33);
  await expect(search).toBeFocused();
  await page.keyboard.press("Control+n");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(active(page)).toHaveText(originalTitle!);
  await page.keyboard.press("Control+,");
  await dialog.getByRole("radio", { name: "夜间" }).check();
  await dialog.getByRole("tab", { name: "工作台" }).click();
  await dialog.getByRole("radio", { name: "English" }).check();
  await dialog.getByRole("tab", { name: "Shortcuts" }).click();
  await dialog.getByRole("textbox", { name: "Search actions or keys" }).fill("Ctrl+F");
  await expect(rows).toHaveText(["Find in document"]);
  expect(await dialog.locator(".shortcutResults").evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
});

test("keyboard view toggles and zoom share button state and persistence", async ({ page }) => {
  await page.goto("/");
  await expect(immersiveEditor(page)).toBeVisible();
  for (const [i, id] of ["workspace", "problems", "outline"].entries()) {
    const toggle = page.locator('button[aria-controls="' + id + 'Panel"]');
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Control+Shift+" + (i + 1));
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  }
  const zoom = page.locator(".statusZoomReset");
  for (const [key, amount] of [["Control+=", 110], ["Control+Shift+=", 120], ["Control+-", 110], ["Control+0", 100]] as const) {
    await page.keyboard.press(key);
    await expect(zoom).toHaveText(amount + "%");
  }
  await page.reload();
  await expect(page.locator('.layoutToolbarGroup [aria-expanded="false"]')).toHaveCount(3);
  await expect(active(page)).not.toContainText("*");
});

test("tab shortcuts wrap, ignore composition and repeat, confirm dirty closes and protect the last tab", async ({ page }) => {
  await page.goto("/");
  await page.locator("#fileInput").setInputFiles([doc("one.md", "# One"), doc("two.md", "# Two")]);
  await expect(active(page)).toHaveText("two.md");
  await page.keyboard.press("Control+Tab");
  await expect(active(page)).toHaveText("one.md");
  await page.keyboard.press("Control+Shift+Tab");
  await expect(active(page)).toHaveText("two.md");
  await page.keyboard.press("Alt+PageUp");
  await expect(active(page)).toHaveText("one.md");
  await page.keyboard.press("Alt+PageDown");
  await expect(active(page)).toHaveText("two.md");
  await immersiveEditor(page).evaluate((target) => {
    for (const extra of [{ isComposing: true }, { repeat: true }, { altKey: true }]) {
      target.dispatchEvent(new KeyboardEvent("keydown", { key: "n", ctrlKey: true, bubbles: true, cancelable: true, ...extra }));
    }
  });
  await expect(tabs(page)).toHaveCount(2);
  await page.keyboard.press("Control+n");
  await expect(immersiveEditor(page)).toBeFocused();
  await page.keyboard.insertText("保留草稿");
  await expect(tabs(page)).toHaveCount(3);
  await page.keyboard.press("Control+w");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "取消" })).toBeFocused();
  await page.keyboard.press("Control+n");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(immersiveEditor(page)).toContainText("保留草稿");
  await expect(tabs(page)).toHaveCount(3);
  await page.keyboard.press("Alt+w");
  await dialog.getByRole("button", { name: "放弃并关闭" }).click();
  await expect(active(page)).toHaveText("two.md");
  await expect(immersiveEditor(page)).toBeFocused();
  await page.keyboard.press("Control+w");
  await expect(active(page)).toHaveText("one.md");
  await page.keyboard.press("Alt+w");
  await expect(tabs(page)).toHaveCount(1);
});

test("open, find, save and export work without putting highlights into document bytes", async ({ page }) => {
  const sample = doc("forest.md", "# 山路\r\n\r\n松**林** (East)\r\n\r\n| 地点 |\r\n| --- |\r\n| 松林 |\r\n");
  await page.goto("/");
  await expect(immersiveEditor(page)).toBeVisible();
  const open = page.waitForEvent("filechooser");
  await page.keyboard.press("Control+o");
  await (await open).setFiles(sample);
  await expect(active(page)).toHaveText(sample.name);
  await page.keyboard.press("Control+f");
  const find = page.getByRole("textbox", { name: "在正文中查找" });
  await expect(find).toBeFocused();
  const count = page.getByRole("search", { name: "在正文中查找" }).getByRole("status");
  await find.fill("(");
  await expect(count).toHaveText("1 / 1");
  await find.fill("松林");
  await expect(count).toHaveText("1 / 2");
  await find.press("Shift+Enter");
  await expect(count).toHaveText("2 / 2");
  await expect(immersiveEditor(page).locator("td .findCurrent")).toHaveText("松林");
  await find.press("Enter");
  await expect(count).toHaveText("1 / 2");
  await find.press("Escape");
  await expect(find).toBeHidden();
  await expect(page.locator(".findMatch")).toHaveCount(0);
  await expect(immersiveEditor(page)).toBeFocused();
  await page.keyboard.press("Control+f");
  await expect(find).toHaveValue("松林");
  await immersiveEditor(page).locator("h1").click();
  await expect(page.locator(".findCurrent").first()).toBeVisible();
  expect(await downloadWithKey(page, "Control+s")).toEqual(sample.buffer);
  expect(await downloadWithKey(page, "Control+Shift+s")).toEqual(sample.buffer);
  const exported = (await downloadWithKey(page, "Control+Shift+e")).toString("utf8");
  expect(exported).toContain("<table");
  expect(exported).not.toMatch(/findCurrent|findMatch|immersiveFind/);
  await expect(active(page)).toHaveText("forest.md");
});

test("Markdown mode toggles hand find to Monaco and clear the immersive search", async ({ page }) => {
  const sample = doc("modes.md", "# 山路\n\n松林晨雾。\n");
  await page.goto("/");
  await page.locator("#fileInput").setInputFiles(sample);
  await expect(active(page)).toHaveText(sample.name);
  await page.keyboard.press("Control+f");
  await page.getByRole("textbox", { name: "在正文中查找" }).fill("松林");
  await immersiveEditor(page).locator("p").click();
  await page.keyboard.press("Control+e");
  await expect(page.locator(".immersiveFind")).toHaveCount(0);
  const monaco = page.locator(".monaco-editor:visible").first();
  await expect(monaco.getByRole("textbox").first()).toBeFocused({ timeout: 30_000 });
  await page.keyboard.press("Control+f");
  const widget = monaco.locator(".find-widget.visible");
  await expect(widget).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(widget).toBeHidden();
  await page.keyboard.press("Alt+m");
  await expect(immersiveEditor(page)).toBeVisible();
  await expect(page.locator(".findMatch")).toHaveCount(0);
  expect(await downloadWithKey(page, "Control+s")).toEqual(sample.buffer);
});

test("desktop shortcuts retain newer edits after an in-flight save and a duplicate open", async ({ page }) => {
  const path = "C:\\Fixtures\\first.md";
  const copy = "C:\\Fixtures\\copy.md";
  const content = "# Title\n\nInitial text.\n";
  const bridge = await mockDesktopFiles(page, {
    files: { [path]: content }, startupFiles: [{ path, name: "first.md", content }],
    dialogPaths: [copy], savePaths: [copy], deferWrites: true
  });
  await page.goto("/");
  const editor = immersiveEditor(page);
  await editor.getByText("Initial text.", { exact: true }).click();
  await page.keyboard.press("End");
  await page.keyboard.insertText(" one");
  await page.keyboard.press("Control+Shift+s");
  await expect.poll(() => bridge.writes.length).toBe(1);
  expect(bridge.writes[0]).toEqual({ path: copy, content: expect.stringContaining("Initial text. one") });
  await page.keyboard.insertText(" two");
  bridge.releaseWrites();
  await expect(active(page)).toHaveText("copy.md*");
  await page.keyboard.press("Control+o");
  await expect.poll(() => bridge.reads).toContain(copy);
  await expect(active(page)).toHaveText("copy.md*");
  await expect(editor).toContainText("Initial text. one two");
  await page.keyboard.press("Control+s");
  await expect(active(page)).toHaveText("copy.md");
  expect(bridge.writes[1]).toEqual({ path: copy, content: expect.stringContaining("Initial text. one two") });
  await expect(tabs(page)).toHaveCount(1);
});
