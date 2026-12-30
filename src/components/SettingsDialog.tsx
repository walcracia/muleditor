import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { BookOpen, Code2, Copyright, Keyboard, LayoutPanelLeft, Monitor, Moon, ScrollText, Sun, X } from "lucide-react";
import { version } from "../../package.json";
import type { useDocumentFont } from "../lib/documentFont";
import { MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from "../lib/documentZoom";
import { fontNotices } from "../lib/fontNotices";
import { text, type Locale } from "../lib/i18n";
import type { PanelVisibility } from "../lib/panelVisibility";
import { bodySizeRange, codeSizeRange, defaults, lineHeights, measures, themes, type Preferences } from "../lib/preferences";
import { DocumentFontSelect } from "./DocumentFontSelect";
import { ShortcutReference } from "./ShortcutReference";

const sections = [
  ["reading", BookOpen], ["source", Code2], ["shortcuts", Keyboard], ["workspace", LayoutPanelLeft], ["licenses", Copyright]
] as const;
export type SettingsPage = typeof sections[number][0];
const themeIcons = { paper: ScrollText, light: Sun, dark: Moon, system: Monitor };
const lineLabels = ["settings.tight", "settings.normal", "settings.loose"] as const;
const zoomOptions = Array.from({ length: (MAX_ZOOM - MIN_ZOOM) / ZOOM_STEP + 1 }, (_, i) => MIN_ZOOM + i * ZOOM_STEP);
const notices = fontNotices();

interface SettingsProps {
  initialPage: SettingsPage;
  locale: Locale;
  preferences: Preferences;
  documentFont: ReturnType<typeof useDocumentFont>;
  panels: PanelVisibility;
  zoom: number;
  storageFailed: boolean;
  onUpdate: (patch: Partial<Preferences>) => void;
  onLocale: (locale: Locale) => void;
  onPanels: (panels: PanelVisibility) => void;
  onZoom: (zoom: number) => void;
  onDismiss: () => void;
}

function Choices<T extends string | number>({ label, options, value, onChange, render }: {
  label: string; options: readonly T[]; value: T; onChange: (v: T) => void;
  render: (option: T, index: number) => ReactNode;
}) {
  const name = useId();
  return (
    <div className="settingsRow" role="radiogroup" aria-label={label}>
      <span>{label}</span>
      <div className="settingsChoices">
        {options.map((option, i) => (
          <label key={option}>
            <input type="radio" name={name} value={option} checked={option === value} onChange={() => onChange(option)} />
            <span>{render(option, i)}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function TypeSize({ label, range: [min, max], value, onChange }: {
  label: string; range: readonly [number, number]; value: number; onChange: (value: number) => void;
}) {
  return (
    <label className="settingsRow">
      <span>{label}</span>
      <span className="sizeControl">
        <input aria-label={label} type="range" min={min} max={max} value={value}
          aria-valuetext={value + " px"} onChange={(event) => onChange(event.currentTarget.valueAsNumber)} />
        <span>{value} px</span>
      </span>
    </label>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="settingsRow">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.currentTarget.checked)} />
    </label>
  );
}

export function SettingsDialog({ initialPage, locale, preferences, documentFont, panels, zoom, storageFailed,
  onUpdate, onLocale, onPanels, onZoom, onDismiss }: SettingsProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState(initialPage);
  const t = (key: Parameters<typeof text>[1]) => text(locale, key);

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    const initialFocus = initialPage === "shortcuts" ? ".shortcutSearch input" : '[aria-selected="true"]';
    element.querySelector<HTMLElement>(initialFocus)?.focus();
    return () => element.close();
  }, []);

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const index = sections.findIndex(([id]) => id === page);
    const next = { Home: 0, End: sections.length - 1, ArrowDown: (index + 1) % sections.length,
      ArrowUp: (index + sections.length - 1) % sections.length }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setPage(sections[next][0]);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next].focus();
  }

  function reset() {
    if (page === "reading") {
      const { theme, measure, bodySize, lineHeight } = defaults;
      onUpdate({ theme, measure, bodySize, lineHeight });
      void documentFont.selectFont("system");
    } else if (page === "source") {
      const { codeSize, wordWrap, lineNumbers, minimap } = defaults;
      onUpdate({ codeSize, wordWrap, lineNumbers, minimap });
    } else if (page === "workspace") {
      onPanels({ workspace: true, problems: true, outline: true });
      onZoom(100);
      onLocale("zh");
    }
  }

  return (
    <dialog ref={dialog} className="settingsDialog" aria-labelledby="settingsHeading"
      onCancel={(event) => { event.preventDefault(); onDismiss(); }}
      onClick={(event) => {
        if (event.target !== dialog.current) return;
        const { left, top, right, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) onDismiss();
      }}>
      <div className="settingsNav">
        <h2 id="settingsHeading">{t("settings.title")}</h2>
        <div role="tablist" aria-label={t("settings.title")} aria-orientation="vertical" onKeyDown={navigate}>
          {sections.map(([id, Icon]) => (
            <button key={id} type="button" role="tab" id={"settings-" + id} aria-selected={page === id}
              aria-controls="settingsPanel" tabIndex={page === id ? 0 : -1} onClick={() => setPage(id)}>
              <Icon size={16} aria-hidden="true" />{id === "shortcuts" ? t("keys.tab") : t(`settings.${id}`)}
            </button>
          ))}
        </div>
        <small>MulEditor {version}</small>
      </div>
      <div className="settingsMain">
        <header>
          <h3>{t(`settings.${page}`)}</h3>
          <button type="button" aria-label={t("settings.close")} title={t("settings.close")} onClick={onDismiss}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div key={page} id="settingsPanel" role="tabpanel" aria-labelledby={"settings-" + page}>
          {page === "reading" && <>
            <Choices label={t("settings.theme")} options={themes} value={preferences.theme}
              onChange={(theme) => onUpdate({ theme })} render={(theme) => {
                const Icon = themeIcons[theme];
                return <><Icon size={15} aria-hidden="true" />{t(`settings.${theme}`)}</>;
              }} />
            <div className="typePreview" role="img" aria-label={t("settings.preview")}>
              <strong>{t("settings.sample")}</strong>
              <div>{t("settings.sampleLine")}</div>
            </div>
            <label className="settingsRow">
              <span>{t("font.label")}</span>
              <DocumentFontSelect locale={locale} documentFont={documentFont} />
            </label>
            {documentFont.loading && <p role="status">{t("font.loading")}</p>}
            {documentFont.failedFont && <p role="alert">{t("font.failed")}</p>}
            <TypeSize label={t("settings.size")} range={bodySizeRange} value={preferences.bodySize}
              onChange={(bodySize) => onUpdate({ bodySize })} />
            <Choices label={t("settings.lines")} options={lineHeights} value={preferences.lineHeight}
              onChange={(lineHeight) => onUpdate({ lineHeight })} render={(_, i) => t(lineLabels[i])} />
            <Choices label={t("settings.measure")} options={measures} value={preferences.measure}
              onChange={(measure) => onUpdate({ measure })} render={(measure) => t(`settings.${measure}`)} />
            <p>{t("settings.exportHint")}</p>
          </>}
          {page === "source" && <>
            <div className="codePreview" aria-hidden="true" style={{ fontSize: preferences.codeSize }}>
              {preferences.lineNumbers && <span>1</span>}<code># {t("settings.sourceSample")}</code>
            </div>
            <TypeSize label={t("settings.codeSize")} range={codeSizeRange} value={preferences.codeSize}
              onChange={(codeSize) => onUpdate({ codeSize })} />
            <Toggle label={t("settings.wrap")} checked={preferences.wordWrap} onChange={(wordWrap) => onUpdate({ wordWrap })} />
            <Toggle label={t("settings.lineNumbers")} checked={preferences.lineNumbers} onChange={(lineNumbers) => onUpdate({ lineNumbers })} />
            <Toggle label={t("settings.minimap")} checked={preferences.minimap} onChange={(minimap) => onUpdate({ minimap })} />
            <p>{t("settings.sourceHint")}</p>
          </>}
          {page === "workspace" && <>
            <Choices label={t("settings.language")} options={["zh", "en"] as const} value={locale} onChange={onLocale}
              render={(value) => value === "zh" ? "简体中文" : "English"} />
            <label className="settingsRow">
              <span>{t("settings.zoom")}</span>
              <select value={zoom} onChange={(event) => onZoom(Number(event.target.value))}>
                {zoomOptions.map((value) => <option key={value} value={value}>{value}%</option>)}
              </select>
            </label>
            <h4>{t("settings.panels")}</h4>
            {(["workspace", "problems", "outline"] as const).map((id) =>
              <Toggle key={id} label={t(`panel.${id}`)} checked={panels[id]}
                onChange={(value) => onPanels({ ...panels, [id]: value })} />)}
            <p>{t("settings.workspaceHint")}</p>
          </>}
          {page === "shortcuts" && <ShortcutReference locale={locale} />}
          {page === "licenses" && <>
            <p>{t("font.attribution")}</p>
            <textarea readOnly aria-label={t("font.licenseText")} value={notices} spellCheck={false} />
          </>}
        </div>
        {page !== "licenses" && page !== "shortcuts" && <footer>
          <span role={storageFailed ? "alert" : "status"}>{t(storageFailed ? "settings.failed" : "settings.auto")}</span>
          <button type="button" onClick={reset}>{t("settings.reset")}</button>
        </footer>}
      </div>
    </dialog>
  );
}
