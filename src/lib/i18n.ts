import type { DocumentFormat, Severity } from "../types";

export type Locale = "zh" | "en";

const formatLabels: Record<Locale, Record<DocumentFormat, string>> = {
  zh: {
    markdown: "Markdown",
    html: "HTML",
    xml: "XML",
    yaml: "YAML",
    json: "JSON",
    "spdx-json": "SPDX JSON",
    "spdx-yaml": "SPDX YAML",
    "spdx-tag-value": "SPDX 标签/值",
    unknown: "文本"
  },
  en: {
    markdown: "Markdown",
    html: "HTML",
    xml: "XML",
    yaml: "YAML",
    json: "JSON",
    "spdx-json": "SPDX JSON",
    "spdx-yaml": "SPDX YAML",
    "spdx-tag-value": "SPDX Tag/Value",
    unknown: "Text"
  }
};

const messages = {
  zh: {
    "toolbar.newMenu": "选择新建文件格式",
    "toolbar.newFormat": "新建 {format} 文件",
    "toolbar.new": "新建",
    "toolbar.open": "打开",
    "history.title": "最近打开",
    "history.open": "打开 {name}：{path}",
    "history.opening": "正在打开…",
    "history.remove": "从历史记录移除 {name}：{path}",
    "history.clear": "清空历史",
    "history.empty": "暂无最近打开的文件",
    "history.browserHint": "本地文件需要重新选择，请使用“打开”。",
    "history.recovery": "文件可能已移动、删除或无权访问。可重试，或从历史记录移除。",
    "history.openFailed": "无法打开 {name}：{reason}",
    "history.storageFailed": "历史记录暂时无法保存，将在本次运行内保留。",
    "toolbar.openFolder": "文件夹",
    "toolbar.save": "保存",
    "toolbar.saveAs": "另存为",
    "toolbar.export": "导出",
    "toolbar.editor": "编辑",
    "toolbar.editorTitle": "显示或隐藏编辑区",
    "toolbar.preview": "预览",
    "toolbar.immersive": "沉浸模式",
    "toolbar.source": "源代码模式",
    "toolbar.format": "格式化",
    "toolbar.validate": "校验",
    "toolbar.diff": "对比",
    "toolbar.outline": "大纲",
    "toolbar.outlineTitle": "显示或隐藏右侧大纲",
    "toolbar.language": "EN",
    "toolbar.languageTitle": "切换到英文界面",
    "toolbar.statusSeparator": "·",
    "toolbar.supportedFormats": "支持的格式",
    "font.label": "正文字体",
    "font.licenses": "字体来源与许可",
    "font.licenseText": "字体版权与完整许可（可选择复制）",
    "font.attribution": "文楷源自霞鹜文楷，仿宋源自仲春仿宋。内置版仅转换格式并重命名，保留完整字形。下方提供原作归属与完整 OFL；本机商业字体不随软件分发。",
    "font.scope": "Markdown 沉浸编辑、预览与导出的正文字体；源码与代码块保持等宽。本机字体仅供编辑查看，导出请切换内置字体。",
    "font.system": "系统默认",
    "font.wenkai": "文楷（霞鹜原作）",
    "font.sotyr": "仲春仿宋（聚珍风格）",
    "font.fz-juzhen": "方正聚珍新仿（本机）",
    "font.wenyue": "文悦古体仿宋（本机）",
    "font.install": " · 需安装",
    "font.loading": "正在加载字体…",
    "font.failed": "字体加载失败，已使用系统字体；请重新选择重试。",
    "font.localExport": "当前使用本机字体，无法将它内嵌到 HTML。请在底部切换为文楷（霞鹜原作）、仲春仿宋或系统默认，再导出。",
    "font.waitExport": "字体仍在加载，请加载完成后重试导出，或在底部选择系统默认。",
    "zoom.label": "文档缩放",
    "zoom.in": "放大",
    "zoom.out": "缩小",
    "zoom.reset": "重置缩放",
    "zoom.inTitle": "放大（Ctrl + 鼠标滚轮向上）",
    "zoom.outTitle": "缩小（Ctrl + 鼠标滚轮向下）",
    "zoom.resetTitle": "重置为 100%（Ctrl + 鼠标滚轮可缩放）",
    "drop.openFiles": "释放以打开文件",
    "tabs.openDocuments": "已打开文档",
    "tabs.close": "关闭",
    "preview.title": "{name} 预览",
    "preview.openInBrowser": "在内置浏览器打开",
    "preview.openInBrowserTitle": "用内置浏览器窗口打开 HTML 预览",
    "preview.mermaidError": "Mermaid 图表渲染失败",
    "preview.rendering": "正在渲染预览…",
    "preview.renderError": "预览渲染失败：{reason}",
    "preview.renderWarnings": "部分内容未能渲染：{details}",
    "status.exporting": "正在准备导出 {name}…",
    "status.exportFailed": "导出失败：{reason}",
    "diff.comparison": "文件行内容对比",
    "diff.original": "左侧基准",
    "diff.modified": "右侧当前",
    "diff.savedVersion": "{name}（已保存版本）",
    "diff.selectSource": "选择要与 {name} 对比的文件",
    "diff.originalAria": "基准文件：{name}",
    "diff.modifiedAria": "当前文件：{name}",
    "panel.workspace": "工作区",
    "panel.closeWorkspace": "关闭工作区",
    "panel.closeProblems": "关闭问题面板",
    "panel.toggleWorkspace": "显示或隐藏工作区",
    "panel.toggleProblems": "显示或隐藏问题面板",
    "panel.outline": "大纲",
    "panel.closeOutline": "关闭大纲",
    "panel.goToOutlineItem": "跳转到 {label}",
    "panel.validation": "校验",
    "panel.problems": "问题",
    "panel.search": "搜索",
    "panel.exportLog": "导出日志",
    "common.clean": "正常",
    "common.saved": "已保存",
    "common.modified": "已修改",
    "common.files": "个文件",
    "common.lines": "行",
    "common.issues": "个问题",
    "common.noProblems": "未检测到问题",
    "common.noOutline": "无大纲",
    "common.noPreview": "无结构预览",
    "common.missing": "缺失",
    "status.ready": "就绪",
    "status.noSupportedFiles": "未选择支持的文件",
    "status.created": "已新建 {name}",
    "status.validationClean": "校验正常",
    "status.languageChanged": "界面语言已切换为中文",
    "status.opened": "已打开 {name}",
    "status.openedFiles": "已打开 {count} 个工作区文件",
    "status.saved": "已保存 {name}",
    "status.downloaded": "已下载 {name}",
    "status.exported": "已导出 {name}",
    "status.formatted": "已格式化 {name}",
    "status.validationIssues": "{count} 个校验问题",
    "status.unresolvedReference": "未解析引用：{target}",
    "status.openingReference": "正在打开引用：{target}",
    "status.referenceChooseFiles": "浏览器无法直接读取此本地引用，请先打开目标文件或选择包含它的文件夹：{target}",
    "status.referenceSaveSource": "请先保存当前文档以确定引用路径，或打开目标文件/文件夹：{target}",
    "status.referenceMissing": "引用文件不存在：{target}（{reason}）",
    "status.referenceUnavailable": "引用文件无法读取：{target}（{reason}）",
    "status.referenceUnsupported": "不支持打开此引用类型：{target}",
    "status.referenceInvalid": "引用路径无效：{target}（{reason}）",
    "status.referenceTooLarge": "引用文件过大，无法打开：{target}（{reason}）",
    "status.referenceAnchorMissing": "已打开文件，但未找到锚点：{fragment}（{target}）",
    "status.openedReference": "已打开引用 {target}",
    "status.openedHtmlPreview": "已在内置浏览器打开 {name}",
    "status.htmlPreviewOnly": "仅 HTML 文件支持内置浏览器预览",
    "status.referencesClean": "引用均可在已打开文件中定位；未检查其他磁盘文件",
    "status.referencesMissing": "有 {count} 个引用未在已打开文件中定位；不代表磁盘文件缺失",
    "status.insertedSnippet": "已插入 {format} 片段",
    "nav.edit": "编辑",
    "nav.contentType": "内容类型",
    "nav.referencesClean": "已打开文件内可定位",
    "nav.referencesMissing": "{count} 个未定位",
    "nav.outline": "大纲",
    "nav.reference": "引用",
    "nav.referenceHealth": "已打开文件内的引用定位状态（不检查磁盘存在性）",
    "nav.openReference": "打开 {target}{line}",
    "nav.unresolvedReference": "未解析 {kind}：{target}",
    "nav.goToLine": "{kind}，第 {line} 行",
    "metadata.name": "名称",
    "metadata.version": "版本",
    "metadata.dataLicense": "数据许可",
    "metadata.namespace": "命名空间",
    "metadata.creators": "创建者",
    "metadata.missing": "缺失",
    "metadata.untitled": "未命名",
    "metric.packages": "包",
    "metric.files": "文件",
    "metric.relations": "关系",
    "metric.creators": "创建者"
  },
  en: {
    "toolbar.newMenu": "Choose new file format",
    "toolbar.newFormat": "Create {format} file",
    "toolbar.new": "New",
    "toolbar.open": "Open",
    "history.title": "Recent files",
    "history.open": "Open {name}: {path}",
    "history.opening": "Opening…",
    "history.remove": "Remove {name} from history: {path}",
    "history.clear": "Clear history",
    "history.empty": "No recent files",
    "history.browserHint": "Local files need to be selected again. Use Open.",
    "history.recovery": "The file may have moved, been deleted, or be inaccessible. Retry or remove it from history.",
    "history.openFailed": "Cannot open {name}: {reason}",
    "history.storageFailed": "Recent files cannot be saved right now. They will be kept for this session.",
    "toolbar.openFolder": "Folder",
    "toolbar.save": "Save",
    "toolbar.saveAs": "Save As",
    "toolbar.export": "Export",
    "toolbar.editor": "Edit",
    "toolbar.editorTitle": "Show or hide the editor pane",
    "toolbar.preview": "Preview",
    "toolbar.immersive": "Immersive mode",
    "toolbar.source": "Source mode",
    "toolbar.format": "Format",
    "toolbar.validate": "Validate",
    "toolbar.diff": "Diff",
    "toolbar.outline": "Outline",
    "toolbar.outlineTitle": "Show or hide the right outline pane",
    "toolbar.language": "中文",
    "toolbar.languageTitle": "Switch to Chinese UI",
    "toolbar.statusSeparator": "·",
    "toolbar.supportedFormats": "Supported formats",
    "font.label": "Body font",
    "font.licenses": "Font sources and licenses",
    "font.licenseText": "Font copyright and full licenses (select to copy)",
    "font.attribution": "WenKai derives from LXGW WenKai; Fangsong derives from Sotyr Fangsong. The bundled fonts are converted and renamed with all glyphs retained. Original credits and full OFL follow. Local commercial fonts are not distributed.",
    "font.scope": "Markdown body font for immersive editing, preview and export. Source and code stay monospaced. Local fonts are for viewing/editing; choose a bundled font to export.",
    "font.system": "System default",
    "font.wenkai": "WenKai (from LXGW)",
    "font.sotyr": "Sotyr Fangsong (Juzhen)",
    "font.fz-juzhen": "FZ Juzhen Xinfang (local)",
    "font.wenyue": "Wenyue Guti Fangsong (local)",
    "font.install": " · Install first",
    "font.loading": "Loading font…",
    "font.failed": "Font could not load. Using the system font; select again to retry.",
    "font.localExport": "This local font cannot be embedded in HTML. Select WenKai (from LXGW), Sotyr Fangsong or System default in the status bar, then export again.",
    "font.waitExport": "The body font is still loading. Export once it finishes, or select System default in the status bar.",
    "zoom.label": "Document zoom",
    "zoom.in": "Zoom in",
    "zoom.out": "Zoom out",
    "zoom.reset": "Reset zoom",
    "zoom.inTitle": "Zoom in (Ctrl + mouse wheel up)",
    "zoom.outTitle": "Zoom out (Ctrl + mouse wheel down)",
    "zoom.resetTitle": "Reset to 100% (Ctrl + mouse wheel to zoom)",
    "drop.openFiles": "Drop to open files",
    "tabs.openDocuments": "Open documents",
    "tabs.close": "Close",
    "preview.title": "{name} preview",
    "preview.openInBrowser": "Open in browser",
    "preview.openInBrowserTitle": "Open HTML preview in a built-in browser window",
    "preview.mermaidError": "Mermaid diagram failed to render",
    "preview.rendering": "Rendering preview…",
    "preview.renderError": "Preview could not be rendered: {reason}",
    "preview.renderWarnings": "Some content could not be rendered: {details}",
    "status.exporting": "Preparing export for {name}…",
    "status.exportFailed": "Export failed: {reason}",
    "diff.comparison": "File line comparison",
    "diff.original": "Left source",
    "diff.modified": "Right current",
    "diff.savedVersion": "{name} (saved version)",
    "diff.selectSource": "Choose a file to compare with {name}",
    "diff.originalAria": "Source file: {name}",
    "diff.modifiedAria": "Current file: {name}",
    "panel.workspace": "Workspace",
    "panel.closeWorkspace": "Close workspace",
    "panel.closeProblems": "Close problems panel",
    "panel.toggleWorkspace": "Show or hide workspace",
    "panel.toggleProblems": "Show or hide problems panel",
    "panel.outline": "Outline",
    "panel.closeOutline": "Close outline",
    "panel.goToOutlineItem": "Go to {label}",
    "panel.validation": "Validation",
    "panel.problems": "Problems",
    "panel.search": "Search",
    "panel.exportLog": "Export Log",
    "common.clean": "Clean",
    "common.saved": "Saved",
    "common.modified": "Modified",
    "common.files": "files",
    "common.lines": "lines",
    "common.issues": "issues",
    "common.noProblems": "No problems detected",
    "common.noOutline": "No outline",
    "common.noPreview": "No structured preview",
    "common.missing": "missing",
    "status.ready": "Ready",
    "status.noSupportedFiles": "No supported files selected",
    "status.created": "Created {name}",
    "status.validationClean": "Validation clean",
    "status.languageChanged": "UI language switched to English",
    "status.opened": "Opened {name}",
    "status.openedFiles": "Opened {count} workspace files",
    "status.saved": "Saved {name}",
    "status.downloaded": "Downloaded {name}",
    "status.exported": "Exported {name}",
    "status.formatted": "Formatted {name}",
    "status.validationIssues": "{count} validation issues",
    "status.unresolvedReference": "Unresolved reference: {target}",
    "status.openingReference": "Opening reference: {target}",
    "status.referenceChooseFiles": "The browser cannot read this local reference directly. Open the target file or choose its containing folder: {target}",
    "status.referenceSaveSource": "Save this document first to locate relative references, or open the target file/folder: {target}",
    "status.referenceMissing": "Reference file does not exist: {target} ({reason})",
    "status.referenceUnavailable": "Reference file could not be read: {target} ({reason})",
    "status.referenceUnsupported": "This reference type cannot be opened: {target}",
    "status.referenceInvalid": "Invalid reference path: {target} ({reason})",
    "status.referenceTooLarge": "Reference file is too large to open: {target} ({reason})",
    "status.referenceAnchorMissing": "File opened, but anchor was not found: {fragment} ({target})",
    "status.openedReference": "Opened reference {target}",
    "status.openedHtmlPreview": "Opened {name} in the built-in browser",
    "status.htmlPreviewOnly": "Built-in browser preview is available for HTML files only",
    "status.referencesClean": "References resolve within open files; other disk files were not checked",
    "status.referencesMissing": "{count} references do not resolve within open files; disk files may still exist",
    "status.insertedSnippet": "Inserted {format} snippet",
    "nav.edit": "Edit",
    "nav.contentType": "Content type",
    "nav.referencesClean": "resolved in open files",
    "nav.referencesMissing": "{count} unresolved",
    "nav.outline": "Outline",
    "nav.reference": "Reference",
    "nav.referenceHealth": "Reference resolution within open files (disk existence is not checked)",
    "nav.openReference": "Open {target}{line}",
    "nav.unresolvedReference": "Unresolved {kind}: {target}",
    "nav.goToLine": "{kind} at line {line}",
    "metadata.name": "Name",
    "metadata.version": "Version",
    "metadata.dataLicense": "Data License",
    "metadata.namespace": "Namespace",
    "metadata.creators": "Creators",
    "metadata.missing": "Missing",
    "metadata.untitled": "Untitled",
    "metric.packages": "Packages",
    "metric.files": "Files",
    "metric.relations": "Relations",
    "metric.creators": "Creators"
  }
} satisfies Record<Locale, Record<string, string>>;

