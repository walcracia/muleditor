import { expect, it } from "vitest";
// @ts-expect-error Monaco ships this exact URI parser without standalone declarations.
import { URI } from "monaco-editor/base/common/uri.js";
import { documentModelPath, isDocumentModelUri } from "./editorModelUri";

it("round-trips native document identities through Monaco's URI parser", () => {
  const tabId = "C:\\Public Fixtures\\项目 空格\\设计 文档\\目标 文件.md";
  const uri = URI.parse(documentModelPath(tabId));
  expect(uri.toString()).not.toBe(`muleditor://document/${tabId}`);
  expect(isDocumentModelUri(uri, tabId)).toBe(true);
  expect(isDocumentModelUri(URI.parse(uri.toString()), tabId)).toBe(true);
  expect(isDocumentModelUri(uri, `${tabId}-other`)).toBe(false);
});

it("keeps literal reserved characters distinct from their percent-encoded spellings", () => {
  const ids = ["a#b", "a%23b", "a?b", "a%3Fb", "a%b", "a%25b", "a/b", "a%2Fb", "a\\b", "a%5Cb", "a?b#c", "a", "a/", "C:/a.md", "c:/a.md"];
  const uris = ids.map((id) => URI.parse(documentModelPath(id)));
  expect(new Set(uris.map((uri) => uri.toString())).size).toBe(ids.length);
  for (let index = 0; index < ids.length; index += 1) {
    expect(isDocumentModelUri(uris[index], ids[index])).toBe(true);
    expect(isDocumentModelUri(URI.parse(uris[index].toString()), ids[index])).toBe(true);
    expect(ids.filter((id) => isDocumentModelUri(uris[index], id))).toEqual([ids[index]]);
  }
});

it("rejects other URI namespaces and real query/fragment components", () => {
  const uri = URI.parse(documentModelPath("document.md"));
  expect(isDocumentModelUri(undefined, "document.md")).toBe(false);
  for (const changed of [{ scheme: "file" }, { authority: "other" }, { query: "x" }, { fragment: "x" }]) {
    expect(isDocumentModelUri(uri.with(changed), "document.md")).toBe(false);
  }
});
