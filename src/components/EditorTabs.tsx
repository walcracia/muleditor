import { X } from "lucide-react";
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import type { DocumentTab } from "../types";
import { text, type Locale } from "../lib/i18n";
import { ScrollStrip } from "./ScrollStrip";
import { shortcutHint } from "../lib/shortcuts";

interface EditorTabsProps {
  tabs: DocumentTab[];
  activeId: string;
  locale: Locale;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
}

export interface TabActions { closeActive(): void }

export const EditorTabs = forwardRef<TabActions, EditorTabsProps>(function EditorTabs({ tabs, activeId, locale, onSelect, onClose }, ref) {
  const confirm = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<string>();
  const target = tabs.find((tab) => tab.id === pending);

  useLayoutEffect(() => {
    if (pending) confirm.current?.showModal();
  }, [pending]);

  function close(tab: DocumentTab) {
    if (tabs.length <= 1 || pending) return;
    if (!tab.dirty) return onClose(tab.id);
    setPending(tab.id);
  }

  useImperativeHandle(ref, () => ({
    closeActive() {
      const active = tabs.find((tab) => tab.id === activeId);
      if (active) close(active);
    }
  }));

  return (
    <nav className="tabs" aria-label={text(locale, "tabs.openDocuments")}>
      <ScrollStrip className="tabStrip" locale={locale} activeId={activeId}>
        {tabs.map((tab) => (
          <div key={tab.id} className={tab.id === activeId ? "tab active" : "tab"} data-current={tab.id === activeId || undefined}>
            <button type="button" className="tabSelect" onClick={() => onSelect(tab.id)}
              aria-current={tab.id === activeId ? "true" : undefined} title={tab.path || tab.relativePath || tab.name}>
              <span className="tabName">{tab.name}{tab.dirty ? "*" : ""}</span>
            </button>
            {tabs.length > 1 && (
              <button type="button" className="tabClose" onClick={() => close(tab)}
                aria-label={text(locale, "tabs.close") + " " + tab.name}
                {...(tab.id === activeId ? shortcutHint("closeTab", text(locale, "tabs.close")) : { title: text(locale, "tabs.close") })}>
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </ScrollStrip>
      <dialog className="closeDocument" ref={confirm} aria-labelledby="discardHeading" onClose={() => setPending(undefined)}>
        <h2 id="discardHeading">{text(locale, "tabs.unsaved", { name: target?.name ?? "" })}</h2>
        <form method="dialog">
          <button type="submit">{text(locale, "tabs.cancel")}</button>
          <button type="button" className="discard" onClick={() => {
            confirm.current?.close();
            if (target) onClose(target.id);
          }}>{text(locale, "tabs.discard")}</button>
        </form>
      </dialog>
    </nav>
  );
});
