import type { DocumentTab, OpenedTextFile } from "../types";
import { detectFormat } from "./formats";
import { recentFileKey } from "./recentFiles";

export interface OpenWorkspace {
  tabs: DocumentTab[];
  activeId: string;
}

/** External opens focus existing documents without replacing content or identity. */
export function mergeExternalFiles(
  current: OpenWorkspace,
  files: OpenedTextFile[],
  initialTabId: string,
  activate: "first" | "last" = "last"
): OpenWorkspace {
  if (!files.length) return current;
  const [initial] = current.tabs;
  const untouched = current.tabs.length === 1 && initial.id === initialTabId && !initial.path &&
    !initial.relativePath && initial.content === "" && initial.originalContent === "" && !initial.dirty;
  const tabs = untouched ? [] : [...current.tabs];
  const opened: DocumentTab[] = [];
  for (const file of files) {
    const existing = file.path
      ? tabs.find((tab) => tab.path && recentFileKey(tab.path) === recentFileKey(file.path!))
      : undefined;
    if (existing) {
      opened.push(existing);
      continue;
    }
    const baseId = file.path ?? file.relativePath ?? `external-${file.name}`;
    let id = baseId;
    let suffix = 0;
    // Save As preserves the old editor id, even after its path has changed.
    while (tabs.some((tab) => tab.id === id)) id = `external-${++suffix}-${baseId}`;
    const tab: DocumentTab = {
      ...file,
      id,
      format: detectFormat(file.name, file.content),
      originalContent: file.content,
      dirty: false
    };
    tabs.push(tab);
    opened.push(tab);
  }
  return { tabs, activeId: opened[activate === "first" ? 0 : opened.length - 1].id };
}
