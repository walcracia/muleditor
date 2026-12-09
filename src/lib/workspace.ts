import type { Diagnostic, DocumentFormat, DocumentTab, FormatNavigationInfo, WorkspaceDeclaration, WorkspaceIndex, WorkspaceReference } from "../types";
import { getFormatAdapter } from "./formatAdapters";
import { extractMarkdownHeadings } from "./markdown";
import { decodeReferencePath, findOpenReferenceFile, isAbsoluteLocalPath, normalizeReferencePath, parseReferenceTarget, resolveLocalReferencePath } from "./localReferences";

export function buildWorkspaceIndex(tabs: DocumentTab[]): WorkspaceIndex {
  const declarationsByTab: Record<string, WorkspaceDeclaration[]> = {};
  const rawReferences: WorkspaceReference[] = [];

  for (const tab of tabs) {
    const adapter = getFormatAdapter(tab.format);
    declarationsByTab[tab.id] = adapter.collectDeclarations(tab);
    rawReferences.push(...adapter.collectReferences(tab));
  }

  const declarations = Object.values(declarationsByTab).flat();
  const references = rawReferences.map((reference) => resolveReference(reference, tabs, declarations));
  const byTabId: Record<string, FormatNavigationInfo> = {};

  for (const tab of tabs) {
    const adapter = getFormatAdapter(tab.format);
    const tabReferences = references.filter((reference) => reference.fromTabId === tab.id);
    const diagnostics = tabReferences
      .filter((reference) => reference.status === "unresolved")
      .map((reference): Diagnostic => ({
        id: `workspace-${reference.id}`,
        severity: "warning",
        source: "Workspace",
        message: `Unresolved ${reference.kind} reference: ${reference.rawTarget}`,
        line: reference.line
      }));

    byTabId[tab.id] = {
      title: `${adapter.label} edit nav`,
      focusAreas: adapter.focusAreas,
      declarations: declarationsByTab[tab.id] ?? [],
      references: tabReferences,
      snippets: adapter.snippets,
      diagnostics
    };
  }

  return { byTabId, references };
}

export function emptyFormatNavigation(format: DocumentFormat): FormatNavigationInfo {
  const adapter = getFormatAdapter(format);
  return {
    title: `${adapter.label} edit nav`,
    focusAreas: adapter.focusAreas,
    declarations: [],
    references: [],
    snippets: adapter.snippets,
    diagnostics: []
  };
}

export function resolveReference(reference: WorkspaceReference, tabs: DocumentTab[], declarations?: WorkspaceDeclaration[]): WorkspaceReference {
  const target = parseReferenceTarget(reference.rawTarget);
  if (!target) return reference;

  const fromTab = tabs.find((tab) => tab.id === reference.fromTabId);
  const targetTab = target.path ? findTargetTab(target.path, fromTab, tabs) : fromTab;
  if (!targetTab) {
    return { ...reference, targetPath: target.path, targetFragment: target.fragment, resolvedTabId: undefined, resolvedLine: undefined, status: "unresolved" };
  }

  const resolvedLine = target.fragment !== undefined ? resolveFragmentLine(targetTab, target.fragment, declarations) : undefined;
  const hasUnresolvedFragment = target.fragment !== undefined && !resolvedLine;

  return {
    ...reference,
    targetPath: target.path,
    targetFragment: target.fragment,
    resolvedTabId: targetTab.id,
    resolvedLine,
    status: hasUnresolvedFragment ? "unresolved" : "resolved"
  };
}

function findTargetTab(targetPath: string, fromTab: DocumentTab | undefined, tabs: DocumentTab[]): DocumentTab | undefined {
  const absolute = resolveLocalReferencePath(fromTab?.path, targetPath);
  // A real source path determines one target. An unrelated same-name tab is
  // never evidence that this physical target is already open.
  if (absolute) return findOpenReferenceFile(tabs, absolute);
  if (fromTab?.path && isAbsoluteLocalPath(fromTab.path)) return undefined;

  const decoded = decodeReferencePath(targetPath);
  if (decoded === undefined) return undefined;
  const fromDirectory = fromTab?.relativePath ? dirname(fromTab.relativePath) : "";
  const resolvedRelative = normalizePath(normalizeReferencePath(`${fromDirectory}/${decoded}`.replace(/^\//, "")));
  const normalizedTarget = normalizePath(normalizeReferencePath(decoded));
  const targetName = basename(normalizedTarget);
  const simpleName = !/[\\/]/.test(decoded);

  const exact = tabs.find((tab) => {
    const relativePath = normalizePath(tab.relativePath ?? "");
    const path = normalizePath(tab.path ?? "");
    const name = normalizePath(tab.name);
    return (
      relativePath === resolvedRelative ||
      (!fromTab?.relativePath && relativePath === normalizedTarget) ||
      path === normalizedTarget ||
      (simpleName && name === normalizedTarget)
    );
  });
  if (exact) return exact;
  if (!simpleName) return undefined;

  const basenameMatches = tabs.filter((tab) => basename(normalizePath(tab.relativePath ?? tab.path ?? tab.name)) === targetName);
  return basenameMatches.length === 1 ? basenameMatches[0] : undefined;
}

export function resolveFragmentLine(tab: DocumentTab, fragment: string, declarations = getFormatAdapter(tab.format).collectDeclarations(tab)): number | undefined {
  let cleaned = fragment.replace(/^#/, "");
  try { cleaned = decodeURIComponent(cleaned); } catch { /* Keep malformed fragments literal. */ }
  if (!cleaned) return 1;

  const direct = declarations.find((declaration) => declaration.tabId === tab.id && declaration.name === cleaned);
  if (direct?.line) return direct.line;

  const pointerTail = cleaned.startsWith("/") ? cleaned.split("/").filter(Boolean).pop() : undefined;
  const lookup = pointerTail ? pointerTail.replace(/~1/g, "/").replace(/~0/g, "~") : cleaned;
  if (!lookup) return undefined;

  const lines = getLines(tab.content);
  const quotedKey = new RegExp(`"${escapeRegex(lookup)}"\\s*:`);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (
      line.includes(`id="${lookup}"`) ||
      line.includes(`id='${lookup}'`) ||
      line.includes(`name="${lookup}"`) ||
      line.includes(`name='${lookup}'`) ||
      line.includes(`&${lookup}`) ||
      line.includes(`SPDXRef-${lookup}`) ||
      quotedKey.test(line) ||
      new RegExp(`^\\s*${escapeRegex(lookup)}\\s*:`).test(line)
    ) {
      return index + 1;
    }
  }

  if (tab.format === "markdown") {
    return extractMarkdownHeadings(tab.content).find((heading) => heading.id === cleaned)?.line;
  }

  return undefined;
}

function getLines(content: string): string[] {
  return content.split(/\r?\n/);
}

function dirname(path: string): string {
  const normalized = normalizePath(path);
  const index = normalized.lastIndexOf("/");
  return index >= 0 ? normalized.slice(0, index) : "";
}

function basename(path: string): string {
  const normalized = normalizePath(path);
  return normalized.split("/").pop() ?? normalized;
}

function normalizePath(path: string): string {
  return path.replace(/\\/g, "/").replace(/^\.\/+/, "").toLowerCase();
}


function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
