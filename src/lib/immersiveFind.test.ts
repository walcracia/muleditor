import { describe, expect, it } from "vitest";
import { parseImmersiveMarkdown } from "./immersiveMarkdown";
import { findText } from "./immersiveFind";

describe("immersive literal find", () => {
  it("crosses marked text in the same paragraph and handles non-BMP offsets", () => {
    const { doc } = parseImmersiveMarkdown("𠮷雨 **AB**cd 山风\n\n𠮷雨 aBcD");
    const ranges = findText(doc, "𠮷雨 abcd");
    expect(ranges.map(({ from, to }) => doc.textBetween(from, to))).toEqual(["𠮷雨 ABcd", "𠮷雨 aBcD"]);
  });

  it("treats regular-expression syntax literally and matches non-overlapping occurrences", () => {
    const { doc } = parseImmersiveMarkdown("a.b a+b a.b AAAA");
    expect(findText(doc, "a.b")).toHaveLength(2);
    expect(findText(doc, "a+b")).toHaveLength(1);
    expect(findText(doc, "aa")).toHaveLength(2);
    for (const special of "()[]{}^$*?|\\") expect(findText(doc, special)).toEqual([]);
    expect(findText(doc, "")).toEqual([]);
  });

  it("finds editable heading, quote, table and code text without crossing atom or block boundaries", () => {
    const { doc } = parseImmersiveMarkdown("# 松林\n\n> 松林\n\n| 地点 |\n| --- |\n| 松林 |\n\n~~~txt\n松林\n~~~\n\n松![松林](photo.png)林\n\n松\n\n林\n\n$$\n松林\n$$\n");
    expect(findText(doc, "松林")).toHaveLength(4);
    expect(findText(doc, "photo.png")).toEqual([]);
  });
});
