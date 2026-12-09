import type { DocumentTab, OpenedTextFile } from "../types";
import { mergeExternalFiles, type OpenWorkspace } from "./externalFiles";
import { recentFileKey } from "./recentFiles";

export interface ReferenceTarget {
  /** Keep URL escapes until the desktop has split the path from ? and #. */
  path?: string;
  fragment?: string;
}

export function isExternalReference(target: string): boolean {
  return (target.startsWith("//") && !/^\/\/\?\/(?:[a-z]:\/|UNC\/)/i.test(target)) ||
    (/^[a-z][a-z0-9+.-]*:/i.test(target) && !/^[a-z]:[\\/]/i.test(target));
}

export function parseReferenceTarget(rawTarget: string): ReferenceTarget | undefined {
  let target = rawTarget.trim();
  if (target.startsWith("<")) {
    const end = target.indexOf(">");
    if (end >= 0) target = target.slice(1, end);
  } else if (target.startsWith('"') || target.startsWith("'")) {
    const end = target.indexOf(target[0], 1);
    if (end >= 0) target = target.slice(1, end);
  } else {
    target = target.replace(/\s+["'][^"']*["']\s*$/, "");
  }
  if (!target || isExternalReference(target)) return undefined;
  const hash = target.indexOf("#");
  const pathWithQuery = hash < 0 ? target : target.slice(0, hash);
  const extendedPrefix = pathWithQuery.startsWith("\\\\?\\") || pathWithQuery.startsWith("//?/");
  const query = pathWithQuery.indexOf("?", extendedPrefix ? 4 : 0);
  return {
    path: (query < 0 ? pathWithQuery : pathWithQuery.slice(0, query)) || undefined,
    fragment: hash < 0 ? undefined : target.slice(hash + 1)
  };
}

function slashPath(path: string): string {
  return path.replace(/\\/g, "/")
    .replace(/^\/\/\?\/UNC\//i, "//")
    .replace(/^\/\/\?\/(?=[a-z]:\/)/i, "");
}

export function isAbsoluteLocalPath(path: string): boolean {
  const value = slashPath(path);
  return /^[a-z]:\//i.test(value) || value.startsWith("/");
}

/** Lexical path normalization; it never claims that a disk file exists. */
export function normalizeReferencePath(path: string): string {
  const value = slashPath(path);
  const drive = /^[a-z]:\//i.exec(value)?.[0];
  const unc = /^\/\/[^/]+\/[^/]+\/?/.exec(value)?.[0];
  const root = drive ?? unc ?? (value.startsWith("/") ? "/" : "");
  const parts: string[] = [];
  for (const part of value.slice(root.length).split("/")) {
    if (!part || part === ".") continue;
    if (part === ".." && parts.length && parts[parts.length - 1] !== "..") parts.pop();
    else if (part !== ".." || !root) parts.push(part);
  }
  const prefix = root && !root.endsWith("/") ? `${root}/` : root;
  return `${prefix}${parts.join("/")}`;
}

export function localReferencePathKey(path: string): string {
  return recentFileKey(normalizeReferencePath(path));
}

export function decodeReferencePath(path: string): string | undefined {
  try { return decodeURIComponent(path); } catch { return undefined; }
}

export function resolveLocalReferencePath(sourcePath: string | undefined, rawPath: string): string | undefined {
  const decoded = decodeReferencePath(rawPath);
  if (decoded === undefined || isExternalReference(decoded)) return undefined;
  const target = slashPath(decoded);
  const source = sourcePath ? normalizeReferencePath(sourcePath) : undefined;
  if (target.startsWith("/") && !target.startsWith("//") && source && /^[a-z]:\//i.test(source)) {
    return normalizeReferencePath(`${source.slice(0, 2)}${target}`);
  }
  if (isAbsoluteLocalPath(target)) return normalizeReferencePath(target);
  if (!source || !isAbsoluteLocalPath(source)) return undefined;
  return normalizeReferencePath(`${source.slice(0, source.lastIndexOf("/"))}/${target}`);
}

export function findOpenReferenceFile(tabs: DocumentTab[], path: string): DocumentTab | undefined {
  const key = localReferencePathKey(path);
  return tabs.find((tab) => tab.path && localReferencePathKey(tab.path) === key);
}

export function mergeReferenceFile(current: OpenWorkspace, file: OpenedTextFile, initialTabId: string): OpenWorkspace {
  const existing = file.path ? findOpenReferenceFile(current.tabs, file.path) : undefined;
  return existing ? { ...current, activeId: existing.id } : mergeExternalFiles(current, [file], initialTabId);
}
