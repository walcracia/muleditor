import { expect, test, type Page } from "@playwright/test";
import { mockDesktopFiles } from "./helpers/desktopBridge";
import { immersiveEditor } from "./helpers/immersive";

const firstPath = "C:\\Fixtures\\多文件 with spaces\\first.md";
const secondPath = "C:\\Fixtures\\多文件 with spaces\\second.md";
const thirdPath = "C:\\Fixtures\\多文件 with spaces\\third.md";
const fourthPath = "C:\\Fixtures\\多文件 with spaces\\fourth.md";
const firstSource = "# First file\n\nOriginal first paragraph.\n";
const secondSource = "# Second file\n\nOriginal second paragraph.\n";
const thirdSource = "# Third file\n\nOriginal third paragraph.\n";
const fourthSource = "# Fourth file\n\nOriginal fourth paragraph.\n";

function activeTab(page: Page) {
  return page.locator(".tabs .tab.active .tabName");
}

function tabNames(page: Page) {
  return page.locator(".tabs .tab .tabName");
}

async function activateTab(page: Page, name: string) {
  await page.locator(".tabs .tab").filter({ has: page.getByText(name, { exact: true }) }).click();
}

async function editFirstParagraph(page: Page, text: string) {
  const paragraph = immersiveEditor(page).locator("p").filter({ hasText: "Original first paragraph." });
  await paragraph.click();
  await page.keyboard.press("End");
  await page.keyboard.insertText(text);
  await expect(paragraph).toHaveText(`Original first paragraph.${text}`);
}

test("native open requests append files to the existing window and activate an already open file", async ({ page }) => {
  const bridge = await mockDesktopFiles(page, {
    files: { [firstPath]: firstSource, [secondPath]: secondSource, [thirdPath]: thirdSource },
    startupFiles: [{ path: firstPath, name: "first.md", content: firstSource }]
  });
  await page.goto("/");
  await expect(activeTab(page)).toHaveText("first.md");
  await expect.poll(() => bridge.openRequestListenerCount).toBe(1);

  await bridge.queueOpen([secondPath]);
  await expect(activeTab(page)).toHaveText("second.md");
  await expect(immersiveEditor(page).getByRole("heading", { name: "Second file", exact: true })).toBeVisible();
  await bridge.queueOpen([thirdPath]);
  await expect(activeTab(page)).toHaveText("third.md");
  await bridge.queueOpen([secondPath, secondPath]);
  await expect(activeTab(page)).toHaveText("second.md");
  await expect(tabNames(page)).toHaveText(["first.md", "second.md", "third.md"]);
  await expect.poll(() => bridge.pendingOpenRequests).toEqual([]);
  expect(page.context().pages()).toHaveLength(1);
});

test("Windows path aliases focus a dirty tab without replacing its text or undo history", async ({ page }) => {
  const bridge = await mockDesktopFiles(page, {
    files: { [firstPath]: firstSource, [secondPath]: secondSource },
    startupFiles: [{ path: firstPath, name: "first.md", content: firstSource }]
  });
  await page.goto("/");
  await expect(activeTab(page)).toHaveText("first.md");
  await expect.poll(() => bridge.openRequestListenerCount).toBe(1);
  await editFirstParagraph(page, " Keep this unsaved edit.");
  await bridge.queueOpen([secondPath]);
  await expect(activeTab(page)).toHaveText("second.md");
  bridge.setFile(firstPath, "# Changed on disk\n\nDo not replace the dirty tab.\n");
  await bridge.queueOpen(["c:/fixtures/多文件 with spaces/FIRST.md"]);

  await expect(activeTab(page)).toHaveText("first.md*");
  await expect(tabNames(page)).toHaveText(["first.md*", "second.md"]);
  const paragraph = immersiveEditor(page).locator("p").filter({ hasText: "Original first paragraph." });
  await expect(paragraph).toHaveText("Original first paragraph. Keep this unsaved edit.");
  await expect(page.locator(".statusBar")).toContainText("已修改");
  const undo = page.locator(".formatNavLine").getByRole("button", { name: "撤销", exact: true });
  await expect(undo).toBeEnabled();
  await undo.click();
  await expect(paragraph).toHaveText("Original first paragraph.");
  await expect(activeTab(page)).toHaveText("first.md");
  await page.locator(".toolbar").getByRole("button", { name: "保存", exact: true }).click();
  await expect.poll(() => bridge.writes.at(-1)).toEqual({ path: firstPath, content: firstSource });
});

test("queued requests survive the listener and startup race without replacing earlier opened tabs", async ({ page }) => {
  const bridge = await mockDesktopFiles(page, {
    files: { [firstPath]: firstSource, [secondPath]: secondSource, [thirdPath]: thirdSource },
    startupFiles: [{ path: firstPath, name: "first.md", content: firstSource }],
    deferStartup: true
  });
  const beforeListener = await bridge.queueOpen([secondPath], { emit: false });
  await page.goto("/");
  await expect.poll(() => bridge.startupReads).toBe(1);
  await expect.poll(() => bridge.openRequestListenerCount).toBe(1);
  const duringStartup = await bridge.queueOpen([thirdPath]);
  bridge.releaseStartup();

  await expect(tabNames(page)).toHaveText(["first.md", "second.md", "third.md"]);
  await expect(activeTab(page)).toHaveText("third.md");
  await expect(immersiveEditor(page).getByRole("heading", { name: "Third file", exact: true })).toBeVisible();
  await expect.poll(() => bridge.pendingOpenRequests).toEqual([]);
  expect(bridge.acknowledgedIds).toEqual([beforeListener, duringStartup]);
});

