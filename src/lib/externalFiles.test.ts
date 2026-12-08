import { expect, it } from "vitest";
import type { DocumentTab, OpenedTextFile } from "../types";
import { mergeExternalFiles } from "./externalFiles";

const welcome: DocumentTab = { id: "welcome", name: "untitled.md", content: "", originalContent: "", format: "markdown", dirty: false };
const file = (path: string, content = "disk content"): OpenedTextFile => ({ path, name: path.split(/[\\/]/).pop()!, content });

it("replaces only the untouched welcome tab and activates the first startup document", () => {
  const result = mergeExternalFiles({ tabs: [welcome], activeId: welcome.id }, [file("C:/a.md"), file("C:/b.md")], welcome.id, "first");
  expect(result.tabs.map((tab) => tab.path)).toEqual(["C:/a.md", "C:/b.md"]);
  expect(result.activeId).toBe(result.tabs[0].id);
});

it("retains work entered before the startup response and appends documents", () => {
  const edited = { ...welcome, content: "early user edit", dirty: true };
  const result = mergeExternalFiles({ tabs: [edited], activeId: edited.id }, [file("C:/a.md")], welcome.id, "first");
  expect(result.tabs).toHaveLength(2);
  expect(result.tabs[0]).toBe(edited);
  expect(result.tabs[0].dirty).toBe(true);
  expect(result.activeId).toBe(result.tabs[1].id);
});

it("focuses a Windows path alias without replacing its dirty document or editor identity", () => {
  const dirty: DocumentTab = { ...welcome, id: "editor-history-id", path: "C:\\Docs\\a.md", content: "unsaved edit", originalContent: "original", dirty: true };
  const result = mergeExternalFiles({ tabs: [dirty], activeId: welcome.id }, [file("c:/DOCS/a.md", "changed on disk")], welcome.id);
  expect(result.tabs).toEqual([dirty]);
  expect(result.tabs[0]).toBe(dirty);
  expect(result.activeId).toBe("editor-history-id");
});

it("deduplicates aliases within one batch and activates the actual retained tab", () => {
  const result = mergeExternalFiles({ tabs: [welcome], activeId: welcome.id }, [file("C:\\Docs\\a.md", "first"), file("c:/docs/A.md", "second")], welcome.id);
  expect(result.tabs).toHaveLength(1);
  expect(result.tabs[0].content).toBe("first");
  expect(result.activeId).toBe(result.tabs[0].id);
});

it("reopens the original path after Save As without colliding with the retained editor id", () => {
  const saved: DocumentTab = { ...welcome, id: "C:/a.md", path: "C:/b.md", name: "b.md", content: "saved elsewhere", originalContent: "saved elsewhere" };
  const current = { tabs: [saved], activeId: saved.id };
  const result = mergeExternalFiles(current, [file("C:/a.md", "original disk")], welcome.id);
  expect(result.tabs).toHaveLength(2);
  expect(result.tabs[0]).toBe(saved);
  expect(result.tabs[1].id).not.toBe(saved.id);
  expect(result.tabs[1].content).toBe("original disk");
  expect(result.activeId).toBe(result.tabs[1].id);
  const duplicate = mergeExternalFiles(result, [file("c:\\A.md", "later disk")], welcome.id);
  expect(duplicate.tabs).toHaveLength(2);
  expect(duplicate.tabs[1]).toBe(result.tabs[1]);
  expect(duplicate.activeId).toBe(result.tabs[1].id);
});
