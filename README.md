# 哞-编辑器 / MulEditor

本地文件优先的多格式文档编辑器，使用 Tauri 2、React、TypeScript、Vite 和 Monaco。支持 Markdown、HTML、XML、YAML、JSON 和 SPDX 文档的编辑、预览、格式化、基础诊断、目录导航及只读文件比较。

[纸张主题 · Noto 宋体](docs/assets/muleditor-0.4.0-paper.png) · [夜间主题 · 文楷](docs/assets/muleditor-0.4.0-night.png) · [设置页](docs/assets/muleditor-0.4.0-settings.png)

Markdown 支持 KaTeX 公式（`$...$`、`$$...$$`、`\(...\)`、`\[...\]` 及 `math` 代码块）、预览代码高亮、脚注、标题锚点与 Mermaid。标题大纲和链接共用语法解析，重复标题生成独立锚点；原始 HTML 经过净化。

Markdown 默认打开**沉浸模式**：直接在排版后的文档中编写，使用功能栏修改选中文字或插入节点，也可在行首输入 `# `、`- `、`1. `、`> ` 等建立结构。列表回车续项、空项回车退出；表格可直接编辑单元格。公式、图表、图片等节点提供内容或属性编辑入口。

沉浸编辑在宽屏上使用更宽的正文区域，每行可容纳更多字符；窄窗口或两侧面板展开时按可用空间收缩。导出 HTML 保留正文字号及行距，编辑区宽度与视图缩放仅在本机生效。

点击**源代码模式**使用 Monaco 编辑 Markdown 原文。两个模式共用一份文档，切换本身不会改写内容或标记为已修改；真实编辑时保留未修改块的原始写法，复杂扩展片段保留原文并提供局部编辑。HTML 继续使用源码编辑与渲染预览；XML、YAML、JSON、SPDX 继续使用源码编辑与结构化查看。

Markdown 两种模式切换时会定位到当前光标对应的内容，长列表、代码块及表格也按源码行定位。切回后可继续编辑，已有撤销记录保留；复杂行内格式的列位置可能近似，公式、图表及原始内容定位到所属节点。

沉浸正文中的链接使用 **Ctrl/⌘＋点击** 打开，普通点击仍用于编辑。桌面版按源文件所在目录解析本地引用，尚未打开的 Markdown、HTML、XML、YAML、JSON、SPDX 文档会读入新标签，再定位章节锚点；已有标签中的修改和撤销记录保留，格式栏右侧的“引用”列表可查看全部本地目标并跳到源码，中文路径按可读文字显示。没有引用时可用“跳转”定位到标题所在源行。缺失文件、缺失锚点或不支持的格式会明确提示，PDF/二进制不会作为文本读取或自动启动。浏览器需先选择目标文档或包含目录；引用健康计数反映已打开文档中的解析状态，不等同于磁盘缺失文件数。

文件标签只显示名称。鼠标悬停可查看完整路径，标签过多时用两侧箭头浏览。关闭有未保存更改的标签前会请求确认，按 Esc 取消。退出整个应用前请先保存。

工作区、大纲和问题面板可分别关闭，编辑区自动扩展。通过顶部同一组“工作区 / 问题 / 大纲”按钮切换或重新打开；三个面板分别记住本机上次的显隐状态，重启后恢复，首次使用默认展开。面板上的关闭按钮也会保存偏好。支持格式和操作状态放在底部状态栏；隐藏面板不会关闭文件或清除问题。

桌面版点击“打开”右侧的下拉箭头可查看最近 20 个本地文件，重启后仍保留。选择记录会读取磁盘最新内容；文件已在标签中打开时，保留现有修改并切换过去。支持移除单条、清空记录及文件不可访问时重试；记录仅含路径、名称和时间，保存在本机，历史从 0.3.5 开始积累。浏览器中的本地文件仍需重新选择。

桌面版使用单实例：程序已打开时，再从资源管理器双击文档，会转交给现有窗口并作为标签打开；重复打开同一文件时切换到已有标签，保留未保存修改和撤销记录。连续打开的文件在启动期间也会排队。无文件参数再次启动时仅唤回主窗口；WebView2 的辅助进程属于正常运行结构。

状态栏只保留完整路径作为当前文件标识，移除重复的“已打开＋文件名”，让路径使用剩余宽度；超长路径可悬停查看或选择复制。状态栏以亮色实底高亮当前文档格式，切换文件时同步更新；不再重复显示独立的 Markdown 等类型文字。SPDX 的 JSON、YAML 和标签/值文档统一高亮 SPDX。

