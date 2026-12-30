import type { Node as ProseMirrorNode } from "prosemirror-model";

export interface FindRange { from: number; to: number }

// Offsets in the document and RegExp indices both count UTF-16 code units.
// Adjacent text may have different marks. An image, formula or block boundary
// must end the current run, otherwise a match could span non-editable content.
export function findText(doc: ProseMirrorNode, query: string): FindRange[] {
  const found: FindRange[] = [];
  if (!query) return found;
  const literal = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");
  doc.descendants((block, pos) => {
    if (block.isAtom) return false;
    if (!block.isTextblock) return true;
    let run = "";
    let start = 0;
    function flush() {
      for (const match of run.matchAll(literal)) {
        const from = start + match.index!;
        found.push({ from, to: from + match[0].length });
      }
      run = "";
    }
    block.forEach((node, offset) => {
      if (!node.isText) return flush();
      if (!run) start = pos + 1 + offset;
      run += node.text;
    });
    flush();
    return false;
  });
  return found;
}
