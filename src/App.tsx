import { useEffect, useMemo, useRef, useState, type CSSProperties, type SetStateAction } from "react";
import { DocumentPreview } from "./components/DocumentPreview";
import { EditorPane } from "./components/EditorPane";
import { EditorTabs, type TabActions } from "./components/EditorTabs";
import { useAppShortcuts } from "./lib/useAppShortcuts";
import { FileSidebar } from "./components/FileSidebar";
import { FormatNavigationBar } from "./components/FormatNavigationBar";
import { InspectorPane } from "./components/InspectorPane";
import { ImmersiveEditor } from "./components/ImmersiveEditor";
import type { ImmersiveToolbarState } from "./components/ImmersiveEditor";
import { ProblemsPanel } from "./components/ProblemsPanel";
import { StatusBar } from "./components/StatusBar";
import { SettingsDialog, type SettingsPage } from "./components/SettingsDialog";
import { Toolbar } from "./components/Toolbar";
import { analyzeDocument } from "./lib/analyze";
import { buildSmartExport, downloadTextFile } from "./lib/exporters";
import { registerBrowserMarkdownFiles } from "./lib/markdownResources";
import { getFormatAdapter } from "./lib/formatAdapters";
import {
  openDroppedPathsFromDesktop,
  listenDroppedPathsFromDesktop,
  listenOpenRequestsFromDesktop,
  pendingOpenRequestsFromDesktop,
  acknowledgeOpenRequestsFromDesktop,
  openStartupFilesFromDesktop,
  openTextFileFromDesktop,
  openTextFileAtPathFromDesktop,
  openLocalReferenceFromDesktop,
  openTextFolderFromDesktop,
  pickSavePath,
  saveTextFileToDesktop,
  isTauriRuntime,
  openHtmlPreviewInDesktop
} from "./lib/fileAccess";
import { detectFormat, extensionOf, isSupportedTextDocumentName } from "./lib/formats";
import { formatDocument } from "./lib/formatters";
import type { Locale } from "./lib/i18n";
import { formatLabel, text } from "./lib/i18n";
import { buildWorkspaceIndex, emptyFormatNavigation, resolveFragmentLine, resolveReference } from "./lib/workspace";
import { findOpenReferenceFile, localReferencePathKey, mergeReferenceFile, parseReferenceTarget } from "./lib/localReferences";
import { useDocumentZoom } from "./lib/documentZoom";
import { readingStyles, usePreferences } from "./lib/preferences";
import { documentFontStack, useDocumentFont } from "./lib/documentFont";
import { loadPanelVisibility, savePanelVisibility } from "./lib/panelVisibility";
import { startDesktopOpenRequests } from "./lib/desktopOpenRequests";
import { mergeExternalFiles, type OpenWorkspace } from "./lib/externalFiles";
import { addRecentFiles, loadRecentFiles, recentFileKey, removeRecentFile, saveRecentFiles, type RecentFile } from "./lib/recentFiles";
import type {
  DocumentAnalysis,
  DocumentFormat,
  DocumentTab,
  EditorCommand,
  EditorPositionHandle,
  OpenedTextFile,
  OutlineItem,
  OutlineNavigationCommand,
  PositionNavigationCommand,
  WorkspaceReference
} from "./types";

const initialTab: DocumentTab = {
  id: "initial-untitled-markdown",
  name: "untitled.md",
  content: "",
  originalContent: "",
  format: "markdown",
  dirty: false
};

interface ReferenceNavigation {
  requestId: number;
  sourceId: string;
  sourcePath?: string;
  targetId?: string;
  targetPath?: string;
  fragment?: string;
  rawTarget: string;
  mode: "immersive" | "source";
}

