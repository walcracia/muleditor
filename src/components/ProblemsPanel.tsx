import { AlertCircle, X } from "lucide-react";
import type { Diagnostic, DocumentTab } from "../types";
import type { Locale } from "../lib/i18n";
import { diagnosticMessage, diagnosticSourceLabel, severityLabel, text } from "../lib/i18n";

interface ProblemsPanelProps {
  diagnosticsByTab: Array<{ tab: DocumentTab; diagnostics: Diagnostic[] }>;
  locale: Locale;
  onClose: () => void;
}

export function ProblemsPanel({ diagnosticsByTab, locale, onClose }: ProblemsPanelProps) {
  const rows = diagnosticsByTab.flatMap(({ tab, diagnostics }) => diagnostics.map((diagnostic) => ({ tab, diagnostic })));

  return (
    <footer id="problemsPanel" className="bottomPanel" aria-label={text(locale, "panel.problems")}>
      <div className="panelHeader">
        <span className="panelHeaderTitle">
          <AlertCircle size={15} aria-hidden="true" />
          {text(locale, "panel.problems")}
          {rows.length > 0 && <span className="issueCount">{rows.length}</span>}
        </span>
        <button
          type="button"
          className="panelCloseButton problemsCloseButton"
          onClick={onClose}
          title={text(locale, "panel.closeProblems")}
          aria-label={text(locale, "panel.closeProblems")}
        >
          <X size={14} />
        </button>
      </div>
      <div className="problemRows">
        {rows.length ? (
          rows.map(({ tab, diagnostic }) => (
            <div className={`problemRow ${diagnostic.severity}`} key={`${tab.id}-${diagnostic.id}`}>
              <span className="problemSeverity">{severityLabel(diagnostic.severity, locale)}</span>
              <span className="problemMessage">{diagnosticMessage(diagnostic.message, locale)}</span>
              <span className="problemSource">{diagnosticSourceLabel(diagnostic.source, locale)}</span>
              <span className="problemFile">
                {tab.name}
                {diagnostic.line ? `:${diagnostic.line}` : ""}
              </span>
            </div>
          ))
        ) : (
          <div className="problemEmpty">{text(locale, "common.noProblems")}</div>
        )}
      </div>
    </footer>
  );
}
