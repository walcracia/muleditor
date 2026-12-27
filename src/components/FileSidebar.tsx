import { FileCode2, FileText, FolderOpen, X } from "lucide-react";
import type { DocumentTab } from "../types";
import type { Locale } from "../lib/i18n";
import { text } from "../lib/i18n";

interface FileSidebarProps {
  tabs: DocumentTab[];
  activeId: string;
  locale: Locale;
  onSelect: (id: string) => void;
  onClose: () => void;
}

export function FileSidebar({ tabs, activeId, locale, onSelect, onClose }: FileSidebarProps) {
  const workspaceRoot = tabs.find((tab) => tab.workspaceRoot)?.workspaceRoot;

  return (
    <aside id="workspacePanel" className="sidebar" aria-label={text(locale, "panel.workspace")}>
      <div className="panelHeader">
        <span className="panelHeaderTitle">
          <FolderOpen size={15} />
          {text(locale, "panel.workspace")}
        </span>
        <button
          type="button"
          className="panelCloseButton"
          onClick={onClose}
          title={text(locale, "panel.closeWorkspace")}
          aria-label={text(locale, "panel.closeWorkspace")}
        >
          <X size={14} />
        </button>
      </div>
      {workspaceRoot ? (
        <div className="workspaceSummary" title={workspaceRoot}>
          <span>{workspaceRoot}</span>
          <strong>
            {tabs.filter((tab) => tab.workspaceRoot === workspaceRoot).length} {text(locale, "common.files")}
          </strong>
        </div>
      ) : null}
      <div className="fileTree">
        {tabs.map((tab) => {
          const path = tab.path || tab.relativePath || tab.name;
          const secondary = tab.relativePath || path;
          const separator = Math.max(secondary.lastIndexOf("/"), secondary.lastIndexOf("\\"));
          const folder = separator > 0 ? secondary.slice(0, separator) : "";
          const Icon = tab.format === "markdown" ? FileText : FileCode2;
          return (
            <button
              type="button"
              className={tab.id === activeId ? "fileRow active" : "fileRow"}
              key={tab.id}
              title={path}
              aria-current={tab.id === activeId ? "true" : undefined}
              onClick={() => onSelect(tab.id)}
            >
              <Icon size={16} aria-hidden="true" />
              <span className="fileMain">
                <span className="fileName">
                  {tab.name}
                  {tab.dirty ? "*" : ""}
                </span>
                {folder && <span className="fileMeta"><bdi dir="ltr">{folder}</bdi></span>}
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
