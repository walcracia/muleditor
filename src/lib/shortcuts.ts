import type { Locale } from "./i18n";

export const shortcutGroups = {
  files: { zh: "文件与标签", en: "Files & tabs" },
  view: { zh: "视图与面板", en: "View & panels" },
  edit: { zh: "编辑与查找", en: "Edit & find" },
  immersive: { zh: "Markdown 沉浸模式", en: "Immersive Markdown" },
  source: { zh: "源代码模式", en: "Source editor" }
};
export type ShortcutGroup = keyof typeof shortcutGroups;
const entry = (group: ShortcutGroup, zh: string, en: string, ...keys: string[]) => ({ group, zh, en, keys });

// The same chords drive the event handler, toolbar hints and searchable reference.
// Browser-reserved shortcuts have a second way in, also available on desktop.
export const commands = {
  newFile: entry("files", "新建 Markdown", "New Markdown file", "Ctrl+N", "Alt+N"),
  open: entry("files", "打开文件", "Open file", "Ctrl+O"),
  save: entry("files", "保存", "Save", "Ctrl+S"),
  saveAs: entry("files", "另存为", "Save as", "Ctrl+Shift+S"),
  export: entry("files", "导出", "Export", "Ctrl+Shift+E"),
  closeTab: entry("files", "关闭当前标签", "Close current tab", "Ctrl+W", "Alt+W"),
  nextTab: entry("files", "下一个标签", "Next tab", "Ctrl+Tab", "Alt+PageDown"),
  previousTab: entry("files", "上一个标签", "Previous tab", "Ctrl+Shift+Tab", "Alt+PageUp"),
  toggleMode: entry("view", "切换模式（沉浸 / 源代码）", "Toggle Markdown mode", "Ctrl+E", "Alt+M"),
  workspace: entry("view", "显示或隐藏工作区", "Toggle workspace", "Ctrl+Shift+1"),
  problems: entry("view", "显示或隐藏问题", "Toggle problems", "Ctrl+Shift+2"),
  outline: entry("view", "显示或隐藏大纲", "Toggle outline", "Ctrl+Shift+3"),
  zoomIn: entry("view", "放大文档", "Zoom in", "Ctrl+Plus"),
  zoomOut: entry("view", "缩小文档", "Zoom out", "Ctrl+-"),
  zoomReset: entry("view", "恢复 100% 缩放", "Reset zoom to 100%", "Ctrl+0"),
  settings: entry("view", "打开设置", "Open settings", "Ctrl+,"),
  shortcuts: entry("view", "查看快捷键", "Keyboard shortcuts", "Ctrl+Shift+/"),
  find: entry("edit", "在文档中查找", "Find in document", "Ctrl+F")
};
export type ShortcutCommand = keyof typeof commands;

// Editing shortcuts belong to ProseMirror, Monaco or the focused find field.
// They are discoverable here but are never captured as application commands.
export const editorKeys = {
  nextMatch: entry("edit", "查找下一处（查找框内）", "Next match in find box", "Enter"),
  previousMatch: entry("edit", "查找上一处（查找框内）", "Previous match in find box", "Shift+Enter"),
  dismiss: entry("edit", "关闭查找或取消弹窗", "Close find or dismiss dialog", "Esc"),
  "md-undo": entry("edit", "撤销", "Undo", "Ctrl+Z"),
  "md-redo": entry("edit", "重做", "Redo", "Ctrl+Y", "Ctrl+Shift+Z"),
  "md-bold": entry("immersive", "加粗", "Bold", "Ctrl+B"),
  "md-italic": entry("immersive", "斜体", "Italic", "Ctrl+I"),
  "md-strike": entry("immersive", "删除线", "Strikethrough", "Ctrl+Shift+X"),
  "md-inline-code": entry("immersive", "行内代码", "Inline code", "Ctrl+`"),
  "md-link": entry("immersive", "编辑链接", "Edit link", "Ctrl+K"),
  indent: entry("immersive", "列表缩进或下一单元格", "Indent list or next cell", "Tab"),
  outdent: entry("immersive", "取消缩进或上一单元格", "Outdent list or previous cell", "Shift+Tab"),
  replace: entry("source", "查找并替换", "Replace", "Ctrl+H"),
  goToLine: entry("source", "跳转到行", "Go to line", "Ctrl+G"),
  comment: entry("source", "切换行注释（支持的语言）", "Toggle line comment where supported", "Ctrl+/")
};
const all = { ...commands, ...editorKeys };
export type ShortcutId = keyof typeof all;
const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
function visibleKeys(id: ShortcutId) {
  return all[id].keys.filter((key) => !isMac || !key.startsWith("Alt+"));
}
export const shortcutList = (Object.keys(all) as ShortcutId[]).map((id) => ({ id, ...all[id], keys: visibleKeys(id) }));

