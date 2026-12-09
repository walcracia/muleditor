import { describe, expect, it } from "vitest";
import type { DocumentTab, WorkspaceReference } from "../types";
import { localReferencePathKey, mergeReferenceFile, normalizeReferencePath, parseReferenceTarget, resolveLocalReferencePath } from "./localReferences";
import { buildWorkspaceIndex, resolveFragmentLine, resolveReference } from "./workspace";

function tab(id: string, path: string | undefined, content = "# Heading"): DocumentTab {
  return { id, path, name: path?.split(/[\\/]/).pop() ?? `${id}.md`, content, originalContent: content, format: "markdown", dirty: false };
}

const sourcePath = "C:\\Fixtures\\引用项目\\docs\\guide\\deep\\index.md";
const targetPath = "C:\\Fixtures\\引用项目\\共享资料\\中文 目标.md";
const href = "../../../共享资料/中文%20目标.md#%E7%9B%AE%E6%A0%87%E7%AB%A0%E8%8A%82";

describe("local reference identities", () => {
  it("resolves deep encoded relative paths from the physical source parent", () => {
    const target = parseReferenceTarget(href)!;
    expect(target.path).toBe("../../../共享资料/中文%20目标.md");
    expect(localReferencePathKey(resolveLocalReferencePath(sourcePath, target.path!)!)).toBe(localReferencePathKey(targetPath));
    expect(target.fragment).toBe("%E7%9B%AE%E6%A0%87%E7%AB%A0%E8%8A%82");
  });

  it("normalizes Windows extended prefixes, casing, slashes and dot segments without changing POSIX case", () => {
    expect(localReferencePathKey("\\\\?\\C:\\Docs\\folder\\..\\目标.md")).toBe(localReferencePathKey("c:/docs/目标.md"));
    expect(localReferencePathKey("\\\\?\\UNC\\Server\\Share\\folder\\..\\目标.md")).toBe(localReferencePathKey("\\\\server\\share\\目标.md"));
    expect(localReferencePathKey("/home/User/a.md")).not.toBe(localReferencePathKey("/home/user/a.md"));
    expect(normalizeReferencePath("C:/../../docs/a.md")).toBe("C:/docs/a.md");
  });

  it("splits literal delimiters before decoding and preserves encoded reserved characters for IPC", () => {
    const target = parseReferenceTarget("<../a%23b%25.md#heading> \"A title\"")!;
    expect(target).toEqual({ path: "../a%23b%25.md", fragment: "heading" });
    expect(resolveLocalReferencePath("C:/docs/nested/index.md", target.path!)).toBe("C:/docs/a#b%.md");
    expect(parseReferenceTarget("\\\\?\\C:\\Docs\\a.md#heading")?.path).toBe("\\\\?\\C:\\Docs\\a.md");
    expect(resolveLocalReferencePath(sourcePath, "%ZZ.md")).toBeUndefined();
    expect(parseReferenceTarget("file:///C:/docs/a.md")).toBeUndefined();
    expect(parseReferenceTarget("//example.test/docs/a.md")).toBeUndefined();
    expect(parseReferenceTarget("\\\\server\\share\\a.md")?.path).toBe("\\\\server\\share\\a.md");
    expect(resolveLocalReferencePath("C:/docs/index.md", "\\\\server\\share\\a.md")).toBe("//server/share/a.md");
  });

  it("classifies native drive links as local without accepting URL schemes or protocol-relative links", () => {
    expect(parseReferenceTarget("C:/Docs/目标.md#heading")).toEqual({ path: "C:/Docs/目标.md", fragment: "heading" });
    expect(parseReferenceTarget("C:\\Docs\\目标.md#heading")).toEqual({ path: "C:\\Docs\\目标.md", fragment: "heading" });
    for (const target of ["file:///C:/Docs/目标.md", "javascript:alert(1)", "custom:document.md", "//example.test/target.md"]) {
      expect(parseReferenceTarget(target)).toBeUndefined();
    }
  });

  it("keeps the existing dirty object and editor identity when a canonical target is already open", () => {
    const dirty = { ...tab("editor-history", "\\\\?\\C:\\Docs\\a.md", "unsaved"), originalContent: "old", dirty: true };
    const result = mergeReferenceFile({ tabs: [dirty], activeId: "other" }, { path: "c:/docs/folder/../A.md", name: "A.md", content: "disk" }, "initial");
    expect(result.tabs).toEqual([dirty]);
    expect(result.tabs[0]).toBe(dirty);
    expect(result.activeId).toBe(dirty.id);
  });

  it("gives the old path a distinct tab after Save As retains its editor id", () => {
    const saved = tab("C:/docs/a.md", "C:/docs/b.md", "saved B");
    const result = mergeReferenceFile({ tabs: [saved], activeId: saved.id }, { path: "C:/docs/a.md", name: "a.md", content: "disk A" }, "initial");
    expect(result.tabs).toHaveLength(2);
    expect(result.tabs[0]).toBe(saved);
    expect(result.tabs[1].id).not.toBe(saved.id);
    expect(result.tabs[1].content).toBe("disk A");
  });
});