export function App() {
  const { zoom, changeZoom, resetZoom, selectZoom } = useDocumentZoom();
  const { preferences, theme, update, storageFailed } = usePreferences();
  const [settingsPage, setSettingsPage] = useState<SettingsPage>();
  const documentFont = useDocumentFont();
  const [{ tabs, activeId }, setWorkspace] = useState<OpenWorkspace>(() => ({ tabs: [initialTab], activeId: initialTab.id }));
  const tabsRef = useRef(tabs);
  tabsRef.current = tabs;
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;
  const recentFilesAvailable = isTauriRuntime();
  const [recentFiles, setRecentFiles] = useState<RecentFile[]>(() => recentFilesAvailable ? loadRecentFiles() : []);
  const [openingRecentPath, setOpeningRecentPath] = useState<string>();
  const [recentFileError, setRecentFileError] = useState<{ path: string; name: string; reason: string }>();
  const recentOpenPending = useRef(false);
  const [historyStorageFailed, setHistoryStorageFailed] = useState(false);
  const [locale, setLocale] = useState<Locale>(() => initialLocale());
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const [showEditor, setShowEditor] = useState(true);
  const [showPreview, setShowPreview] = useState(true);
  const [showDiff, setShowDiff] = useState(false);
  const [diffSourceId, setDiffSourceId] = useState<string>();
  const [panels, setPanels] = useState(loadPanelVisibility);
  const { workspace: showWorkspace, problems: showProblems, outline: showInspector } = panels;
  const [isDragActive, setIsDragActive] = useState(false);
  const [markdownResourceVersion, setMarkdownResourceVersion] = useState(0);
  const [status, setStatus] = useState(() => text(initialLocale(), "status.ready"));
  const [editorCommand, setEditorCommand] = useState<EditorCommand>();
  const [previewNavigation, setPreviewNavigation] = useState<OutlineNavigationCommand>();
  const [markdownModes, setMarkdownModes] = useState<Record<string, "immersive" | "source">>({});
  const [immersiveCommand, setImmersiveCommand] = useState<{ id: number; tabId: string; action: string }>();
  const [immersiveState, setImmersiveState] = useState<ImmersiveToolbarState>({ activeActions: [], canUndo: false, canRedo: false });
  const [sourceLoaded, setSourceLoaded] = useState(false);
  const [positionNavigation, setPositionNavigation] = useState<PositionNavigationCommand>();
  const [referenceNavigation, setReferenceNavigation] = useState<ReferenceNavigation>();
  const sourceEditorRef = useRef<EditorPositionHandle>(null);
  const immersiveEditorRef = useRef<EditorPositionHandle>(null);
  const tabActions = useRef<TabActions>(null);
  const commandSerial = useRef(0);
  const referenceRequestSerial = useRef(0);
  const lastMarkdownId = useRef(initialTab.id);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workspaceToggleRef = useRef<HTMLButtonElement>(null);
  const problemsToggleRef = useRef<HTMLButtonElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const startupFilesLoadedRef = useRef(false);
  const startupFilesPromiseRef = useRef<Promise<OpenedTextFile[]>>();
  const dragDepthRef = useRef(0);

  const activeTab = tabs.find((tab) => tab.id === activeId) ?? tabs[0];
  const baseAnalyses = useMemo(
    () => tabs.map((tab) => ({ tab, analysis: analyzeDocument(tab.format, tab.content) })),
    [tabs]
  );
  const workspaceIndex = useMemo(() => buildWorkspaceIndex(tabs), [tabs]);
  const analyses = useMemo(
    () =>
      baseAnalyses.map(({ tab, analysis }) => ({
        tab,
        analysis: mergeWorkspaceDiagnostics(analysis, workspaceIndex.byTabId[tab.id]?.diagnostics ?? [])
      })),
    [baseAnalyses, workspaceIndex]
  );
  const activeAnalysis = analyses.find((entry) => entry.tab.id === activeTab.id)?.analysis ?? analyzeDocument(activeTab.format, activeTab.content);
  const activeFormatNav = workspaceIndex.byTabId[activeTab.id] ?? emptyFormatNavigation(activeTab.format);
  const isMarkdown = activeTab.format === "markdown";
  if (isMarkdown) lastMarkdownId.current = activeTab.id;
  const immersiveTab = isMarkdown ? activeTab : tabs.find((tab) => tab.id === lastMarkdownId.current && tab.format === "markdown");
  const markdownMode = markdownModes[activeTab.id] ?? "immersive";
  const showImmersive = isMarkdown && markdownMode === "immersive" && !showDiff;
  const showSourcePane = isMarkdown ? markdownMode === "source" || showDiff : showEditor;
  const showDocumentPreview = !isMarkdown && showPreview && !showDiff;
  const editorSplitClass = showSourcePane && showDocumentPreview ? "editorSplit withPreview" : !showSourcePane && showDocumentPreview ? "editorSplit previewOnly" : "editorSplit";

  useEffect(() => {
    if (showSourcePane) setSourceLoaded(true);
  }, [showSourcePane]);

  useEffect(() => {
    if (!recentFilesAvailable) return;
    setHistoryStorageFailed(!saveRecentFiles(recentFiles));
  }, [recentFiles, recentFilesAvailable]);

  useEffect(() => {
    if (!recentFilesAvailable || !activeTab.path) return;
    setRecentFiles((current) => addRecentFiles(current, [{ path: activeTab.path, name: activeTab.name }]));
  }, [activeTab.id, activeTab.path, activeTab.name, recentFilesAvailable]);

  useEffect(() => {
    folderInputRef.current?.setAttribute("webkitdirectory", "");
    folderInputRef.current?.setAttribute("directory", "");
  }, []);

  useEffect(() => {
    try { localStorage.setItem("muleditor.locale", locale); } catch { /* Keep preferences in memory when storage is unavailable. */ }
  }, [locale]);

  useEffect(() => { savePanelVisibility(panels); }, [panels]);

  function togglePanel(id: keyof typeof panels) {
    setPanels((current) => ({ ...current, [id]: !current[id] }));
  }

  function focusTab(tab: DocumentTab) {
    if (showDiff) return;
    const command = { id: ++commandSerial.current, tabId: tab.id };
    if (tab.format === "markdown" && markdownModes[tab.id] !== "source") {
      setImmersiveCommand({ ...command, action: "focus" });
    } else if (showEditor || tab.format === "markdown") {
      setEditorCommand({ ...command, kind: "focus" });
    }
  }

  const handleShortcut = useAppShortcuts((command) => {
    switch (command) {
      case "newFile": {
        const tab = handleNew("markdown");
        setImmersiveCommand({ id: ++commandSerial.current, tabId: tab.id, action: "focus" });
        break;
      }
      case "open": void handleOpen(); break;
      case "save": void handleSave(); break;
      case "saveAs": void handleSaveAs(); break;
      case "export": void handleExport(); break;
      case "closeTab": tabActions.current?.closeActive(); break;
      case "nextTab":
      case "previousTab": {
        if (tabs.length === 1) break;
        const direction = command === "nextTab" ? 1 : -1;
        const next = tabs[(tabs.indexOf(activeTab) + direction + tabs.length) % tabs.length];
        setActiveId(next.id);
        focusTab(next);
        break;
      }
      case "toggleMode":
        if (!isMarkdown || showDiff) return false;
        handleMarkdownModeChange(showImmersive ? "source" : "immersive");
        break;
      case "workspace": case "problems": case "outline": togglePanel(command); break;
      case "zoomIn": changeZoom(1); break;
      case "zoomOut": changeZoom(-1); break;
      case "zoomReset": resetZoom(); break;
      case "settings": setSettingsPage("reading"); break;
      case "shortcuts": setSettingsPage("shortcuts"); break;
      case "find": {
        if (showDiff || (!showImmersive && !showSourcePane)) return false;
        const target = { id: ++commandSerial.current, tabId: activeTab.id };
        if (showImmersive) setImmersiveCommand({ ...target, action: "find" });
        else setEditorCommand({ ...target, kind: "find" });
        break;
      }
    }
    return true;
  });

  useEffect(() => {
    if (diffSourceId && (!showDiff || diffSourceId === activeTab.id || !tabs.some((tab) => tab.id === diffSourceId))) {
      setDiffSourceId(undefined);
    }
  }, [activeTab.id, diffSourceId, showDiff, tabs]);

  useEffect(() => {
    if (!isTauriRuntime()) return;
    return startDesktopOpenRequests({
      listen: listenOpenRequestsFromDesktop,
      readStartup: () => startupFilesPromiseRef.current ??= openStartupFilesFromDesktop(),
      pending: pendingOpenRequestsFromDesktop,
      acknowledge: acknowledgeOpenRequestsFromDesktop,
      openStartup: (files) => {
        if (startupFilesLoadedRef.current) return;
        startupFilesLoadedRef.current = true;
        appendExternalFiles(files, "first");
      },
      openPaths: openExternalPaths,
      onError: (error) => setStatus(errorMessage(error))
    });
  }, []);

  useEffect(() => {
    if (!isTauriRuntime()) return;

    let disposed = false;
    let unlisten: (() => void) | undefined;

    listenDroppedPathsFromDesktop({
      onActiveChange: (active) => setIsDragActive(active),
      onDrop: async (paths) => {
        try {
          await openDroppedPaths(paths);
        } catch (error) {
          setStatus(errorMessage(error));
        }
      }
    })
      .then((nextUnlisten) => {
        if (disposed) {
          nextUnlisten();
          return;
        }

        unlisten = nextUnlisten;
      })
      .catch((error) => setStatus(errorMessage(error)));

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, [locale]);

  useEffect(() => {
    if (!referenceNavigation) return;
    setReferenceNavigation(undefined);
    if (referenceNavigation.requestId !== referenceRequestSerial.current) return;
    const source = tabs.find((tab) => tab.id === referenceNavigation.sourceId);
    if (!source || (referenceNavigation.sourcePath && (!source.path ||
      localReferencePathKey(source.path) !== localReferencePathKey(referenceNavigation.sourcePath)))) return;
    const target = referenceNavigation.targetPath
      ? findOpenReferenceFile(tabs, referenceNavigation.targetPath)
      : tabs.find((tab) => tab.id === referenceNavigation.targetId);
    // A delayed disk read must not move a different, newly selected document.
    if (!target || activeId !== target.id) return;

    setShowEditor(true);
    setShowDiff(false);
    setDiffSourceId(undefined);
    setMarkdownModes((current) => ({ ...current, [target.id]: referenceNavigation.mode }));
    setPreviewNavigation(undefined);
    const line = referenceNavigation.fragment === undefined ? 1 : resolveFragmentLine(target, referenceNavigation.fragment);
    if (line === undefined) {
      setEditorCommand(undefined);
      setPositionNavigation(undefined);
      setStatus(text(localeRef.current, "status.referenceAnchorMissing", {
        target: referenceNavigation.rawTarget, fragment: referenceNavigation.fragment ?? ""
      }));
      return;
    }
    const id = ++commandSerial.current;
    setEditorCommand({ id, tabId: target.id, kind: "goTo", line });
    setPositionNavigation(referenceNavigation.mode === "immersive" && target.format === "markdown"
      ? { id, tabId: target.id, line, column: 1 } : undefined);
    setStatus(text(localeRef.current, "status.openedReference", { target: referenceNavigation.rawTarget }));
  }, [referenceNavigation, tabs, activeId]);

  function setTabs(update: SetStateAction<DocumentTab[]>) {
    setWorkspace((current) => {
      const nextTabs = typeof update === "function" ? update(current.tabs) : update;
      return nextTabs === current.tabs ? current : { ...current, tabs: nextTabs };
    });
  }

  function setActiveId(id: string) {
    referenceRequestSerial.current += 1;
    setWorkspace((current) => current.activeId === id ? current : { ...current, activeId: id });
  }

  function upsertOpenedFile(file: OpenedTextFile) {
    upsertOpenedFiles([file]);
  }

  function rememberRecentFile(file: { path?: string; name: string }) {
    if (recentFilesAvailable && file.path) setRecentFiles((current) => addRecentFiles(current, [file]));
  }

  function appendExternalFiles(files: OpenedTextFile[], activate: "first" | "last" = "last") {
    if (!files.length) return;
    referenceRequestSerial.current += 1;
    rememberRecentFile(files[activate === "first" ? 0 : files.length - 1]);
    setWorkspace((current) => mergeExternalFiles(current, files, initialTab.id, activate));
    setShowDiff(false);
    setDiffSourceId(undefined);
    setStatus("");
  }

  async function openExternalPaths(paths: string[], isActive: () => boolean) {
    let failure: unknown;
    for (const path of paths) {
      if (!isActive()) return;
      // Focus live work immediately, even if the file is no longer readable.
      // Recheck current state rather than a captured tab: Save As can change its path.
      setWorkspace((current) => {
        const existing = current.tabs.find((tab) => tab.path && recentFileKey(tab.path) === recentFileKey(path));
        return existing ? { ...current, activeId: existing.id } : current;
      });
      setShowDiff(false);
      setDiffSourceId(undefined);
      try {
        const files = await openDroppedPathsFromDesktop([path]);
        if (!isActive()) return;
        appendExternalFiles(files);
        if (!files.length) setStatus(text(localeRef.current, "status.noSupportedFiles"));
      } catch (error) {
        failure = error;
      }
    }
    if (failure !== undefined) throw failure;
  }

  function upsertOpenedFiles(files: OpenedTextFile[]) {
    if (!files.length) return;
    rememberRecentFile(files[files.length - 1]);
    const nextTabs = files.map(openedFileToTab);
    const nextActiveId = nextTabs[nextTabs.length - 1].id;

    setTabs((current) => {
      const merged = isUntouchedInitialWorkspace(current) ? [] : [...current];
      for (const tab of nextTabs) {
        const existingIndex = merged.findIndex((item) => item.id === tab.id || (tab.path && item.path === tab.path));
        if (existingIndex < 0) {
          merged.push(tab);
        } else if (!merged[existingIndex].dirty) {
          // Reopening a path (including Ctrl+O) must not replace unsaved edits.
          merged[existingIndex] = tab;
        }
      }
      return merged;
    });
    setActiveId(nextActiveId);
    setDiffSourceId(undefined);
    setStatus("");
  }

  function handleNew(format: DocumentFormat) {
    const adapter = getFormatAdapter(format);
    const existingTabs = isUntouchedInitialWorkspace(tabs) ? [] : tabs;
    const name = uniqueUntitledName(adapter.defaultName, existingTabs);
    const content = adapter.defaultContent();
    const tab: DocumentTab = {
      id: `new-${Date.now()}-${existingTabs.length}`,
      name,
      content,
      originalContent: "",
      format: adapter.format,
      dirty: true
    };

    setTabs((current) => (isUntouchedInitialWorkspace(current) ? [tab] : [...current, tab]));
    setActiveId(tab.id);
    setShowDiff(false);
    setDiffSourceId(undefined);
    setStatus("");
    return tab;
  }

  function openedFileToTab(file: OpenedTextFile): DocumentTab {
    const format = detectFormat(file.name, file.content);
    const existing = file.path
      ? tabsRef.current.find((tab) => tab.path && recentFileKey(tab.path) === recentFileKey(file.path!))
      : undefined;
    let id = existing?.id ?? file.path ?? file.relativePath ?? `${file.name}-${Date.now()}`;
    // Save As keeps the editor's identity/history, so an old path may now name
    // a different open document. Reopening that path must get its own tab.
    if (file.path && !existing && tabsRef.current.some((tab) => tab.id === id)) id = `reopened-${++commandSerial.current}-${Date.now()}`;
    return {
      id,
      name: file.name,
      path: file.path,
      relativePath: file.relativePath,
      workspaceRoot: file.workspaceRoot,
      content: file.content,
      originalContent: file.content,
      format,
      dirty: false
    };
  }

  async function handleOpen() {
    if (isTauriRuntime()) {
      try {
        const file = await openTextFileFromDesktop();
        if (file) upsertOpenedFile(file);
      } catch (error) {
        setStatus(errorMessage(error));
      }
      return;
    }

    fileInputRef.current?.click();
  }

  async function handleOpenRecent(file: RecentFile) {
    if (!recentFilesAvailable || recentOpenPending.current) return false;
    setRecentFileError(undefined);
    const findOpenTab = () => tabsRef.current.find((tab) => tab.path && recentFileKey(tab.path) === recentFileKey(file.path));
    const focusOpenTab = (tab: DocumentTab) => {
      setActiveId(tab.id);
      setShowDiff(false);
      rememberRecentFile(tab);
      setStatus("");
    };
    const existing = findOpenTab();
    if (existing) { focusOpenTab(existing); return true; }
    recentOpenPending.current = true;
    setOpeningRecentPath(file.path);
    try {
      const opened = await openTextFileAtPathFromDesktop(file.path);
      const nowOpen = findOpenTab();
      if (nowOpen) focusOpenTab(nowOpen);
      else upsertOpenedFile(opened);
      return true;
    } catch (error) {
      const reason = errorMessage(error);
      setRecentFileError({ path: file.path, name: file.name, reason });
      setStatus(text(locale, "history.openFailed", { name: file.name, reason }));
      return false;
    } finally {
      recentOpenPending.current = false;
      setOpeningRecentPath(undefined);
    }
  }

  async function handleOpenFolder() {
    if (isTauriRuntime()) {
      try {
        const files = await openTextFolderFromDesktop();
        upsertOpenedFiles(files);
        if (!files.length) setStatus(text(locale, "status.noSupportedFiles"));
      } catch (error) {
        setStatus(errorMessage(error));
      }
      return;
    }

    folderInputRef.current?.click();
  }

  async function handleBrowserFile(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    await upsertBrowserFiles(files);
  }

  async function handleBrowserFolder(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    await upsertBrowserFiles(files, true);
  }

  async function upsertBrowserFiles(files: File[], fromFolder = false) {
    if (!files.length) return;
    registerBrowserMarkdownFiles(files);
    setMarkdownResourceVersion((version) => version + 1);
    const supportedFiles = files.filter((file) => isSupportedTextDocumentName(file.name));
    if (!supportedFiles.length) {
      setStatus(text(locale, "status.noSupportedFiles"));
      return;
    }

    const openedFiles = await Promise.all(
      supportedFiles.map(async (file) => ({
        name: file.name,
        relativePath: fromFolder ? file.webkitRelativePath || file.name : file.name,
        workspaceRoot: fromFolder ? browserWorkspaceRoot(file.webkitRelativePath) : undefined,
        content: await file.text()
      }))
    );
    upsertOpenedFiles(openedFiles);
  }

  async function openDroppedPaths(paths: string[]) {
    if (!paths.length) return;

    const files = await openDroppedPathsFromDesktop(paths);
    upsertOpenedFiles(files);
    if (!files.length) setStatus(text(locale, "status.noSupportedFiles"));
  }

  async function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragActive(false);

    if (isTauriRuntime()) return;

    const files = Array.from(event.dataTransfer.files ?? []);
    try {
      await upsertBrowserFiles(files);
    } catch (error) {
      setStatus(errorMessage(error));
    }
  }

  function handleDragEnter(event: React.DragEvent<HTMLDivElement>) {
    if (!hasDraggedFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragActive(true);
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    if (!hasDraggedFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "copy";
    setIsDragActive(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    if (!hasDraggedFiles(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragActive(false);
    }
  }

  function updateActiveContent(content: string) {
    updateTabContent(activeTab.id, content);
  }

  function updateTabContent(tabId: string, content: string) {
    setTabs((current) => {
      if (!current.some((tab) => tab.id === tabId && tab.content !== content)) return current;
      return current.map((tab) =>
        tab.id === tabId
          ? {
              ...tab,
              content,
              dirty: content !== tab.originalContent,
              format: detectFormat(tab.name, content)
            }
          : tab
      );
    });
  }

  async function handleSave() {
    if (!activeTab.path || !isTauriRuntime()) {
      await handleSaveAs();
      return;
    }

    try {
      await saveTextFileToDesktop(activeTab.path, activeTab.content);
      rememberRecentFile(activeTab);
      markSaved(activeTab, activeTab.path);
      setStatus("");
    } catch (error) {
      setStatus(errorMessage(error));
    }
  }

  async function handleSaveAs() {
    if (!isTauriRuntime()) {
      downloadTextFile({
        name: activeTab.name,
        content: activeTab.content,
        mimeType: "text/plain"
      });
      markSaved(activeTab);
      setStatus(text(locale, "status.downloaded", { name: activeTab.name }));
      return;
    }

    try {
      const path = await pickSavePath(activeTab.path || activeTab.name);
      if (!path) return;
      await saveTextFileToDesktop(path, activeTab.content);
      rememberRecentFile({ path, name: fileNameFromPath(path) });
      markSaved(activeTab, path);
      setStatus("");
    } catch (error) {
      setStatus(errorMessage(error));
    }
  }

  async function handleExport() {
    try {
      if (activeTab.format === "markdown" && documentFont.loading) {
        throw new Error(text(locale, "font.waitExport"));
      }
      setStatus(text(locale, "status.exporting", { name: activeTab.name }));
      const payload = await buildSmartExport(activeTab, {
        documentFont: documentFont.fontId,
        preferences,
        theme,
        lang: locale === "zh" ? "zh-CN" : "en",
        errorLabel: text(locale, "preview.mermaidError")
      });

      if (isTauriRuntime()) {
        const path = await pickSavePath(payload.name);
        if (!path) {
          setStatus(text(locale, "status.ready"));
          return;
        }
        await saveTextFileToDesktop(path, payload.content);
      } else {
        downloadTextFile(payload);
      }

      setStatus(text(locale, "status.exported", { name: payload.name }));
    } catch (error) {
      setStatus(text(locale, "status.exportFailed", { reason: errorMessage(error) }));
    }
  }

  async function handleFormat() {
    try {
      const formatted = await formatDocument(activeTab.format, activeTab.content);
      updateActiveContent(formatted);
      setStatus(text(locale, "status.formatted", { name: activeTab.name }));
    } catch (error) {
      setStatus(errorMessage(error));
    }
  }

  function handleValidate() {
    const issueCount = activeAnalysis.diagnostics.length;
    setStatus(issueCount ? text(locale, "status.validationIssues", { count: issueCount }) : text(locale, "status.validationClean"));
  }

  async function handleOpenHtmlPreview() {
    if (activeTab.format !== "html") {
      setStatus(text(locale, "status.htmlPreviewOnly"));
      return;
    }

    try {
      if (isTauriRuntime()) {
        await openHtmlPreviewInDesktop(activeTab.name, activeTab.content, activeTab.path);
      } else {
        openHtmlPreviewInBrowser(activeTab.name, activeTab.content);
      }
      setStatus(text(locale, "status.openedHtmlPreview", { name: activeTab.name }));
    } catch (error) {
      setStatus(errorMessage(error));
    }
  }

  function handleGoToLine(tabId: string, line: number) {
    setActiveId(tabId);
    setShowEditor(true);
    setShowDiff(false);
    setMarkdownModes((current) => ({ ...current, [tabId]: "source" }));
    setEditorCommand({ id: Date.now(), tabId, kind: "goTo", line });
  }

  function handleSelectOutlineItem(item: OutlineItem) {
    const commandId = Date.now();

    if (item.line && !showImmersive && (showSourcePane || showDiff)) {
      setShowDiff(false);
      setEditorCommand({ id: commandId, tabId: activeTab.id, kind: "goTo", line: item.line });
    }

    if (showPreview || showImmersive) {
      setPreviewNavigation({ id: commandId, tabId: activeTab.id, outlineId: item.id });
    }
  }

  async function handleOpenReference(reference: WorkspaceReference, preferredMode: "immersive" | "source" = "source") {
    const requestId = ++referenceRequestSerial.current;
    const source = tabsRef.current.find((tab) => tab.id === reference.fromTabId);
    const target = parseReferenceTarget(reference.rawTarget);
    if (!source || !target) {
      setStatus(text(localeRef.current, "status.referenceUnsupported", { target: reference.rawTarget }));
      return;
    }
    const navigation: ReferenceNavigation = {
      requestId, sourceId: source.id, sourcePath: source.path,
      fragment: target.fragment, rawTarget: reference.rawTarget, mode: preferredMode
    };
    const resolved = resolveReference(reference, tabsRef.current);
    if (resolved.resolvedTabId) {
      setWorkspace((current) => ({ ...current, activeId: resolved.resolvedTabId! }));
      setReferenceNavigation({ ...navigation, targetId: resolved.resolvedTabId });
      return;
    }
    if (!target.path) {
      setStatus(text(localeRef.current, "status.referenceAnchorMissing", { target: reference.rawTarget, fragment: target.fragment ?? "" }));
      return;
    }
    if (!isTauriRuntime() || !source.path) {
      setStatus(text(localeRef.current, isTauriRuntime() ? "status.referenceSaveSource" : "status.referenceChooseFiles", { target: reference.rawTarget }));
      return;
    }
    setStatus(text(localeRef.current, "status.openingReference", { target: reference.rawTarget }));
    const stillCurrent = () => requestId === referenceRequestSerial.current && activeIdRef.current === source.id &&
      tabsRef.current.some((tab) => tab.id === source.id && tab.path && localReferencePathKey(tab.path) === localReferencePathKey(source.path!));
    try {
      const encodedTarget = `${target.path}${target.fragment === undefined ? "" : `#${target.fragment}`}`;
      const file = await openLocalReferenceFromDesktop(source.path, encodedTarget);
      if (!stillCurrent()) return;
      setWorkspace((current) => current.activeId === source.id && requestId === referenceRequestSerial.current &&
        current.tabs.some((tab) => tab.id === source.id && tab.path && localReferencePathKey(tab.path) === localReferencePathKey(source.path!))
        ? mergeReferenceFile(current, file, initialTab.id) : current);
      rememberRecentFile(file);
      setReferenceNavigation({ ...navigation, targetPath: file.path });
    } catch (error) {
      if (!stillCurrent()) return;
      const failure = error && typeof error === "object" ? error as { kind?: string; message?: string } : undefined;
      const key = failure?.kind === "missing" ? "status.referenceMissing"
        : failure?.kind === "unsupported" ? "status.referenceUnsupported"
        : failure?.kind === "invalid" ? "status.referenceInvalid"
        : failure?.kind === "tooLarge" ? "status.referenceTooLarge" : "status.referenceUnavailable";
      setStatus(text(localeRef.current, key, { target: reference.rawTarget, reason: failure?.message ?? errorMessage(error) }));
    }
  }

  function handleOpenPreviewLink(href: string) {
    void handleOpenReference({
      id: `clicked-${++commandSerial.current}`, fromTabId: activeTab.id,
      label: "Link", kind: "link", rawTarget: href, status: "unresolved"
    }, "immersive");
  }

  function handleInsertSnippet(snippetText: string) {
    setShowEditor(true);
    setShowDiff(false);
    setEditorCommand({ id: Date.now(), tabId: activeTab.id, kind: "insert", text: snippetText });
    setStatus(text(locale, "status.insertedSnippet", { format: formatLabel(activeTab.format, locale) }));
  }

  function handleMarkdownModeChange(mode: "immersive" | "source") {
    if (isMarkdown && mode !== markdownMode) {
      const position = !showDiff
        ? (markdownMode === "source" ? sourceEditorRef.current : immersiveEditorRef.current)?.getPosition()
        : undefined;
      const navigation = position ? { id: ++commandSerial.current, tabId: activeTab.id, ...position } : undefined;
      setPositionNavigation(mode === "immersive" ? navigation : undefined);
      setEditorCommand(mode === "source" && navigation ? { ...navigation, kind: "goTo" } : undefined);
    }
    setMarkdownModes((current) => ({ ...current, [activeTab.id]: mode }));
    setShowDiff(false);
  }

  function handleMarkdownAction(action: string, snippet?: string) {
    if (showDiff) return;
    const id = ++commandSerial.current;
    if (showImmersive) {
      setImmersiveCommand({ id, tabId: activeTab.id, action });
    } else {
      setEditorCommand({ id, tabId: activeTab.id, kind: "format", action, text: snippet });
    }
  }

  function changeLocale(next: Locale) {
    if (next === locale) return;
    setLocale(next);
    setStatus(text(next, "status.languageChanged"));
  }

  function handleToggleEditor() {
    setShowEditor((current) => {
      const next = !current;
      if (!next) {
        setShowPreview(true);
        setShowDiff(false);
      }
      return next;
    });
  }

  function handleTogglePreview() {
    setShowPreview((current) => {
      const next = !current;
      if (!next) {
        setShowEditor(true);
      } else {
        setShowDiff(false);
      }
      return next;
    });
  }

  function handleToggleDiff() {
    setShowDiff((current) => {
      const next = !current;
      if (next) {
        setShowEditor(true);
      }
      return next;
    });
  }

  function handleClose(id: string) {
    if (tabs.length <= 1) return;
    const index = tabs.findIndex((tab) => tab.id === id);
    const nextTabs = tabs.filter((tab) => tab.id !== id);
    setTabs(nextTabs);
    if (diffSourceId === id) setDiffSourceId(undefined);
    if (activeId === id) {
      const next = nextTabs[Math.max(0, index - 1)];
      setActiveId(next.id);
      focusTab(next);
    }
  }

  function markSaved(saved: DocumentTab, path?: string) {
    // Only the snapshot handed to the filesystem was saved. Later edits stay dirty.
    setTabs((current) =>
      current.map((tab) =>
        tab.id === saved.id
          ? {
              ...tab,
              path: path || tab.path,
              name: path ? fileNameFromPath(path) : tab.name,
              originalContent: saved.content,
              dirty: tab.content !== saved.content
            }
          : tab
      )
    );
  }

  return (
    <div
      className={`appShell${isDragActive ? " dragActive" : ""}${showProblems ? "" : " problemsClosed"}`}
      data-document-font={documentFont.fontId}
      data-theme={theme}
      data-measure={preferences.measure}
      style={{ "--document-font-family": documentFontStack(documentFont.fontId), ...readingStyles(preferences) } as CSSProperties}
      lang={locale === "zh" ? "zh-CN" : "en"}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {isDragActive ? (
        <div className="dropOverlay" aria-hidden="true">
          <div className="dropOverlayPanel">{text(locale, "drop.openFiles")}</div>
        </div>
      ) : null}
      <Toolbar
        activeFormat={activeTab.format}
        locale={locale}
        showEditor={showEditor}
        showPreview={showPreview}
        showDiff={showDiff}
        showInspector={showInspector}
        showWorkspace={showWorkspace}
        showProblems={showProblems}
        totalIssueCount={analyses.reduce((total, { analysis }) => total + analysis.diagnostics.length, 0)}
        onToggleWorkspace={() => togglePanel("workspace")}
        onToggleProblems={() => togglePanel("problems")}
        workspaceToggleRef={workspaceToggleRef}
        problemsToggleRef={problemsToggleRef}
        markdownMode={markdownMode}
        onMarkdownModeChange={handleMarkdownModeChange}
        onNew={handleNew}
        onOpen={handleOpen}
        recentFiles={recentFiles}
        recentFilesAvailable={recentFilesAvailable}
        historyStorageFailed={historyStorageFailed}
        openingRecentPath={openingRecentPath}
        recentFileError={recentFileError ? {
          path: recentFileError.path,
          message: text(locale, "history.openFailed", { name: recentFileError.name, reason: recentFileError.reason })
        } : undefined}
        onOpenRecent={handleOpenRecent}
        onRemoveRecent={(path) => {
          setRecentFiles((current) => removeRecentFile(current, path));
          if (recentFileError && recentFileKey(recentFileError.path) === recentFileKey(path)) setRecentFileError(undefined);
        }}
        onClearRecent={() => { setRecentFiles([]); setRecentFileError(undefined); }}
        onOpenFolder={handleOpenFolder}
        onSave={handleSave}
        onSaveAs={handleSaveAs}
        onExport={handleExport}
        onFormat={handleFormat}
        onValidate={handleValidate}
        onToggleEditor={handleToggleEditor}
        onTogglePreview={handleTogglePreview}
        onToggleDiff={handleToggleDiff}
        onToggleInspector={() => togglePanel("outline")}
        onToggleLocale={() => changeLocale(locale === "zh" ? "en" : "zh")}
        onSettings={() => setSettingsPage("reading")}
      />

      <main className={`workbench${showInspector ? "" : " inspectorClosed"}${showWorkspace ? "" : " workspaceClosed"}`}>
        {showWorkspace ? <FileSidebar tabs={tabs} activeId={activeTab.id} locale={locale} onSelect={setActiveId}
          onClose={() => { setPanels((current) => ({ ...current, workspace: false })); workspaceToggleRef.current?.focus(); }} /> : null}
        <section className="editorRegion">
          <EditorTabs ref={tabActions} tabs={tabs} activeId={activeTab.id} locale={locale} onSelect={setActiveId} onClose={handleClose} />
          <FormatNavigationBar
            tab={activeTab}
            info={activeFormatNav}
            locale={locale}
            onGoToLine={handleGoToLine}
            onOpenReference={handleOpenReference}
            onInsertSnippet={handleInsertSnippet}
            onMarkdownAction={handleMarkdownAction}
            immersiveState={showImmersive ? immersiveState : undefined}
            readOnly={showDiff}
          />
          <div className={editorSplitClass}>
            {immersiveTab ? (
              <div className="editorSurface" hidden={!showImmersive}>
                <ImmersiveEditor
                  ref={immersiveEditorRef}
                  zoom={zoom}
                  tab={immersiveTab}
                  locale={locale}
                  active={showImmersive}
                  resourceVersion={markdownResourceVersion}
                  command={immersiveCommand?.tabId === immersiveTab.id ? immersiveCommand : undefined}
                  navigation={previewNavigation}
                  positionNavigation={positionNavigation}
                  onChange={(content) => updateTabContent(immersiveTab.id, content)}
                  onOpenLocalLink={handleOpenPreviewLink}
                  onStateChange={setImmersiveState}
                />
              </div>
            ) : null}
            {sourceLoaded || showSourcePane ? (
              <div className="editorSurface" hidden={!showSourcePane}>
                <EditorPane
                  ref={sourceEditorRef}
                  preferences={preferences}
                  theme={theme}
                  zoom={zoom}
                  tab={activeTab}
                  tabs={tabs}
                  active={showSourcePane}
                  showDiff={showDiff}
                  diffSourceId={diffSourceId}
                  locale={locale}
                  command={editorCommand}
                  onChange={updateActiveContent}
                  onDiffSourceChange={setDiffSourceId}
                />
              </div>
            ) : null}
            {showDocumentPreview ? (
              <DocumentPreview
                zoom={zoom}
                onZoomStep={changeZoom}
                onShortcut={handleShortcut}
                tab={activeTab}
                analysis={activeAnalysis}
                locale={locale}
                navigation={previewNavigation}
                resourceVersion={markdownResourceVersion}
                onOpenLocalLink={handleOpenPreviewLink}
                onOpenHtmlPreview={handleOpenHtmlPreview}
              />
            ) : null}
          </div>
        </section>
        {showInspector ? (
          <InspectorPane
            analysis={activeAnalysis}
            locale={locale}
            onClose={() => setPanels((current) => ({ ...current, outline: false }))}
            onSelectOutlineItem={handleSelectOutlineItem}
          />
        ) : null}
      </main>

      {showProblems ? <ProblemsPanel diagnosticsByTab={analyses.map(({ tab, analysis }) => ({ tab, diagnostics: analysis.diagnostics }))} locale={locale}
        onClose={() => { setPanels((current) => ({ ...current, problems: false })); problemsToggleRef.current?.focus(); }} /> : null}
      <StatusBar tab={activeTab} issueCount={activeAnalysis.diagnostics.length} locale={locale} status={status}
        documentFont={documentFont}
        onLicenses={() => setSettingsPage("licenses")}
        zoom={zoom} onZoomIn={() => changeZoom(1)} onZoomOut={() => changeZoom(-1)} onZoomReset={resetZoom} />
      {settingsPage && <SettingsDialog initialPage={settingsPage} locale={locale} preferences={preferences}
        documentFont={documentFont} panels={panels} zoom={zoom} storageFailed={storageFailed}
        onUpdate={update} onLocale={changeLocale} onPanels={setPanels} onZoom={selectZoom}
        onDismiss={() => setSettingsPage(undefined)} />}
      <input id="fileInput" ref={fileInputRef} className="hiddenInput" type="file" multiple onChange={handleBrowserFile} />
      <input id="folderInput" ref={folderInputRef} className="hiddenInput" type="file" multiple onChange={handleBrowserFolder} />
    </div>
  );
}

function initialLocale(): Locale {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem("muleditor.locale") === "en" ? "en" : "zh";
  } catch { return "zh"; }
}

function isUntouchedInitialWorkspace(tabs: DocumentTab[]): boolean {
  if (tabs.length !== 1) return false;
  const [tab] = tabs;
  return tab.id === initialTab.id && !tab.path && !tab.relativePath && tab.content === "" && tab.originalContent === "" && !tab.dirty;
}

function mergeWorkspaceDiagnostics(analysis: DocumentAnalysis, diagnostics: DocumentAnalysis["diagnostics"]): DocumentAnalysis {
  return {
    ...analysis,
    diagnostics: [...analysis.diagnostics, ...diagnostics]
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function browserWorkspaceRoot(relativePath: string): string | undefined {
  return relativePath.includes("/") ? relativePath.split("/")[0] : undefined;
}

function hasDraggedFiles(event: React.DragEvent): boolean {
  return Array.from(event.dataTransfer.types).includes("Files");
}

function fileNameFromPath(path: string): string {
  return path.split(/[\\/]/).pop() || "untitled.txt";
}

function uniqueUntitledName(defaultName: string, tabs: DocumentTab[]): string {
  const existingNames = new Set(tabs.map((tab) => tab.name.toLowerCase()));
  if (!existingNames.has(defaultName.toLowerCase())) return defaultName;

  const extension = extensionOf(defaultName);
  const baseName = extension ? defaultName.slice(0, -extension.length) : defaultName;
  let index = 2;
  let candidate = `${baseName}-${index}${extension}`;

  while (existingNames.has(candidate.toLowerCase())) {
    index += 1;
    candidate = `${baseName}-${index}${extension}`;
  }

  return candidate;
}

function openHtmlPreviewInBrowser(name: string, content: string) {
  const blob = new Blob([content], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const previewWindow = window.open(url, "_blank");

  if (!previewWindow) {
    URL.revokeObjectURL(url);
    throw new Error(`Failed to open ${name} preview`);
  }

  previewWindow.focus();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