底部的减号、百分比和加号控制文档缩放，也可按住 **Ctrl＋鼠标滚轮**，向上放大、向下缩小。范围 50%–200%，每步 10%，点击百分比恢复 100%。沉浸编辑、源码、对比及预览共享比例，切换文件或重启后保留；工具栏保持原尺寸，缩放不影响文档内容或导出样式。

点右上角齿轮或按 **Ctrl + ,**（macOS 使用 ⌘ + ,）打开设置。选择纸张、明亮、夜间或跟随系统，预览 Markdown 正文字体、字号、行距与宽度。源码编辑可调整字号、换行、行号和缩略图。工作台可切换语言、面板和缩放。更改立即在本机生效，按 Esc 返回。“恢复本页默认值”只影响当前设置页，不会更改文件。字体许可页可离线查阅和复制全部内置字体声明。

底部“正文字体”可切换系统默认、Noto 黑体、Noto 宋体、文楷（霞鹜原作）和仲春仿宋（聚珍风格）。只提供开源内置选项，扩展汉字、数学、符号和表情自动补字。Markdown HTML 导出按需嵌入选中字体及所需补字和许可，完整中文字库可能使文件达到数十 MB。源码与代码块保持等宽。详见[字体资产与许可](src/assets/fonts/README.md)。

本地图片使用相对于 Markdown 文件的路径；桌面模式直接读取，浏览器模式请导入包含文档和图片的文件夹，或同时选择文档及图片。每张图最大 10 MiB。浏览器不能读取未选择的本机文件；同名目录重新导入会替换该目录的文件映射。

导出的 Markdown HTML 保留导出时的主题、字体、字号与行距，正文宽度与临时缩放仅影响本机。HTML 复用完整渲染流程，内嵌图片、图表、代码样式和 KaTeX 字体，可独立离线查看；隐藏预览也能导出。缺失、损坏、超限或无法内联的图片会明确阻止导出，便于修正后重试。

