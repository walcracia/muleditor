import { expect, test } from "@playwright/test";
import { downloadDocument, immersiveEditor } from "./helpers/immersive";

test("a resized workbench keeps the active tab visible and protects unsaved edits when closing", async ({ page }) => {
  await page.goto("/");
  const files = Array.from({ length: 12 }, (_, i) => ({
    name: "长文档章节-" + (i + 1) + ".md", mimeType: "text/markdown", buffer: Buffer.from("# Chapter " + (i + 1) + "\n\n原文\n")
  }));
  await page.locator("#fileInput").setInputFiles(files);
  const tabs = page.locator(".tabs");
  await expect(tabs.locator(".tab")).toHaveCount(files.length);
  await expect(page.locator(".fileMeta")).toHaveCount(0);
  const last = page.locator(".fileRow").last();
  await last.click();
  await page.setViewportSize({ width: 1040, height: 680 });
  await expect(tabs.locator(".tab.active .tabClose")).toBeInViewport({ ratio: 0.98 });
  const left = tabs.getByRole("button", { name: "向左滚动" });
  await left.click();
  await expect(tabs.getByRole("button", { name: "向右滚动" })).toBeEnabled();
  await page.locator(".fileRow").first().click();
  await expect(tabs.locator(".tab.active")).toBeInViewport({ ratio: 0.98 });

  const editor = immersiveEditor(page);
  await editor.locator("p").first().click();
  await page.keyboard.press("End");
  await page.keyboard.insertText("不能丢失");
  const close = tabs.locator(".tab.active .tabClose");
  await close.click();
  const modal = page.getByRole("dialog", { name: /未保存/ });
  await expect(modal.getByRole("button", { name: "取消" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
  await expect(editor).toContainText("不能丢失");
  await close.click();
  await modal.getByRole("button", { name: "放弃并关闭" }).click();
  await expect(tabs.locator(".tab")).toHaveCount(files.length - 1);
  await expect(tabs.locator(".tab.active .tabName")).toHaveText(files[1].name);
});

test("narrow windows expose all document references with readable Chinese without rewriting the targets", async ({ page }) => {
  await page.setViewportSize({ width: 1040, height: 680 });
  const source = "# 旅程\n\n[一](#第一站) [二](#第二站) [三](#第三站) [四](#%E7%BB%88%E7%82%B9)\n\n## 第一站\n\n## 第二站\n\n## 第三站\n\n## 终点\n";
  await page.goto("/");
  await page.locator("#fileInput").setInputFiles({ name: "itinerary.md", mimeType: "text/markdown", buffer: Buffer.from(source) });
  const trigger = page.locator(".jumpTrigger");
  await expect(trigger).toHaveAccessibleName("引用 4");
  await trigger.click();
  const links = page.locator(".jumpList button.reference");
  await expect(links).toHaveCount(4);
  await expect(links.last()).toContainText("#终点");
  await links.last().press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page.locator(".jumpList")).toBeHidden();
  expect((await downloadDocument(page)).toString("utf8")).toBe(source);
});