export function keyCaps(chord: string): string[] {
  return chord.split("+").map((part) => part === "Plus" ? "+" : isMac && part === "Ctrl" ? "⌘" : part);
}

export function shortcutHint(id: ShortcutId, title: string) {
  const keys = visibleKeys(id);
  const aria = keys.flatMap((chord) => {
    const value = chord.replace("Plus", "=").replace("Esc", "Escape");
    return value.startsWith("Ctrl+") ? [value.replace("Ctrl", "Control"), value.replace("Ctrl", "Meta")] : [value];
  });
  return { title: title + "  (" + keyCaps(keys[0]).join(" + ") + ")", "aria-keyshortcuts": aria.join(" ") };
}

export function markdownHint(action: string, title: string, immersive: boolean) {
  if (!Object.prototype.hasOwnProperty.call(editorKeys, action)) return { title };
  const id = action as keyof typeof editorKeys;
  return immersive || id === "md-undo" || id === "md-redo" ? shortcutHint(id, title) : { title };
}

const byChord = new Map<string, ShortcutCommand>();
for (const id of Object.keys(commands) as ShortcutCommand[]) {
  for (const chord of commands[id].keys) byChord.set(chord, id);
}

export function composing(event: KeyboardEvent) {
  return event.isComposing || event.keyCode === 229 || event.key === "Process" || event.key === "Dead";
}

export function matchShortcut(event: KeyboardEvent): ShortcutCommand | undefined {
  if (event.defaultPrevented || composing(event) || event.getModifierState?.("AltGraph")) return;
  const mod = event.ctrlKey || event.metaKey;
  if (!mod && !event.altKey) return;
  if ((event.ctrlKey && event.metaKey) || (event.altKey && (mod || isMac))) return;
  let key = event.key;
  if (mod && (key === "+" || key === "=" || event.code === "NumpadAdd")) return "zoomIn";
  if (mod && !event.shiftKey && (key === "-" || event.code === "NumpadSubtract")) return "zoomOut";
  if (event.shiftKey && /^Digit[123]$/.test(event.code)) key = event.code.slice(-1);
  else if (event.code === "Slash" || key === "?") key = "/";
  else if (event.code === "Comma") key = ",";
  else if (/^[a-z]$/i.test(key)) key = key.toUpperCase();
  else if (/^Key[A-Z]$/.test(event.code)) key = event.code.slice(-1);
  return byChord.get((mod ? "Ctrl+" : "Alt+") + (event.shiftKey ? "Shift+" : "") + key);
}

function normalise(value: string) {
  return value.toLowerCase().replace(/control|cmd|command|⌘/g, "ctrl").replace(/\s+/g, "")
    .replace(/＋/g, "+").replace(/源代码/g, "源码");
}

export function matchesQuery(row: typeof shortcutList[number], query: string, locale: Locale) {
  const q = normalise(query);
  if (!q || normalise([row.zh, row.en, shortcutGroups[row.group][locale]].join(" ")).includes(q)) return true;
  // "Ctrl S" and "Ctrl+S" must not match Ctrl+Shift+S.
  const compact = q.replace(/\+(?!\+)/g, "");
  const modifiersOnly = /^(ctrl|shift|alt)+$/.test(compact);
  return row.keys.some((chord) => {
    const keys = normalise(keyCaps(chord).join("+"));
    if (keys === q || keys.split("+").includes(q)) return true;
    if (chord.endsWith("+Plus") && ["+", "ctrl+=", "ctrl=", "plus", "ctrl+plus"].includes(q)) return true;
    const combo = keys.replace(/\+(?!\+)/g, "");
    return modifiersOnly ? combo.startsWith(compact) : compact.length > 1 && combo === compact;
  });
}
