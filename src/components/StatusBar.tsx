import { Minus, Plus } from "lucide-react";
import type { DocumentTab } from "../types";
import type { Locale } from "../lib/i18n";
import { formatLabel, text } from "../lib/i18n";
import { MAX_ZOOM, MIN_ZOOM } from "../lib/documentZoom";

interface StatusBarProps {
  tab: DocumentTab;
  issueCount: number;
  locale: Locale;
  status: string;
  zoom: number;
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

export function StatusBar({ tab, issueCount, locale, status, zoom, onZoomIn, onZoomOut, onZoomReset }: StatusBarProps) {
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
