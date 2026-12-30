import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { TextSelection } from "prosemirror-state";
import { Decoration, DecorationSet, type EditorView } from "prosemirror-view";
import { findText } from "../lib/immersiveFind";
import { text, type Locale } from "../lib/i18n";
import { composing, shortcutHint } from "../lib/shortcuts";

interface Props {
  view: EditorView;
  locale: Locale;
  onClose: () => void;
}

export function ImmersiveFind({ view, locale, onClose }: Props) {
  const { doc, selection } = view.state;
  const origin = useRef(selection.from);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(() => {
    if (selection.empty || selection.to - selection.from > 256) return "";
    const selected = doc.textBetween(selection.from, selection.to, "\n");
    return /[\r\n]/.test(selected) ? "" : selected;
  });
  const [index, setIndex] = useState<number>();
  const matches = useMemo(() => findText(doc, query), [doc, query]);
  const count = matches.length;
  const active = index == null ? Math.max(0, matches.findIndex((range) => range.from >= origin.current)) : Math.min(index, count - 1);
  const current = matches[active];
  const t = (key: Parameters<typeof text>[1]) => text(locale, key);

  useLayoutEffect(() => { input.current?.focus(); input.current?.select(); }, []);

  useLayoutEffect(() => {
    if (view.isDestroyed || !current) return;
    // Large files can have thousands of occurrences of a single character.
    // Keep navigation complete without creating thousands of DOM wrappers.
    const visible = matches.length > 500 ? [current] : matches;
    const marks = DecorationSet.create(doc, visible.map((range) => Decoration.inline(range.from, range.to, {
      class: range === current ? "findMatch findCurrent" : "findMatch"
    })));
    view.setProps({ decorations: (state) => state.doc === doc ? marks : null });
    if (document.activeElement === input.current) {
      view.dom.querySelector(".findCurrent")?.scrollIntoView?.({ block: "center", inline: "nearest" });
    }
    return () => { if (!view.isDestroyed) view.setProps({ decorations: undefined }); };
  }, [doc, matches, current, view]);

  function move(step: number) {
    input.current?.focus();
    if (count) setIndex((active + step + count) % count);
  }

  function close() {
    if (current && !view.isDestroyed && view.state.doc === doc) {
      view.dispatch(view.state.tr.setSelection(TextSelection.create(doc, current.from, current.to)).setMeta("addToHistory", false));
    }
    onClose();
    view.focus();
  }

  return <div role="search" aria-label={t("find.label")} className="immersiveFind" onKeyDown={(event) => {
    if (composing(event.nativeEvent)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Enter" && event.target === input.current) {
      event.preventDefault();
      move(event.shiftKey ? -1 : 1);
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {
      event.preventDefault();
      input.current?.focus();
      input.current?.select();
    }
  }}>
    <div className="findQuery">
      <Search size={15} aria-hidden="true" />
      <input ref={input} aria-label={t("find.label")} placeholder={t("find.label")} value={query} spellCheck={false}
        onChange={(event) => { setQuery(event.currentTarget.value); setIndex(undefined); }} />
      <span role="status">{query && (count ? (active + 1) + " / " + count : t("find.empty"))}</span>
    </div>
    <button type="button" aria-label={t("find.prev")} {...shortcutHint("previousMatch", t("find.prev"))}
      disabled={!count} onClick={() => move(-1)}><ChevronUp size={16} /></button>
    <button type="button" aria-label={t("find.next")} {...shortcutHint("nextMatch", t("find.next"))}
      disabled={!count} onClick={() => move(1)}><ChevronDown size={16} /></button>
    <button type="button" aria-label={t("find.close")} {...shortcutHint("dismiss", t("find.close"))}
      onClick={close}><X size={16} /></button>
  </div>;
}
