import { useCallback, useLayoutEffect, useRef } from "react";
import { matchShortcut, type ShortcutCommand } from "./shortcuts";

type ShortcutHandler = (command: ShortcutCommand) => boolean;

export function useAppShortcuts(run: ShortcutHandler) {
  const current = useRef(run);
  useLayoutEffect(() => { current.current = run; });

  const handle = useCallback((event: KeyboardEvent) => {
    const command = matchShortcut(event);
    if (!command) return;
    // An HTML preview has a separate realm, so instanceof Element is unreliable.
    const target = event.target as Element | null;
    const element = target?.nodeType === Node.ELEMENT_NODE ? target : null;

    // Let Monaco use its find widget, commands and multi-key chords.
    if (command === "find" && element?.closest(".monaco-editor, .immersiveFind")) return;
    if (element?.closest("input, textarea, select, [contenteditable=true]") &&
      !element.closest(".immersiveDocument, .monaco-editor .inputarea, .monaco-editor .native-edit-context")) return;
    if (document.querySelector("dialog[open], .immersiveInsertForm, [role=menu], .jumpList")) return;

    const ignoreRepeat = event.repeat && command !== "zoomIn" && command !== "zoomOut";
    if (!ignoreRepeat && !current.current(command)) return;
    event.preventDefault();
    event.stopPropagation();
  }, []);

  useLayoutEffect(() => {
    window.addEventListener("keydown", handle, true);
    return () => window.removeEventListener("keydown", handle, true);
  }, [handle]);
  return handle;
}