export function text(locale: Locale, key: keyof (typeof messages)["en"], values?: Record<string, string | number>): string {
  const template = messages[locale][key] ?? messages.en[key] ?? key;
  return values
    ? Object.entries(values).reduce((result, [name, value]) => result.replace(new RegExp(`\\{${name}\\}`, "g"), String(value)), template)
    : template;
}

export function formatLabel(format: DocumentFormat, locale: Locale): string {
  return formatLabels[locale][format] ?? formatLabels.en[format];
}

const severityLabels: Record<Locale, Record<Severity, string>> = {
  zh: {
    error: "错误",
    warning: "警告",
    info: "信息"
  },
  en: {
    error: "ERROR",
    warning: "WARNING",
    info: "INFO"
  }
};

const diagnosticSources: Record<Locale, Record<string, string>> = {
  zh: {
    Workspace: "工作区",
    HTML: "HTML",
    XML: "XML",
    YAML: "YAML",
    JSON: "JSON",
    SPDX: "SPDX"
  },
  en: {
    Workspace: "Workspace",
    HTML: "HTML",
    XML: "XML",
    YAML: "YAML",
    JSON: "JSON",
    SPDX: "SPDX"
  }
};

const referenceKindLabels: Record<Locale, Record<string, string>> = {
  zh: {
    image: "图片",
    link: "链接",
    asset: "资源",
    schema: "Schema",
    dtd: "DTD",
    include: "include",
    alias: "别名",
    reference: "引用",
    relationship: "关系",
    "$ref": "$ref"
  },
  en: {
    image: "image",
    link: "link",
    asset: "asset",
    schema: "schema",
    dtd: "DTD",
    include: "include",
    alias: "alias",
    reference: "reference",
    relationship: "relationship",
    "$ref": "$ref"
  }
};

