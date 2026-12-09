import { expect, test, type Page } from "@playwright/test";
import { mockDesktopFiles } from "./helpers/desktopBridge";
import { immersiveEditor } from "./helpers/immersive";

const projectPath = "C:\\Fixtures\\引用项目";
const indexPath = `${projectPath}\\docs\\guide\\deep\\index.md`;
const targetPath = `${projectPath}\\共享资料\\中文 目标.md`;
const relativeTarget = `../../../${encodeURIComponent("共享资料")}/${encodeURIComponent("中文 目标.md")}`;
const aliasTarget = `../../../${encodeURIComponent("共享资料")}/../${encodeURIComponent("共享资料")}/${encodeURIComponent("中文 目标.MD")}`;
const fragment = encodeURIComponent("目标章节");
const filler = Array.from({ length: 75 }, (_, index) => `Public fixture paragraph ${index + 1}.\n`).join("\n");
const targetSource = `# Target introduction\n\n${filler}\n## 目标章节\n\n目标正文。\n`;
const targetLine = targetSource.split("\n").indexOf("## 目标章节") + 1;
const indexSource = `# 引用索引\n\n索引草稿。\n\n[打开深层引用](${relativeTarget}#${fragment})\n\n[再次打开同一文档](${aliasTarget}#${fragment})\n\n[缺失锚点](${relativeTarget}#does-not-exist)\n`;

function activeName(page: Page) {
  return page.locator(".tabs .tab.active .tabName");
}

async function selectIndex(page: Page) {
  await page.locator(".tabs .tab").filter({ has: page.getByText("index.md", { exact: true }) }).click();
  await expect(activeName(page)).toHaveText("index.md");
}

async function follow(page: Page, label: string) {
  await immersiveEditor(page).getByRole("link", { name: label, exact: true }).click({ modifiers: ["Control"] });
}