代码与交接的统一入口：[walcracia/muleditor](https://github.com/walcracia/muleditor)。任何电脑和 AI agent 都从仓库中的版本、设计与交接记录恢复工作。

## 常用快捷键

按 **Ctrl + Shift + /** 直接打开[快捷键速查](docs/assets/muleditor-0.4.1-shortcuts.png)，也可从右上角齿轮进入「设置 → 快捷键」。支持按中文、英文、按键组合或分组筛选。当前为固定键位，工具栏悬停提示同步显示常用组合。[下载 Windows 单页速查表（PDF）](docs/assets/muleditor-0.4.1-shortcuts.pdf)。

| 操作 | Windows 快捷键 |
| --- | --- |
| 新建 Markdown、打开文件、保存 | `Ctrl+N`、`Ctrl+O`、`Ctrl+S` |
| 另存为、导出 | `Ctrl+Shift+S`、`Ctrl+Shift+E` |
| 关闭当前标签、下一个、上一个 | `Ctrl+W`、`Ctrl+Tab`、`Ctrl+Shift+Tab` |
| 切换 Markdown 沉浸与源代码模式 | `Ctrl+E` |
| 查找、下一处、上一处、退出 | `Ctrl+F`、`Enter`、`Shift+Enter`、`Esc` |
| 切换工作区、问题、大纲 | `Ctrl+Shift+1`、`Ctrl+Shift+2`、`Ctrl+Shift+3` |
| 放大、缩小、恢复 100% | `Ctrl+=` 或 `Ctrl++`、`Ctrl+-`、`Ctrl+0` |
| 打开设置、查看快捷键 | `Ctrl+,`、`Ctrl+Shift+/` |
| 沉浸模式加粗、斜体、链接 | `Ctrl+B`、`Ctrl+I`、`Ctrl+K` |
| 源代码模式替换、跳转到行 | `Ctrl+H`、`Ctrl+G` |

[沉浸查找](docs/assets/muleditor-0.4.1-find.png)在可编辑正文中按字面查找，忽略大小写。选中一段短文本再打开查找会自动填入。按 Esc 返回正文并选中当前结果。查找公式源码、图片路径或 Markdown 标记请切换到源代码模式，使用 Monaco 查找。关闭有修改的标签需要确认，最后一个标签会保留。

在 Windows 浏览器中，部分组合可能被浏览器优先处理。建议用 `Alt+N` 新建、`Alt+W` 关闭文档、`Alt+PageDown` / `Alt+PageUp` 切换标签、`Alt+M` 切换 Markdown 模式。浏览器保存会下载副本。

## 下载与使用

前往 [GitHub Releases](https://github.com/walcracia/muleditor/releases) 下载已发布版本，在对应版本的 Assets 中选择：

当前发布版本为 [v0.4.1](https://github.com/walcracia/muleditor/releases/tag/v0.4.1)（[安装包](https://github.com/walcracia/muleditor/releases/download/v0.4.1/MulEditor-0.4.1-windows-x64-setup.exe) · [便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.4.1/MulEditor-0.4.1-windows-x64-portable.zip) · [校验清单](https://github.com/walcracia/muleditor/releases/download/v0.4.1/SHA256SUMS.txt)）。本版新增快捷键速查和沉浸查找，保留未保存的修改。[发布记录](docs/HANDOFF.md)列出下载校验结果和未实测项。升级前请先保存文档并退出旧版。

- `MulEditor-{version}-windows-x64-setup.exe`：Windows x64 安装包。
- `MulEditor-{version}-windows-x64-portable.zip`：解压后运行的便携包。
- `SHA256SUMS.txt`：产物 SHA-256 校验值。

使用 PowerShell 的 `Get-FileHash <下载文件> -Algorithm SHA256` 与清单比对。便携程序需要系统具备 WebView2 Runtime。当前桌面包不签名；其他系统的桌面包暂未提供。Monaco 源代码编辑区目前从 jsDelivr CDN 加载，需要能访问该 CDN；Markdown 沉浸编辑组件随应用打包，整套应用完全离线运行仍是待办事项。

从 0.3.7 起，Windows 安装版会把 `.md` 和 `.markdown` 注册为支持的文件类型。安装后右键 Markdown 文件 → **打开方式 → 选择其他应用 → 哞-编辑器 → 始终**，即可设为默认；Windows 10 对应勾选“始终使用此应用打开”。也可在“设置 → 应用 → 默认应用”中搜索 `.md` 并选择哞-编辑器（[微软说明](https://support.microsoft.com/en-us/windows/apps/change-default-apps-in-windows)）。默认程序由你确认，安装器保留已有选择；便携 ZIP 不自动注册系统关联。

每次推送的前端构建结果也可从 [Actions](https://github.com/walcracia/muleditor/actions) 对应成功运行的 Artifacts 下载。Actions 产物有保留期，通常需要登录 GitHub；长期下载和 Windows 桌面程序请使用 Releases。源码可通过仓库的 Code → Download ZIP 获取，AI 接续开发应使用 Git clone，以保留分支和提交历史。

## 三项长期约定

1. **方便 AI 迭代**：保留可安装的依赖锁文件、清晰的模块入口、执行命令、设计决策和真实验证结果。变更代码时同步必要文档。
2. **方便不同电脑的 AI agent 交接**：每次交接先提交并推送代码和文档；记录分支、基准提交、完成范围、未完成项、阻塞及下一步。不依赖某台电脑的绝对路径、聊天记录或缓存。
3. **生成物可下载**：每次更新提供可下载的 CI 构建产物；正式版本使用 Git tag 和 GitHub Release，附版本、源提交、构建说明及校验值。源码与二进制分开管理，禁止仅把生成物留在本地。

这三项约定同时约束 [AGENTS.md](AGENTS.md)、[设计与进度](docs/design_progress.md) 和 [交接记录](docs/HANDOFF.md)。

## 新电脑开始开发

按 `AGENTS.md` → `README.md` → `docs/HANDOFF.md` → `docs/design_progress.md` → `docs/RELEASING.md` 的顺序阅读；以最新提交中的现行说明为准，历史日志仅作背景。

前端需要 Git、Node.js 22 LTS 和 npm。Windows 桌面开发还需要 Rust stable 的 MSVC 工具链、Visual Studio Build Tools 的“使用 C++ 的桌面开发”及 Windows SDK、WebView2 Runtime。首次打包需要联网下载 Tauri/NSIS 工具；不要依赖旧电脑的本地下载镜像。

```powershell
git clone https://github.com/walcracia/muleditor.git
cd muleditor
git switch -c agent/my-task
npm ci
npm run check
npm run build
npm test
```

仅调试前端：

```powershell
npm run dev
```

打开 `http://127.0.0.1:6400`。浏览器模式使用文件选择和下载实现文件操作；桌面模式使用原生文件对话框和 Rust 文件访问命令。

调试与验证 Windows 桌面：

```powershell
cargo check --manifest-path src-tauri/Cargo.toml --locked
cargo test --manifest-path src-tauri/Cargo.toml --locked
npm run tauri:dev
```

构建发布包：

```powershell
npm run tauri:build -- --no-sign
$sourceCommit = git rev-parse HEAD
pwsh -NoProfile -File ./scripts/package-release.ps1 -SourceCommit $sourceCommit
```

产物进入 `release/github/`；该目录不进 Git。正式发布前确保工作区干净、二进制来自该提交，并按 [交接文档](docs/HANDOFF.md) 检查构建结果和版本来源。只有前端环境的电脑可以进行前端迭代，但必须交代尚未执行的桌面检查。

## 代码入口

| 路径 | 用途 |
| --- | --- |
| `src/App.tsx` | 文档标签、工作台状态与命令编排 |
| `src/lib/shortcuts.ts`、`src/lib/useAppShortcuts.ts`、`src/components/ShortcutReference.tsx` | 快捷键映射、事件处理、提示和速查页 |
| `src/lib/immersiveFind.ts`、`src/components/ImmersiveFind.tsx` | 沉浸正文查找、高亮和选区定位 |
| `src/components/` | 编辑器、Diff、预览、工具栏及侧栏 |
| `src/components/ImmersiveEditor.tsx`、`src/lib/immersiveMarkdown.ts`、`src/immersive.css` | Markdown 沉浸编辑、原文保留、特殊节点与编辑样式 |
| `src/lib/formatAdapters.ts` | 各格式的分析、引用、导航和片段入口 |
| `src/lib/formatAnalyzers.ts`、`workspaceExtractors.ts` | 格式诊断、目录及跨文件引用提取 |
| `src/lib/fileAccess.ts`、`exporters.ts` | 桌面文件桥接、浏览器下载与导出 |
| `src/lib/localReferences.ts`、`workspace.ts`、`workspaceExtractors.ts` | 本地引用路径、准确目标身份、共享锚点与引用提取 |
| `src/lib/editorModelUri.ts`、`src/components/EditorPane.tsx` | Monaco 模型身份与原生路径下的源码定位 |
| `src/lib/recentFiles.ts`、`src/components/RecentFilesMenu.tsx` | 最近文件元数据、持久化与重开菜单 |
| `src/lib/documentZoom.ts`、`src/components/StatusBar.tsx` | 共享文档缩放偏好、Ctrl 滚轮及状态栏控件 |
| `src/lib/panelVisibility.ts` | 工作区、问题、大纲的本机显隐偏好 |
| `src/lib/i18n.ts` | 中文/英文界面文本 |
| `src/main.tsx` | React 启动与 Monaco 运行时版本 |
| `src/lib/markdown.ts`、`markdownSanitize.ts`、`mermaid.ts` | Markdown 标题/脚注解析、统一渲染、HTML/SVG 净化和图表 |
| `src/components/SettingsDialog.tsx`、`src/lib/preferences.ts`、`src/settings.css` | 设置、偏好校验、系统主题与实时预览 |
| `src/lib/markdownResources.ts`、`markdownExportStyles.ts`、`src/markdown.css` | 图片解析、自包含导出字体和共享阅读样式 |
| `src-tauri/src/lib.rs` | 文件/文件夹读取、保存、启动参数、拖放与 HTML 预览窗口 |
| `src-tauri/tauri.conf.json` | 桌面窗口、版本、端口和打包配置 |
| `src-tauri/windows/installer-hooks.nsh` | Windows Markdown 候选/默认应用注册及卸载清理 |
| `.github/workflows/`、`scripts/` | 持续验证、下载产物与发布流程 |

当前能力与已知限制以 [HANDOFF](docs/HANDOFF.md) 为准。JSON Schema、XSD/DTD 与完整 SPDX 语义校验不应被描述为已经实现。

## 更新与发布

在独立分支完成改动并验证，同步设计记录和交接文档后提交推送。并行 agent 各用自己的分支，合并前检查远端变化，禁止强推覆盖其他电脑的成果。结束时提供提交/PR 链接、验证结果和下载入口。

普通 push/PR 由 CI 生成下载产物；正式版本在更新 `package.json`、`package-lock.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock` 和 `src-tauri/tauri.conf.json` 中的项目版本后，创建新的 `v{version}` tag 并推送。发布工作流会构建 Windows 安装包、便携 ZIP 和校验清单。不要移动已发布 tag 或悄悄替换同版本资产；修复应使用新版本。发布状态与下载链接须回填交接文档。
