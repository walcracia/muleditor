import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { text, type Locale } from "../lib/i18n";

interface StripProps {
  children: ReactNode;
  className: string;
  locale: Locale;
  activeId?: string;
}

// Measure the full row, not the viewport reduced by the two arrow buttons.
export function ScrollStrip({ children, className, locale, activeId }: StripProps) {
  const row = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const items = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  function syncEdges() {
    const el = viewport.current!;
    setAtStart(el.scrollLeft <= 1);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
  }

  function revealCurrent() {
    const current = items.current?.querySelector("[data-current]");
    current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => {
      setOverflow(items.current!.offsetWidth > row.current!.clientWidth + 1);
      // Keep the whole tab (including its close button) visible after resizing
      // a window or toggling a panel. Manual scrolls don't trigger this.
      revealCurrent();
      syncEdges();
    });
    observer.observe(row.current!);
    observer.observe(viewport.current!);
    observer.observe(items.current!);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (activeId && overflow) revealCurrent();
  }, [activeId, overflow]);

  function step(direction: number) {
    const el = viewport.current!;
    el.scrollBy({ left: direction * Math.max(100, el.clientWidth * 0.7) });
  }

  return <div ref={row} className={className + " scrollStrip"}>
    {overflow && <button type="button" className="scrollStep" onClick={() => step(-1)} disabled={atStart}
      aria-label={text(locale, "nav.scrollLeft")} title={text(locale, "nav.scrollLeft")}>
      <ChevronLeft size={15} aria-hidden="true" />
    </button>}
    <div className="stripViewport" ref={viewport} onScroll={syncEdges}>
      <div className="stripItems" ref={items}>{children}</div>
    </div>
    {overflow && <button type="button" className="scrollStep" onClick={() => step(1)} disabled={atEnd}
      aria-label={text(locale, "nav.scrollRight")} title={text(locale, "nav.scrollRight")}>
      <ChevronRight size={15} aria-hidden="true" />
    </button>}
  </div>;
}