describe("open-workspace reference resolution", () => {
  it("does not let an unrelated same-basename tab win over a physical source-relative path", () => {
    const source = tab("index", sourcePath, `[Target](${href})`);
    const wrong = tab("wrong", "C:\\Elsewhere\\中文 目标.md", "# 目标章节");
    expect(buildWorkspaceIndex([source, wrong]).byTabId.index.references[0].resolvedTabId).toBeUndefined();
    const right = tab("right", targetPath, "# Introduction\n\n## 目标章节");
    const reference = buildWorkspaceIndex([source, wrong, right]).byTabId.index.references[0];
    expect(reference.resolvedTabId).toBe("right");
    expect(reference.resolvedLine).toBe(3);
  });

  it("extracts the renderer's destinations for angle paths, titles and reference definitions", () => {
    const source = tab("index", "C:/docs/index.md", '[Space](<a b.md#heading> "Title")\n[Definition][target]\n\n[target]: <a b.md#heading> "Title"\n\n```md\n[Fake](missing.md)\n```\n![Image](image.png)');
    const target = tab("target", "C:/docs/a b.md");
    const references = buildWorkspaceIndex([source, target]).byTabId.index.references;
    expect(references).toHaveLength(2);
    expect(references.every((reference) => reference.rawTarget === "a%20b.md#heading" && reference.resolvedTabId === target.id)).toBe(true);
  });

  it("retains original table-row reference and diagnostic lines after front matter", () => {
    const source = tab("index", "C:/docs/index.md", "---\ntitle: References\n---\n\n| Label | Target |\n| --- | --- |\n| [First](a.md) | [Second](b.md) |\n| Third | [Third](c.md) |\n\n[After](after.md)");
    const info = buildWorkspaceIndex([source]).byTabId.index;
    expect(info.references.map((reference) => [reference.rawTarget, reference.line])).toEqual([
      ["a.md", 7], ["b.md", 7], ["c.md", 8], ["after.md", 10]
    ]);
    expect(info.diagnostics.map((diagnostic) => diagnostic.line)).toEqual([7, 7, 8, 10]);
  });

  it("reports missing anchors without falsely resolving to the first heading", () => {
    const target = tab("target", "C:/docs/a.md", "# Same\n\n# Same\n");
    expect(resolveFragmentLine(target, "same-1")).toBe(3);
    expect(resolveFragmentLine(target, "absent")).toBeUndefined();
    const reference: WorkspaceReference = { id: "link", fromTabId: "target", rawTarget: "#absent", label: "Link", kind: "link", status: "unresolved" };
    expect(resolveReference(reference, [target])).toMatchObject({ resolvedTabId: target.id, resolvedLine: undefined, status: "unresolved" });
  });

  it("clears a stale resolved id instead of navigating a closed or moved physical target", () => {
    const source = tab("source", "C:/docs/index.md");
    const reference: WorkspaceReference = { id: "link", fromTabId: source.id, rawTarget: "a.md", label: "Link", kind: "link", status: "resolved", resolvedTabId: "closed" };
    expect(resolveReference(reference, [source]).resolvedTabId).toBeUndefined();
  });

  it("still resolves explicitly selected browser folder files by their relative paths", () => {
    const source = { ...tab("source", undefined, "[Target](../a%20b.md#heading)"), relativePath: "folder/nested/index.md" };
    const target = { ...tab("target", undefined), relativePath: "folder/a b.md" };
    expect(buildWorkspaceIndex([source, target]).byTabId.source.references[0]).toMatchObject({ resolvedTabId: target.id, status: "resolved" });
  });

  it("does not guess a browser file in a different imported directory for a structured relative target", () => {
    const source = { ...tab("source", undefined, "[Target](../other/target.md)"), relativePath: "folder/nested/index.md" };
    const wrong = { ...tab("wrong", undefined), name: "target.md", relativePath: "folder/elsewhere/target.md" };
    expect(buildWorkspaceIndex([source, wrong]).byTabId.source.references[0].resolvedTabId).toBeUndefined();
  });
});
