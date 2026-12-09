import type { Uri } from "monaco-editor";

export function documentModelPath(tabId: string): string {
  // A fixed first segment prevents URI serialization from lowercasing a
  // Windows drive letter in the document id itself.
  return `muleditor://document/tab/${encodeURIComponent(tabId)}`;
}

export function isDocumentModelUri(uri: Pick<Uri, "scheme" | "authority" | "path" | "query" | "fragment"> | undefined, tabId: string): boolean {
  // Monaco stores decoded URI fields; toString() escapes native paths again.
  return uri?.scheme === "muleditor" && uri.authority === "document" &&
    uri.path === `/tab/${tabId}` && uri.query === "" && uri.fragment === "";
}