test("one wake drains every coalesced request in order, including requests whose event was missed", async ({ page }) => {
  const bridge = await mockDesktopFiles(page, {
    files: { [firstPath]: firstSource, [secondPath]: secondSource, [thirdPath]: thirdSource, [fourthPath]: fourthSource },
    startupFiles: [{ path: firstPath, name: "first.md", content: firstSource }]
  });
  await page.goto("/");
  await expect(activeTab(page)).toHaveText("first.md");
  await expect.poll(() => bridge.openRequestListenerCount).toBe(1);
  const ids = await Promise.all([
    bridge.queueOpen([secondPath], { emit: false }),
    bridge.queueOpen([thirdPath], { emit: false }),
    bridge.queueOpen([fourthPath], { emit: false })
  ]);
  await bridge.emitOpenWake();

  await expect(tabNames(page)).toHaveText(["first.md", "second.md", "third.md", "fourth.md"]);
  await expect(activeTab(page)).toHaveText("fourth.md");
  await expect.poll(() => bridge.pendingOpenRequests).toEqual([]);
  expect(bridge.acknowledgedIds).toEqual(ids);
  await bridge.emitOpenWake();
  await expect(tabNames(page)).toHaveCount(4);
  expect(bridge.acknowledgedIds).toEqual(ids);
});

test("an unavailable requested file reports an error while preserving edits and allowing the next request", async ({ page }) => {
  const missingPath = "C:\\Fixtures\\missing.md";
  const bridge = await mockDesktopFiles(page, {
    files: { [firstPath]: firstSource, [secondPath]: secondSource },
    startupFiles: [{ path: firstPath, name: "first.md", content: firstSource }]
  });
  await page.goto("/");
  await expect(activeTab(page)).toHaveText("first.md");
  await expect.poll(() => bridge.openRequestListenerCount).toBe(1);
  await editFirstParagraph(page, " Preserve this draft.");
  const failedId = await bridge.queueOpen([missingPath]);
  await expect(page.locator(".statusBar")).toContainText("Fixture file is missing or unavailable.");
  await expect(tabNames(page)).toHaveText(["first.md*"]);
  await expect.poll(() => bridge.acknowledgedIds).toContain(failedId);

  const validId = await bridge.queueOpen([secondPath]);
  await expect(activeTab(page)).toHaveText("second.md");
  await activateTab(page, "first.md*");
  await expect(immersiveEditor(page).locator("p")).toHaveText("Original first paragraph. Preserve this draft.");
  await expect(page.locator(".statusBar")).toContainText("已修改");
  await expect.poll(() => bridge.pendingOpenRequests).toEqual([]);
  expect(bridge.acknowledgedIds).toEqual([failedId, validId]);
});

test("opening the original path after Save As keeps the renamed dirty tab and its undo history", async ({ page }) => {
  const bridge = await mockDesktopFiles(page, {
    files: { [firstPath]: firstSource },
    startupFiles: [{ path: firstPath, name: "first.md", content: firstSource }], savePaths: [secondPath]
  });
  await page.goto("/");
  await expect(activeTab(page)).toHaveText("first.md");
  await expect.poll(() => bridge.openRequestListenerCount).toBe(1);
  await page.locator(".toolbar").getByRole("button", { name: "另存为", exact: true }).click();
  await expect(activeTab(page)).toHaveText("second.md");
  await editFirstParagraph(page, " Keep the renamed draft.");
  await bridge.queueOpen([firstPath]);

  await expect(tabNames(page)).toHaveText(["second.md*", "first.md"]);
  await expect(activeTab(page)).toHaveText("first.md");
  await expect(immersiveEditor(page).locator("p")).toHaveText("Original first paragraph.");
  await activateTab(page, "second.md*");
  await expect(immersiveEditor(page).locator("p")).toHaveText("Original first paragraph. Keep the renamed draft.");
  const undo = page.locator(".formatNavLine").getByRole("button", { name: "撤销", exact: true });
  await expect(undo).toBeEnabled();
  await undo.click();
  await expect(immersiveEditor(page).locator("p")).toHaveText("Original first paragraph.");
  await expect(activeTab(page)).toHaveText("second.md");
});

test("a wake without file arguments does not open a blank tab or alter the current document", async ({ page }) => {
  const bridge = await mockDesktopFiles(page, {
    files: { [firstPath]: firstSource, [secondPath]: secondSource },
    startupFiles: [{ path: firstPath, name: "first.md", content: firstSource }]
  });
  await page.goto("/");
  await expect(activeTab(page)).toHaveText("first.md");
  await expect.poll(() => bridge.openRequestListenerCount).toBe(1);
  await editFirstParagraph(page, " Still editing.");
  await bridge.emitOpenWake();
  await expect(tabNames(page)).toHaveText(["first.md*"]);
  await expect(immersiveEditor(page).locator("p")).toHaveText("Original first paragraph. Still editing.");
  expect(bridge.droppedReads).toEqual([]);
  expect(bridge.acknowledgedIds).toEqual([]);
  await bridge.queueOpen([secondPath]);
  await expect(tabNames(page)).toHaveText(["first.md*", "second.md"]);
  await expect(activeTab(page)).toHaveText("second.md");
});