test("Ctrl-click lazily opens a deep encoded local file and reveals its fragment without leaving immersive mode", async ({ page }) => {
  const bridge = await mockDesktopFiles(page, {
    files: { [indexPath]: indexSource, [targetPath]: targetSource },
    startupFiles: [{ path: indexPath, name: "index.md", content: indexSource }]
  });
  await page.goto("/");
  await expect(activeName(page)).toHaveText("index.md");
  await expect(page.locator(".tabs .tab")).toHaveCount(1);
  await follow(page, "打开深层引用");
  await expect(activeName(page)).toHaveText("中文 目标.md");
  await expect(page.locator(".statusFilePath")).toHaveText(targetPath);
  await expect(page.getByRole("button", { name: "沉浸模式", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(immersiveEditor(page).getByRole("heading", { name: "目标章节", exact: true })).toBeInViewport();
  await expect(immersiveEditor(page).getByRole("heading", { name: "Target introduction", exact: true })).not.toBeInViewport();
  expect(bridge.localReferenceReads[0]).toMatchObject({ sourcePath: indexPath, resolvedPath: targetPath });
  expect(bridge.localReferenceReads[0].target).toBe(`${relativeTarget}#${fragment}`);

  await selectIndex(page);
  await follow(page, "缺失锚点");
  await expect(activeName(page)).toHaveText("中文 目标.md");
  await expect(page.locator(".statusMessage")).toContainText("未找到锚点");
  await expect(page.locator(".statusMessage")).toContainText("does-not-exist");
  await expect(page.locator(".tabs .tab")).toHaveCount(2);
  expect(page.context().pages()).toHaveLength(1);
});

test("the reference chip opens an unopened target in source mode at the referenced heading", async ({ page }) => {
  await mockDesktopFiles(page, {
    files: { [indexPath]: indexSource, [targetPath]: targetSource },
    startupFiles: [{ path: indexPath, name: "index.md", content: indexSource }]
  });
  await page.goto("/");
  await expect(activeName(page)).toHaveText("index.md");
  await page.locator(".formatNavLine .references button.reference").first().click();
  await expect(activeName(page)).toHaveText("中文 目标.md");
  await expect(page.getByRole("button", { name: "源代码模式", exact: true })).toHaveAttribute("aria-pressed", "true");
  const editor = page.locator(".monaco-editor:visible").first();
  await expect(editor).toBeVisible();
  await expect(editor.locator(".line-numbers").filter({ hasText: new RegExp(`^${targetLine}$`) })).toBeInViewport();
  await expect(editor.locator(".view-lines")).toContainText("目标章节");
  await expect(page.locator(".tabs .tab")).toHaveCount(2);
});

test("a same-basename tab cannot capture another directory's reference and path aliases preserve dirty text and undo", async ({ page }) => {
  const otherPath = `${projectPath}\\other\\中文 目标.md`;
  const otherSource = "# Wrong directory\n\nThis is a different public fixture.\n";
  const bridge = await mockDesktopFiles(page, {
    files: { [indexPath]: indexSource, [targetPath]: targetSource, [otherPath]: otherSource },
    startupFiles: [{ path: indexPath, name: "index.md", content: indexSource }, { path: otherPath, name: "中文 目标.md", content: otherSource }]
  });
  await page.goto("/");
  await expect(activeName(page)).toHaveText("index.md");
  await follow(page, "打开深层引用");
  await expect(page.locator(".statusFilePath")).toHaveText(targetPath);
  await expect(page.locator(".tabs .tab")).toHaveCount(3);
  const paragraph = immersiveEditor(page).locator("p").filter({ hasText: "目标正文。" });
  await paragraph.click();
  await page.keyboard.press("End");
  await page.keyboard.insertText(" 保留这段草稿。");
  await expect(activeName(page)).toHaveText("中文 目标.md*");
  bridge.setFile(targetPath, "# Changed on disk\n\nDo not overwrite the open draft.\n");
  await selectIndex(page);
  await follow(page, "再次打开同一文档");
  await expect(page.locator(".statusFilePath")).toHaveText(targetPath);
  await expect(page.locator(".tabs .tab .tabName")).toHaveText(["index.md", "中文 目标.md", "中文 目标.md*"]);
  await expect(paragraph).toHaveText("目标正文。 保留这段草稿。");
  const undo = page.locator(".formatNavLine").getByRole("button", { name: "撤销", exact: true });
  await expect(undo).toBeEnabled();
  await undo.click();
  await expect(paragraph).toHaveText("目标正文。");
  await expect(activeName(page)).toHaveText("中文 目标.md");
});

test("missing and unsupported references report actionable errors without replacing the current draft", async ({ page }) => {
  const source = "# Reference errors\n\nPublic draft.\n\n[不存在的文档](./missing.md)\n\n[不支持的文件](./payload.bin)\n";
  await mockDesktopFiles(page, {
    files: { [indexPath]: source, [`${projectPath}\\docs\\guide\\deep\\payload.bin`]: "not a text document" },
    startupFiles: [{ path: indexPath, name: "index.md", content: source }]
  });
  await page.goto("/");
  await expect(activeName(page)).toHaveText("index.md");
  const paragraph = immersiveEditor(page).locator("p").filter({ hasText: "Public draft." });
  await paragraph.click();
  await page.keyboard.press("End");
  await page.keyboard.insertText(" Keep this edit.");
  await follow(page, "不存在的文档");
  await expect(page.locator(".statusMessage")).toContainText("引用文件不存在");
  await expect(page.locator(".statusMessage")).toContainText("missing.md");
  await follow(page, "不支持的文件");
  await expect(page.locator(".statusMessage")).toContainText("不支持");
  await expect(page.locator(".statusMessage")).toContainText("payload.bin");
  await expect(activeName(page)).toHaveText("index.md*");
  await expect(page.locator(".tabs .tab")).toHaveCount(1);
  await expect(paragraph).toHaveText("Public draft. Keep this edit.");
  expect(page.context().pages()).toHaveLength(1);
});

test("browser files explain folder selection while same-document fragments still scroll within the current tab", async ({ page }) => {
  const source = `# Browser index\n\n[未选择的本地文件](${relativeTarget})\n\n[跳到本页章节](#${fragment})\n\n${filler}\n## 目标章节\n\nPublic browser fixture.\n`;
  await page.goto("/");
  await page.locator("#fileInput").setInputFiles({ name: "browser-index.md", mimeType: "text/markdown", buffer: Buffer.from(source) });
  await expect(activeName(page)).toHaveText("browser-index.md");
  await follow(page, "未选择的本地文件");
  await expect(page.locator(".statusMessage")).toContainText("文件夹");
  await expect(page.locator(".statusMessage")).toContainText("浏览器");
  await follow(page, "跳到本页章节");
  await expect(immersiveEditor(page).getByRole("heading", { name: "目标章节", exact: true })).toBeInViewport();
  await expect(activeName(page)).toHaveText("browser-index.md");
  await expect(page.locator(".tabs .tab")).toHaveCount(1);
  expect(new URL(page.url()).pathname).toBe("/");
});

test("a delayed local reference cannot steal another active draft or replace its status", async ({ page }) => {
  const draftPath = `${projectPath}\\draft.md`;
  const draftSource = "# Other draft\n\nKeep this draft.\n";
  const bridge = await mockDesktopFiles(page, {
    files: { [indexPath]: indexSource, [targetPath]: targetSource, [draftPath]: draftSource },
    startupFiles: [{ path: indexPath, name: "index.md", content: indexSource }, { path: draftPath, name: "draft.md", content: draftSource }],
    deferLocalReferences: true
  });
  await page.goto("/");
  const draftTab = page.locator(".tabs .tab").filter({ has: page.getByText(/^draft\.md\*?$/) });
  await draftTab.click();
  const paragraph = immersiveEditor(page).locator("p").filter({ hasText: "Keep this draft." });
  await paragraph.click();
  await page.keyboard.press("End");
  await page.keyboard.insertText(" Unsaved work.");
  await selectIndex(page);
  await follow(page, "打开深层引用");
  await expect.poll(() => bridge.localReferenceReads.length).toBe(1);
  await draftTab.click();
  await page.locator(".toolbar").getByRole("button", { name: "校验", exact: true }).click();
  await expect(page.locator(".statusMessage")).toHaveText("校验正常");

  bridge.releaseLocalReferences();
  await expect.poll(() => bridge.reads).toContain(targetPath);
  // Continue using the real editor after the delayed IPC returns.
  await paragraph.click();
  await expect(activeName(page)).toHaveText("draft.md*");
  await expect(paragraph).toHaveText("Keep this draft. Unsaved work.");
  await expect(page.locator(".statusFilePath")).toHaveText(draftPath);
  await expect(page.locator(".statusMessage")).toHaveText("校验正常");
});
