import { Minus, Plus } from "lucide-react";
import type { DocumentTab } from "../types";
import type { Locale } from "../lib/i18n";
import { formatLabel, text } from "../lib/i18n";
import { MAX_ZOOM, MIN_ZOOM } from "../lib/documentZoom";
import { DOCUMENT_FONT_IDS, isDocumentFontId, isLocalDocumentFont, type useDocumentFont } from "../lib/documentFont";
import { FontLicenseInfo } from "./FontLicenseInfo";

interface StatusBarProps {
  tab: DocumentTab;
  issueCount: number;
  locale: Locale;
  status: string;
  zoom: number;
  documentFont: ReturnType<typeof useDocumentFont>;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
}

const statusFormats = [
  { format: "markdown", label: "MD" },
  { format: "html", label: "HTML" },
  { format: "xml", label: "XML" },
  { format: "yaml", label: "YAML" },
  { format: "json", label: "JSON" },
  { format: "spdx", label: "SPDX" }
] as const;

export function StatusBar({ tab, issueCount, locale, status, zoom, documentFont, onZoomIn, onZoomOut, onZoomReset }: StatusBarProps) {
  const lineCount = tab.content.split(/\r?\n/).length;
  const activeFormat = tab.format.startsWith("spdx-") ? "spdx" : tab.format;
  const filePath = tab.path || tab.relativePath || tab.name;
  return (
    <div className="statusBar">
      <span className="statusFilePath" title={filePath}>{filePath}</span>
      {status ? <span className="statusMessage" role="status" title={status}>{status}</span> : null}
      <span>{tab.dirty ? text(locale, "common.modified") : text(locale, "common.saved")}</span>
      {tab.format === "unknown" ? <span>{formatLabel(tab.format, locale)}</span> : null}
      <span>
        {lineCount} {text(locale, "common.lines")}
      </span>
      <span>{issueCount ? `${issueCount} ${text(locale, "common.issues")}` : text(locale, "common.clean")}</span>
      <span className="statusSupportedFormats" role="list" aria-label={text(locale, "toolbar.supportedFormats")} title={text(locale, "toolbar.supportedFormats")}>
        {statusFormats.map(({ format, label }) => (
          <span key={format} role="listitem" data-format={format}
            className={activeFormat === format ? "statusFormat active" : "statusFormat"}
            title={activeFormat === format ? formatLabel(tab.format, locale) : label}
            aria-current={activeFormat === format ? "true" : undefined}>
            {label}
          </span>
        ))}
      </span>
      <label className="statusFont" title={text(locale, "font.scope")}>
        <span>{text(locale, "font.label")}</span>
        <select aria-label={text(locale, "font.label")} value={documentFont.selectedFontId}
          disabled={tab.format !== "markdown"} aria-busy={documentFont.loading}
          onChange={(event) => { if (isDocumentFontId(event.target.value)) void documentFont.selectFont(event.target.value); }}>
          {DOCUMENT_FONT_IDS.map((id) => <option key={id} value={id}
            disabled={isLocalDocumentFont(id) && !documentFont.localFonts[id]}>
            {text(locale, `font.${id}`)}{isLocalDocumentFont(id) && !documentFont.localFonts[id] ? text(locale, "font.install") : ""}
          </option>)}
        </select>
      </label>
      <FontLicenseInfo locale={locale} />
      {documentFont.loading ? <span className="statusFontFeedback" role="status">{text(locale, "font.loading")}</span> : null}
      {documentFont.failedFont ? <span className="statusFontFeedback" role="alert" title={text(locale, "font.failed")}>
        {text(locale, "font.failed")}
      </span> : null}
      <div className="statusZoom" role="group" aria-label={text(locale, "zoom.label")}>
        <button type="button" onClick={onZoomOut} disabled={zoom <= MIN_ZOOM}
          aria-label={text(locale, "zoom.out")} title={text(locale, "zoom.outTitle")}>
          <Minus size={12} aria-hidden="true" />
        </button>
        <button type="button" className="statusZoomReset" onClick={onZoomReset}
          aria-label={text(locale, "zoom.reset")} title={text(locale, "zoom.resetTitle")}>
          {zoom}%
        </button>
        <button type="button" onClick={onZoomIn} disabled={zoom >= MAX_ZOOM}
          aria-label={text(locale, "zoom.in")} title={text(locale, "zoom.inTitle")}>
          <Plus size={12} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
