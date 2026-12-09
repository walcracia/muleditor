import { expect, test, type Page } from "@playwright/test";

const storageKey = "muleditor.panelVisibility.v1";
const panelIds = { workspace: "workspacePanel", problems: "problemsPanel", outline: "outlinePanel" } as const;
type Visibility = Record<keyof typeof panelIds, boolean>;
const allVisible: Visibility = { workspace: true, problems: true, outline: true };

function toggle(page: Page, panel: keyof Visibility) {
  return page.locator(`.toolbar button[aria-controls='${panelIds[panel]}']`);
}

async function expectPanels(page: Page, visibility: Visibility) {
  for (const panel of Object.keys(panelIds) as Array<keyof Visibility>) {
    const region = page.locator(`#${panelIds[panel]}`);
    if (visibility[panel]) await expect(region).toBeVisible();
    else await expect(region).toBeHidden();
    await expect(toggle(page, panel)).toHaveAttribute("aria-expanded", String(visibility[panel]));
  }
  await expect(toggle(page, "outline")).toHaveAttribute("aria-pressed", String(visibility.outline));
}

async function storedVisibility(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null") as Visibility | null, storageKey);
}

test("toolbar toggles and panel close buttons share independent visibility preferences after reload", async ({ page }) => {
  await page.goto("/");
  await expectPanels(page, allVisible);
  await page.locator("#workspacePanel").getByRole("button", { name: "关闭工作区", exact: true }).click();
  await toggle(page, "outline").click();
  const first = { workspace: false, problems: true, outline: false };
  await expect.poll(() => storedVisibility(page)).toEqual(first);
  await page.reload();
  await expectPanels(page, first);

  await toggle(page, "workspace").click();
  await page.locator("#problemsPanel").getByRole("button", { name: "关闭问题面板", exact: true }).click();
  await toggle(page, "outline").click();
  const second = { workspace: true, problems: false, outline: true };
  await expect.poll(() => storedVisibility(page)).toEqual(second);
  await page.reload();
  await expectPanels(page, second);

  await page.locator("#outlinePanel").getByRole("button", { name: "关闭大纲", exact: true }).click();
  await toggle(page, "problems").click();
  const third = { workspace: true, problems: true, outline: false };
  await expect.poll(() => storedVisibility(page)).toEqual(third);
  await page.reload();
  await expectPanels(page, third);
});

test("partial preferences retain valid booleans while invalid fields and malformed JSON use visible defaults", async ({ page }) => {
  await page.addInitScript((key) => {
    if (localStorage.getItem(key) === null) {
      localStorage.setItem(key, JSON.stringify({ workspace: false, problems: "false", extra: true }));
    }
  }, storageKey);
  await page.goto("/");
  await expectPanels(page, { workspace: false, problems: true, outline: true });
  await toggle(page, "workspace").click();
  await expect.poll(() => storedVisibility(page)).toEqual(allVisible);

  await page.evaluate((key) => localStorage.setItem(key, "{"), storageKey);
  await page.reload();
  await expectPanels(page, allVisible);
});

test("denied local storage keeps panel controls usable for the current session", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() { throw new DOMException("Storage blocked by fixture", "SecurityError"); }
    });
  });
  await page.goto("/");
  await expectPanels(page, allVisible);
  await toggle(page, "workspace").click();
  await page.locator("#problemsPanel").getByRole("button", { name: "关闭问题面板", exact: true }).click();
  await page.locator("#outlinePanel").getByRole("button", { name: "关闭大纲", exact: true }).click();
  await expectPanels(page, { workspace: false, problems: false, outline: false });
  for (const panel of Object.keys(panelIds) as Array<keyof Visibility>) await toggle(page, panel).click();
  await expectPanels(page, allVisible);
  await page.reload();
  await expectPanels(page, allVisible);
  expect(errors).toEqual([]);
});