export function severityLabel(severity: Severity, locale: Locale): string {
  return severityLabels[locale][severity] ?? severityLabels.en[severity] ?? severity;
}

export function diagnosticSourceLabel(source: string, locale: Locale): string {
  return diagnosticSources[locale][source] ?? source;
}

export function diagnosticMessage(message: string, locale: Locale): string {
  if (locale === "en") return message;

  if (message === "Document is empty") return "文档为空";
  if (message === "XML parse error") return "XML 解析错误";
  if (message === "JSON parse error") return "JSON 解析错误";
  if (message === "YAML parse error") return "YAML 解析错误";

  const unresolved = /^Unresolved (.+?) reference: (.+)$/.exec(message);
  if (unresolved) {
    return `未解析${referenceKindLabel(unresolved[1], locale)}引用：${unresolved[2]}`;
  }

  const [firstLine] = message.split(/\r?\n/);
  const parserLocation = /^(.*) at line (\d+), column (\d+):?\s*$/.exec(firstLine);
  if (parserLocation) {
    const [, rawPrefix, line, column] = parserLocation;
    const prefix = yamlParserMessagePrefix(rawPrefix);
    const detail = message.slice(firstLine.length).trim();
    const suffix = detail ? `：${detail}` : "";
    return `${prefix}（第 ${line} 行，第 ${column} 列）${suffix}`;
  }

  const jsonPosition = /^(.+) in JSON at position (\d+)$/.exec(message);
  if (jsonPosition) {
    return `JSON 解析错误：${jsonPosition[1]}（位置 ${jsonPosition[2]}）`;
  }

  return message;
}

function referenceKindLabel(kind: string, locale: Locale): string {
  return referenceKindLabels[locale][kind] ?? kind;
}

function yamlParserMessagePrefix(prefix: string): string {
  switch (prefix) {
    case "A block sequence may not be used as an implicit map key":
      return "块序列不能作为隐式映射键使用";
    case "Implicit keys need to be on a single line":
      return "隐式键必须位于单行";
    case "Implicit map keys need to be followed by map values":
      return "隐式映射键后必须跟随映射值";
    case "Unexpected block-seq-ind on same line with key":
      return "键所在行出现了意外的块序列";
    case "Nested mappings are not allowed in compact mappings":
      return "紧凑映射中不允许嵌套映射";
    case "Map keys must be unique":
      return "映射键必须唯一";
    default:
      return prefix;
  }
}
