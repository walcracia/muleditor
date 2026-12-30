# MulEditor 跨电脑 AI 交接

更新时间为 2026-12-30（Asia/Shanghai）。本文件保存当前状态，长期设计和历史验证保存在 [design_progress.md](design_progress.md)。

## 接班入口与三项原则

读取顺序：根目录 [AGENTS.md](../AGENTS.md) → [README.md](../README.md) → 本文件 → [设计与进度](design_progress.md) → [发布说明](RELEASING.md) → 本次涉及的源码。

1. **方便 AI 迭代**：源码、锁文件、模块入口、设计理由、验证结果一同进入仓库，让下一位 agent 可复现并修改。
2. **方便不同电脑轮流交接**：每次更新提交并推送代码及交接文档，写清基准、当前状态、未完成项和下一步；任何盘符、缓存和聊天都不是恢复工作的必要条件。
3. **生成物可以下载**：普通更新提供 Actions artifact，正式发布提供 GitHub Release、源提交、版本、安装包/便携包和 SHA-256 校验。不能以“本机已生成”代替可下载。

每次结束都检查这三项，并更新本文当前状态与设计文档中的相应记录。

## 当前交接 · 2026-12-30 · 0.4.1 已发布

- 开发分支 `agent/keyboard-shortcuts-20261230` 从 `9cddff5` 开始，主分支已快进到 [846a343](https://github.com/walcracia/muleditor/commit/846a343cc4f6b3ad5e8a0be8beb6cfbe84f5b3cf)，附注标签 `v0.4.1` 的对象为 `02c49189f2f505f9cd3518f3f2e3b39404cbd5b1`，解引用到同一发布源提交。包含本交接的后续提交仅更新文档和速查表，使用 `git log -1` 查看。
- 按 `Ctrl+Shift+/` 查看[快捷键](assets/muleditor-0.4.1-shortcuts.png)。修改键位先看 [shortcuts.ts](../src/lib/shortcuts.ts) 和 [useAppShortcuts.ts](../src/lib/useAppShortcuts.ts)，再检查 `App.tsx`、`EditorTabs.tsx`、`ShortcutReference.tsx`。查找入口见 [ImmersiveFind](../src/components/ImmersiveFind.tsx) 与 [位置匹配](../src/lib/immersiveFind.ts)，[效果](assets/muleditor-0.4.1-find.png)。固定键位及浏览器备用组合见 [README](../README.md#常用快捷键)。[Windows 单页速查表](assets/muleditor-0.4.1-shortcuts.pdf)收录本版的 33 项操作。更新绑定时请核对分组、提示、测试及帮助内容。
- [开发分支 CI](https://github.com/walcracia/muleditor/actions/runs/52680104505) 和 [main CI](https://github.com/walcracia/muleditor/actions/runs/52681007941) 均通过。Windows 上分别完成锁定依赖安装、版本与类型检查、生产构建、160 项前端单测、72 项浏览器测试和 23 项 Rust 测试。[主线网页包](https://github.com/walcracia/muleditor/actions/runs/52681007941/artifacts/18212620620) 保留至 2027-01-29 UTC，下载可能需要 GitHub 登录。下载后已检查 137 个文件及 SHA-256 `c91f7e8e66e2c9dbb6051e873f39e45cfc5bae55d2208f176c3926d15ba3c763`。
- 本地 Windows x64、Node 22.14.0 通过版本校验、`npm run check`、`npm run build`、`npm test`、Cargo 的锁定检查和测试、正式配置 `npm run tauri:build -- --no-sign` 及 `scripts/package-release.ps1`。本机网页交互使用 Ego Lite，Playwright 全量执行在 CI。实测中英文、纸张与夜间、1040 × 680、文件和标签、关闭保护、面板、缩放、查找、源代码模式、HTML 沙箱及真实下载。保存、另存为和原件逐字节相同，导出 HTML 不含查找装饰。桌面延迟写入、重复打开由 CI 通过模拟桥接覆盖。输入法和长按使用合成键盘事件。
- [Windows Release](https://github.com/walcracia/muleditor/actions/runs/52681795758) 通过并发布 [v0.4.1](https://github.com/walcracia/muleditor/releases/tag/v0.4.1)。[工作流副本](https://github.com/walcracia/muleditor/actions/runs/52681795758/artifacts/18212816372) 保留至 2027-01-29 UTC。已匿名下载下列三个正式附件，校验标签、来源、版本、大小、GitHub 摘要和校验清单。便携 ZIP 仅含主程序与 README，内含源提交、快捷键说明、字体授权全文。解包比对两份 x64 主程序，仅 Tauri 打包类型标识不同。网页包的 137 个文件和本地构建逐项一致。正式主程序能逐字节匹配全部 136 个压缩资源，包括查找与快捷键代码、71 个去重字体和完整许可。正式应用标识为 `com.muleditor.desktop`。
- 隔离应用标识和 WebView2 目录的测试版已编译。cua-driver 返回 `background_unavailable`，未启动前台测试，随后恢复正式配置重新构建并核对标识。Windows 实机按键、安装、升级和默认打开方式未实测，未修改本机安装与系统关联。现有 Vite 大分块和 STATIC_VCRUNTIME 弃用警告仍在，发行程序未签名，Monaco 仍需要联网。
- 下一位先依次运行 `git status --short --branch`、`git remote -v`、`git fetch origin --prune`、`git log -5 --oneline`。工作区干净时再 `git pull --ff-only`。新电脑运行 `npm ci` 和 [AGENTS.md](../AGENTS.md) 的基线验证。后续优先在独立 Windows 用户或虚拟机中验证原生按键、升级与文件关联。用两份公开 Markdown 样本检查新建、保存、切换、关闭确认、查找与输入法，确认 Ctrl+W 只关闭当前标签。每轮同步代码、设计与交接，核对可下载构建，按[发布说明](RELEASING.md)使用新版本标签。

| 0.4.1 正式附件 | 字节 | SHA-256 |
| --- | ---: | --- |
| [MulEditor-0.4.1-windows-x64-portable.zip](https://github.com/walcracia/muleditor/releases/download/v0.4.1/MulEditor-0.4.1-windows-x64-portable.zip) | 86128079 | `6a46e090cd5ea080c6905bcf93e4072cd715b47a6d5e292bd988d25458ebb100` |
| [MulEditor-0.4.1-windows-x64-setup.exe](https://github.com/walcracia/muleditor/releases/download/v0.4.1/MulEditor-0.4.1-windows-x64-setup.exe) | 86245975 | `13521d26d7d7a4cce44d56586f110d03bc65c5299d57b70abee076e8428f513b` |
| [SHA256SUMS.txt](https://github.com/walcracia/muleditor/releases/download/v0.4.1/SHA256SUMS.txt) | 213 | `cca76fdc4ae0f45f5869bc9ae2022f33add2abbd1ef21a38a59cdcbbd4f7e4be` |

## 历史交接 · 2026-12-28 · 0.4.0 已发布

- `main` 已包含三轮改动与第二轮修复。发布源提交 [`ec26ac7`](https://github.com/walcracia/muleditor/commit/ec26ac76bec6173173fb4fdc7e6557ae6cdf559d)，附注标签 `v0.4.0` 指向该提交，标签对象 `7c79fbbde97b903c15778f4666d33a8d555175d6`。包含本交接的提交只更新文档，运行 `git log -1` 获取其版本。保留 React、Monaco 与多格式架构。
- 右上角齿轮或 **Ctrl + ,** 打开阅读排版、源码编辑、工作台和字体许可。偏好在本机生效，源文不会随主题改写。入口见 [设置](../src/components/SettingsDialog.tsx)、[偏好](../src/lib/preferences.ts)、[正文字体](../src/lib/documentFontAssets.ts)、[HTML 字体](../src/lib/documentFontExport.ts) 与[字体来源和许可](../src/assets/fonts/README.md)。截图见[纸张](assets/muleditor-0.4.0-paper.png)、[夜间](assets/muleditor-0.4.0-night.png)、[设置](assets/muleditor-0.4.0-settings.png)。
- [第三轮 CI](https://github.com/walcracia/muleditor/actions/runs/52135915465) 与[主分支 CI](https://github.com/walcracia/muleditor/actions/runs/52136756490) 通过，每次 150 项前端单测、66 项浏览器测试、23 项 Rust 测试。[主分支网页包](https://github.com/walcracia/muleditor/actions/runs/52136756490/artifacts/17986938092) 需 GitHub 登录，保留至 2027-01-26 UTC。实际下载文件的 SHA-256 为 `dada0fbbc1d59ab6580441df715a5657eb081e033fa9d9f3c2bef634495939c3`。将独立和内嵌的字体文件去重后，共核对 71 个文件，网页包内的 `FONT-LICENSES.txt` 与完整版权及许可清单一致。
- [Windows Release](https://github.com/walcracia/muleditor/actions/runs/52137730713) 重新通过 150 项前端单测和 23 项 Rust 测试，从标签构建并发布 [v0.4.0](https://github.com/walcracia/muleditor/releases/tag/v0.4.0)。三个正式附件均已通过公开链接匿名下载，逐项核实 GitHub 文件摘要、校验清单、标签、版本号、便携包 README 中的源提交和完整许可。解包检查两份 x64 主程序，仅安装类型标记不同。在正式版主程序中找到了本地构建的全部 136 个压缩资源，解压后核对了 71 个字体文件和完整许可。应用标识为 `com.muleditor.desktop`。
- 本地 Windows x64 已完成正式配置 `npm run tauri:build -- --no-sign` 和 `scripts/package-release.ps1`，保留 Vite 大分块和 STATIC_VCRUNTIME 弃用警告。独立标识与 WebView2 目录的隔离测试版通过编译，cua-driver 返回 `background_unavailable`，未前台启动。之后恢复正式配置重建并检查标识。未运行发行程序或安装器，未改系统关联。Ego Lite 及 CI 已覆盖网页交互。Windows 程序未签名，Monaco 仍需联网。
- 下一位先运行 `git status --short --branch`、`git remote -v`、`git fetch origin --prune`、`git log -5 --oneline`，确认工作区干净后再 `git pull --ff-only`。新电脑 `npm ci` 后执行 [AGENTS.md](../AGENTS.md) 的检查。后续优先在独立 Windows 用户或 VM 验证安装升级、字体切换、重启保留设置与文件关联，按 [RELEASING](RELEASING.md) 操作。每次迭代都要提交并推送，更新设计、交接和可下载产物，不重复移动已发布标签。

| 0.4.0 正式附件 | 字节 | SHA-256 |
| --- | ---: | --- |
| [便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.4.0/MulEditor-0.4.0-windows-x64-portable.zip) | 86,123,149 | `bbe4db3d56175e8cc31670af07eae025a98a1756889364de77c927948e3aad99` |
| [Windows x64 安装包](https://github.com/walcracia/muleditor/releases/download/v0.4.0/MulEditor-0.4.0-windows-x64-setup.exe) | 86,236,770 | `4e7b73d57ed6968c92364f86bae97ccdb27ef0a0d9ecadc97070e8104230ee2d` |
| [SHA256SUMS.txt](https://github.com/walcracia/muleditor/releases/download/v0.4.0/SHA256SUMS.txt) | 213 | `101aa82ec756e118c00a1370a01a2396fcbec3db4565afe02cb82b16f824083a` |

## 历史迭代 · 2026-12-28 第三轮 · 0.4.0 候选验证

- 基准 `b4d53c0`，分支 `agent/reading-workbench-20261227`，统一版本至 0.4.0。第二轮 [修复后 CI](https://github.com/walcracia/muleditor/actions/runs/52133510809) 成功，150 项单测、64 项浏览器测试、23 项 Rust 通过。
- 此轮完善工作台、引用列表、标签关闭与窄窗口导航，发行包改用同一字体声明。重点见 `SettingsDialog.tsx`、`ScrollStrip.tsx`、`FormatNavigationBar.tsx`、`preferences.ts`、`src/markdown.css`、`scripts/check-font-assets.mjs` 和[字库说明](../src/assets/fonts/README.md)。排版偏好不写 Markdown，标签关闭确认不覆盖整个应用退出。图示见 [纸张](assets/muleditor-0.4.0-paper.png)、[夜间](assets/muleditor-0.4.0-night.png)、[设置](assets/muleditor-0.4.0-settings.png)。
- Windows x64，Node 22.14.0，Rust 1.99.1。本机 `npm run check`、`npm test` 150 项、`npm run build`、`cargo check` 和 `cargo test`（均以 `--locked --manifest-path src-tauri/Cargo.toml` 运行，23 项通过）、`scripts/package-release.ps1 -ValidateOnly -ExpectedVersion 0.4.0` 成功。Vite 大分块警告仍在。构建验证 71 个字体文件，临时未列名字库反例成功触发拦截并在移除后复验。
- Ego Lite 验证中英文 1040–1600 宽窗口、多标签滚动、未保存取消/放弃、四条中文引用、焦点和设置。四份 HTML 下载后断网 file URL 复查，Noto 黑体 / 宋体、仲春、文楷的字形来源均与编辑区实测相同，KaTeX、图表、本地图片正常，源文保存一致。测试包大小和证据说明见设计文档。未实机安装或变更文件关联。

## 历史迭代 · 2026-12-27 第二轮 · 设置与外观

**设置页修复**　基于 `789fa8e`。[初次 CI](https://github.com/walcracia/muleditor/actions/runs/52132702364) 在新增的齿轮可见性断言失败（其余 63 项通过），因 30px 高的按钮被父级同高外框的上下边框裁切为 28px。移除父级固定高度，保留 100% 可见断言。全新工作树 `npm ci`、`npm run check` 和 `npm run build` 通过，Ego Lite 实测中英文各 12 种宽度，设置按钮可见比例均为 1，顶栏和状态栏无横向溢出。新一轮 CI 随修复推送触发，未更改版本或发行包。

- 分支 `agent/settings-20261227` 从第一轮 `c2f3dbd` 继续。当前提交用 `git log -1` 查询。第一轮 [CI 52130222124](https://github.com/walcracia/muleditor/actions/runs/52130222124) 成功，146 项单测、61 项端到端、23 项 Rust 通过。[网页产物](https://github.com/walcracia/muleditor/actions/runs/52130222124/artifacts/17984342619) 至 2027-01-26，下载需 GitHub 登录。
- 设置页通过齿轮或 Ctrl + , 进入，包含阅读排版、源码编辑、工作台、字体许可。入口见 `src/components/SettingsDialog.tsx` 和 `src/lib/preferences.ts`，测试见 `tests/settings.spec.ts`。沿用字体、语言、面板和缩放的既有本机键。阅读宽度和缩放不写入导出，导出用当前解析的颜色、字号、行距。偏好不进入 Markdown。
- Windows 上 `npm run check`、`npm test`（150 项）、`npm run build` 成功，Vite 仍报告较大 JS 分块。`npm run test:e2e -- --list` 收集 64 项，完整 Playwright 留给推送 CI。Ego Lite 实操中英文主题、快捷键、Esc 焦点返回、重载、源码显示、分组重置和面板/缩放同步，英文 1040–1600 范围抽查 12 种宽度，顶栏与状态栏无横向溢出。实际下载夜间文楷 HTML 断网访问，正文 24px / 48px，缩放 1，扩展字、符号、公式、SVG 和本地图片可用，Markdown 保存字节未变。
- 下一步 `git fetch origin --prune`，核对第二轮 [CI](https://github.com/walcracia/muleditor/actions/workflows/ci.yml) 并记录结果，继续精简工具栏、文件列表和阅读样式。当前仍未发布 0.4.0，稳定版见 [v0.3.12](https://github.com/walcracia/muleditor/releases/tag/v0.3.12)。第三轮统一版本，做 Windows 构建、可下载产物和发布核验。未在本机安装或升级。

## 历史迭代 · 2026-12-27 第一轮 · 开源字体

- 基准 `e466eeb`，分支 `agent/open-fonts-20261227`。这一轮先交付可验证的字体与许可变更，计划后两轮完成设置页与界面，合并后统一发布 0.4.0。代码版本暂保持 0.3.12，不重用其发行标签。每轮提交并推送，稳定下载仍为 [v0.3.12](https://github.com/walcracia/muleditor/releases/tag/v0.3.12)。本轮网页产物见 [CI](https://github.com/walcracia/muleditor/actions/workflows/ci.yml)，推送后记录实际结果。
- 移除商业字体和本机探测，旧 ID 回退系统。新增 Noto 黑体、宋体和遍黑体衍生扩展字库、Noto 数学/符号/单色表情补字。详见[字体说明](../src/assets/fonts/README.md)。实际 WOFF2 并集含 124,990 个码位，覆盖 Unicode 17 Unified_Ideograph 全部 101,996 个码位。字体范围不等同于全部字形或序列实测。
- 入口为 `documentFontAssets.ts`、`documentFontExport.ts`、`fontNotices.ts` 和 `credits.json`。禁止加载已删除的本机字体。工作台与导出共用映射，便携 README 加入同源完整 OFL 与版权。新增文件通过固定上游 Git blob 或发布摘要比对，两个 Python 脚本 --verify-only 通过。Windows Node 22.14.0 上 `npm run check`、146 项单测和 `npm run build` 通过，保留现有大 chunk 警告。
- Ego Lite 实操 Noto 黑体和宋体，CDP 实测 𮥠、𲎭、𳑹 分别命中两组扩展字体，⟹、🜁、♜、🧭 命中数学/符号/表情字体。两份独立 HTML（34,254,319、41,302,230 字节）实际下载后 file URL 断网检查，同样字库实际渲染，图片/KaTeX/SVG 正常，保存源文逐字节一致。原生安装升级未测，Windows 构建与发布在最后一轮执行。
- 下一步先 `git fetch origin --prune` 并核对分支与 `git log -1`。新增设置入口，沿用本机偏好和统一导出，继续实操和 CI 回归。每轮同步设计与交接，最后才签发新版本标签。

## 已发布交接：2026-12-25 正文字体试用（0.3.12 已发布并核验）

- 用户确认试用霞鹜文楷与聚珍风格字体。基准 `597eca4b654d3b27853b5bf17e6fef02d32e30b3`，集成分支 `agent/document-fonts-20261225`；开始工作区干净，已 fetch 确认远端 main 无新增提交。在独立工作树分工资产、行为回归；主 agent 整合、实操、发布，另有只读审查。
- 入口为底部“正文字体”，选择系统默认、文楷（霞鹜原作）、仲春仿宋（聚珍风格），以及已安装的方正聚珍新仿/文悦古体仿宋。商业字体不随软件分发，未安装时禁用。本机字体不能内嵌时阻止 Markdown 导出并指引切换内置字体，避免静默丢失字体；加载中也提示等待或切系统字体，不生成错误字体的 HTML。
- 仅改变 Markdown 正文与导出，源码、代码块、公式及工具栏字体不改。偏好键 `muleditor.documentFont.v1` 存字体 ID，损坏/存储不可用时恢复系统字体。切换不修改 content/dirty/撤销；异步结果不能覆盖新选择。FontFace 加载成功才加入，失败清除缓存并允许重选重试。
- 资产为霞鹜文楷 v1.530 Regular/Medium、仲春 v0.23-beta Regular，完整转 WOFF2，不裁字形/轮廓；内部重命名 MulEditor WenKai/MulEditor Fangsong，遵守 OFL 保留名称条件。三款共 38,636,964 字节，各覆盖 GB2312 全部 6763 汉字；400/500/400 字重，不声称原生700。保留版权、许可、来源摘要及固定 fonttools/Brotli 转换脚本；null-transform 保留 glyph/loca 等非命名表字节，verify-only 通过。完整说明见 `src/assets/fonts/README.md`。
- 仅将所选内置字体、完整 OFL 及适用的 Cormorant 上游许可内嵌 HTML；应用信息按钮离线显示完整许可。完整字库使当前夹具 HTML 约 24–28 MB，系统字体导出不带这份正文大字库；应用字体无需 CDN，Monaco 整体离线限制保持。
- 本机 Windows 实际执行：类型检查、144 单元测试、前端构建、0.3.12 版本一致性、locked cargo check/test（23项）通过；测试收集58项，未在本机启动 Playwright 浏览器，完整运行交由 CI。机械 UI 检测无发现；独立只读复核无阻塞项。
- Ego Lite 0.6.5.39 实操：两款真实 FontFace 解码成功，正文换字体而代码/Monaco仍等宽；无编辑保存逐字节保真，真实编辑→换字体→撤销恢复原文；重载恢复偏好，未安装商业字体禁用，模拟网络阻止字体时明确回退、解除阻止后真实重试成功。1040px 状态栏无溢出、路径保留，信息面板完整许可可读且在窗口内，Escape 可关闭。
- 实际下载的两个独立 HTML 以本地文件打开并通过 CDP 断网：正文/标题与 KaTeX FontFace 均真实 loaded，字形度量区别于 fallback，SVG 图表、公式和本地图片均正常，代码仍等宽。截图为本轮公开夹具：[文楷](assets/font-wenkai-0.3.12.png)、[仲春](assets/font-sotyr-0.3.12.png)。Markdown 源码模式本来不并排显示预览，回归按真实模式切换验证渲染，未增加双栏模式。
- 发布源 `9599d72803bd6d8ac3d73438106f82cc07d84dcb` 已推 main。本地干净源码的 Tauri --no-sign 构建与 package-release.ps1 成功，未改安装钩子。[main CI](https://github.com/walcracia/muleditor/actions/runs/51725874126) 通过 144 单元、58 Chromium、23 Rust 测试。[网页产物](https://github.com/walcracia/muleditor/actions/runs/51725874126/artifacts/17824773283) 已实下载，41,272,452 字节，SHA-256 `cb1bec4f2a7ceaa36df4ea92d0103cd361a3d8a281cd68792e8c501dba375e60`，128 个文件、644 处资源引用及字体摘要核对通过。保留至 2027-01-24 12:45:14 Asia/Shanghai。
- [Windows 发布](https://github.com/walcracia/muleditor/actions/runs/51726495091) 成功，已核对 [v0.3.12](https://github.com/walcracia/muleditor/releases/tag/v0.3.12) 注释标签对象 `de2f7d35e59706ecf7771d6c980548203776fe26` 指向上述发布源。2026-12-27 实际下载三个附件，大小、GitHub 摘要和[清单](https://github.com/walcracia/muleditor/releases/download/v0.3.12/SHA256SUMS.txt) 一致。[安装包](https://github.com/walcracia/muleditor/releases/download/v0.3.12/MulEditor-0.3.12-windows-x64-setup.exe) 43,562,719 字节，SHA-256 `46a83b70547b522fbdb1e6496f809c72273ee5e0bfdae52853880d46eeff7cc9`。[便携包](https://github.com/walcracia/muleditor/releases/download/v0.3.12/MulEditor-0.3.12-windows-x64-portable.zip) 43,983,737 字节，SHA-256 `b6c524fbaba6ade706833e45983923e64cb2ff95cabd1e03152304592bb579b1`。ZIP 仅含 x64 EXE 与 README，版本、源提交、链接和离线许可入口正确。程序与安装器版本均为 0.3.12，均未签名。
- 原生 GUI、安装升级与商业字体的真实安装未执行。接班先 `git status --short --branch`、`git fetch origin --prune`，工作区干净时 `git pull --ff-only`，新电脑 `npm ci`。包含本交接的提交由 `git log -1` 查看，不移动历史标签。

## 已发布交接：2026-12-09 本地引用跳转（0.3.11；原生 GUI 未实测）

- 用户反馈：真实 Markdown 索引中的引用无法跳转。基准 `9c33deaee4ba7eb1017972e0bdb9e376bcc4a92d`，已检查干净 main 并 fetch/pull；集成分支 `agent/reference-navigation-20261209`。只读核对截图所示源文件的三个 Markdown 目标均真实存在，没有修改或公开用户文档内容。
- 根因：当前索引与导航仅查找已打开标签；未打开文件直接报“未解析”，不会从磁盘加载。沉浸正文已有 Ctrl/⌘＋点击约定，普通点击用于编辑；顶部引用按钮仍应尝试打开未加载文件。
- 设计/范围：点击时按源文档物理路径的父目录解析本地受支持文本，支持上级路径、中文/空格/百分号编码及片段；已打开的准确路径保留 dirty/ID/撤销，不能按同名文件猜错。新文件按需读取并开标签，再定位锚点。缺失、无权限、超限、编码错误和不支持格式给出明确反馈；浏览器没有物理路径时说明需选择文件/文件夹。不新增 PDF/二进制/可执行文件的系统打开或远程 URL 执行。
- 分工与验收：Rust 路径/只读命令、前端解析/导航、IPC 浏览器回归在独立工作树；主 agent 负责整合、Ego 实操、版本、构建、发布与交接。验证多级相对路径、编码、同名冲突、已有草稿/撤销、锚点、失败与异步切换；实际执行与未执行项以下文为准，不把计划或历史结果记为完成。
- 模块：Rust `open_local_reference({sourcePath,target})` 按源文件父目录只读，成功返回 OpenedTextFile，错误为 `{kind,message}`（missing/unavailable/unsupported/invalid/tooLarge），最大 5 MiB/UTF-8；先分片段/查询再解码一次，支持驱动器、普通/扩展 UNC，拒绝 URL/协议相对/设备命名空间，不启动外部程序。`localReferences.ts` 与 `workspace.ts` 负责准确路径身份及共享锚点，Markdown 引用复用解析器，不从代码块/图片误提取；表格引用继承所在行，含 front matter 行偏移。
- 编辑保护：App 延迟读取、按当前状态合并，并用请求序号、当前源/路径防止迟到导航覆盖用户选择；已打开文档不重读覆盖。沉浸链接保留 Ctrl/⌘ 点击与脚注展开，缺失本页锚点也进入错误反馈。`editorModelUri.ts` 对文档 ID 编码并使用固定 /tab/ 段，EditorPane 以解析后的字段校验，修复中文/空格/保留字符及盘符大小写导致的源码定位失配；DocumentTab ID、dirty、撤销不改，Monaco 0.56.0/CDN/worker 保持。
- 本机验证：类型检查、142 单元测试、前端构建与 0.3.11 版本检查通过；后端独立目标目录 locked check/test 通过，23 Rust 测试含真实文件系统的路径、编码、缺失、超限/非 UTF-8/分享锁测试；UNC 仅做路径单元测试，未访问 SMB。新增 6 项浏览器行为回归已类型检查/收集，未在本机启动 Playwright 浏览器；正式运行待 CI。
- Ego 实操通过：真实浏览器 Ctrl 点击打开多级编码路径/表格链接，避开另一目录同名文件，目标章节可见；草稿与撤销保留，重复打开不重读；顶部按钮首次加载 Monaco 后准确显示源码第 163 行，切回沉浸仍定位正确。本页缺失锚点、缺失文件、PDF 不支持均有明确反馈；延迟加载不抢走其他草稿或覆盖校验状态；无桌面桥的浏览器给出选择文件/目录指引。Ctrl 修饰通过 Ego CDP 原生输入验证，高层 click 无修饰选项；IPC 使用公开模拟夹具，非用户真实文档或原生 GUI。
- 独立路径/异步/编辑身份与 React 检查无剩余阻塞问题；实操发现并修正了表格行号回退为 1、沉浸绝对路径/缺失锚点入口、Monaco URI 比较失配。原生 GUI/实际安装升级本轮未执行，原有后台限制保留，不把 Rust 文件测试或浏览器模拟记为桌面端到端通过。正式构建与远端实际结果见下文。
- 发行源：`358f3207ccd43d4e974adee6cf7c491c7a80cee6` 已快进并推送 main；从该干净提交运行 `npm.cmd run tauri:build -- --no-sign` 成功生成正式配置 EXE/NSIS，package-release.ps1 使用 SourceCommit/ExpectedVersion 0.3.11 生成两个包与清单。新注释标签 v0.3.11 对象 `6db71dcae6b9594572eedeb1cefb699a45ab23b2` 已推送，经 GitHub API 确认指向发行源，未覆盖旧版本。构建保留大 chunk/STATIC_VCRUNTIME 既有提示，未改系统关联 hook 或依赖。
- 云端：[main CI](https://github.com/walcracia/muleditor/actions/runs/48218953339) 绑定上述发行源成功，日志确认锁定安装、版本/类型/构建、142 单元、53 浏览器及 23 Rust 测试通过。53 项含本轮 6 项引用导航回归，以及既有编辑/模式/预览与实际离线下载 HTML 净化、图片、图表、公式和字体检查。
- [前端 artifact](https://github.com/walcracia/muleditor/actions/runs/48218953339/artifacts/16244273769) 已实际下载（2,696,793 字节），SHA-256 `325116a3b95ad0e7c933b2ac1b9e09fec6119699da27512b1a2f030ace44e6ff` 完全匹配 GitHub digest；index/123 资源、379 处本地引用完整，产物包含新引用桥接及模型 URI 修复。保留至 2027-01-08 11:17:06 Asia/Shanghai。
- [Windows Release](https://github.com/walcracia/muleditor/actions/runs/48219374201) 已成功，从同一 tag 全新构建并公开 [v0.3.11](https://github.com/walcracia/muleditor/releases/tag/v0.3.11)。三个正式附件已实际下载，全部大小/摘要匹配 GitHub，两包同时匹配 SHA256SUMS，标签源提交也已通过 API 独立确认。公开说明包含本次变化、Ctrl/⌘ 点击约定、源提交及实际验证边界。
- 下载：[安装包](https://github.com/walcracia/muleditor/releases/download/v0.3.11/MulEditor-0.3.11-windows-x64-setup.exe)（4,575,334 字节，SHA-256 `8870e521572abd576651d5fad97e5d750310080a4afd83f63d2801dea6143f7b`）；[便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.3.11/MulEditor-0.3.11-windows-x64-portable.zip)（5,429,219 字节，SHA-256 `8a961f3fdb7bdd4429c049fa1246234f7867e612cfd773f37b1e3f2a61894650`）；[校验清单](https://github.com/walcracia/muleditor/releases/download/v0.3.11/SHA256SUMS.txt)。ZIP 仅含 EXE 和 README，源提交/版本/URL 正确；解压核对程序 PE32+ x64，程序及安装器 FileVersion/ProductVersion 均 0.3.11、均 NotSigned；EXE SHA-256 `04bf0c7afc93be2d6c3f599b1c25cf0c8c34b1c6e942b905d2b969f93e06c196`。下载版没有启动，不记为原生 GUI 验收通过。
- 接班：源码、锁文件、设计、交接与可下载生成物已完成交付。包含本交接的后续提交仅确认发布文档，运行 `git log -1` 查询；新电脑先核对状态、fetch，干净工作区 `git pull --ff-only`，首次 `npm ci`，按用户后续需求继续。v0.3.11 不移动、不重用或替换已公开附件。原生 GUI/安装升级与 UNC SMB 验证边界继续保留，补验须遵循本机后台工具偏好，不自动转前台；升级前保存并退出旧版。不要通过修改用户引用文档来掩盖解析错误，也不要将本次支持的文本引用误扩展为任意系统程序启动。

## 已发布交接：2026-12-09 面板开关记忆（0.3.10；原生重启未实测）

- 用户要求：记住工作区、问题、大纲三个面板的独立显隐状态，重启后与上次一致。基准 `06e15b94464990890380f51c46331b3b4b26145a`，已检查干净 main 并 fetch/pull；集成分支 `agent/panel-visibility-20261209`。
- 设计：本机持久化 `muleditor.panelVisibility.v1`，字段 workspace/problems/outline；首次默认全部展开，按字段接纳布尔值，损坏或缺失字段使用默认值。首次渲染前恢复，顶部开关和面板关闭按钮使用同一份状态；不保存正文、编辑模式或对比状态。存储不可用时保持内存操作可用。
- 验证范围：真实界面开关/关闭按钮、混合状态、刷新/重新打开、坏数据回退与存储拒绝；与已有语言/缩放/最近文件偏好共存。原生工具仅使用 cua-driver 后台，网页使用 Ego；实际已执行与未执行项以下文为准，不将浏览器测试冒充真实原生重启。
- 已完成：`panelVisibility.ts` 读取/保存已知布尔字段，App 在初始化时恢复并在变化后保存；三个顶部开关及关闭按钮均接入。未新增依赖；npm/Cargo/Tauri 项目版本同步 0.3.10。类型检查、126 单元测试、前端构建、版本校验通过。Ego 真实点击验证混合布局刷新恢复及关闭页面后新页恢复通过；新增 3 项浏览器回归已类型检查/收集，本机没有启动 Playwright 浏览器。独立代码审查无阻塞问题，其余实际验证与发布结果见下文。
- 发行源：`cc8010834f2a0fe7d1a57ba3ef74cf9b505ce764` 已快进推送 main；新注释标签 v0.3.10（对象 `8e8d948e71a87830fac7178864cd5e3b15e1d4a3`）已推送。Ego 进一步验证有效部分布尔值保留、非法字段/损坏 JSON 回退，以及 storage 被拒绝时三个面板可关闭/重开且无页面错误；实际页面刷新和关闭后新页恢复均通过，属于浏览器实操而非原生重启。
- 原生：干净发行源先用独立 identifier/WebView2 目录 overlay 完成隔离构建；本轮已挂载 cua-driver MCP，其后台 `launch_app(start_minimized:true)` 返回 `background_unavailable`，明确说明 Windows 未授予防止激活所需的前台锁，未启动进程。没有改用其他工具或前台输入，原生重启与实际安装/升级未执行。之后重新按正式配置执行 `npm.cmd run tauri:build -- --no-sign` 成功，标准 package-release.ps1 使用本轮 SourceCommit/ExpectedVersion 0.3.10 生成 EXE、NSIS、便携 ZIP 和清单，未分发隔离配置。保留既有大 chunk/STATIC_VCRUNTIME 提示，没有新增依赖或扩大审计修复范围。
- 云端：[main CI](https://github.com/walcracia/muleditor/actions/runs/48206152689) 绑定上述发行源成功，锁定安装、版本/类型/构建、126 单元测试、47 浏览器回归、15 Rust 测试均通过。47 项含本轮 3 项偏好行为，以及实际下载 HTML 离线渲染、净化与既有编辑/导出回归。
- [前端 artifact](https://github.com/walcracia/muleditor/actions/runs/48206152689/artifacts/16237853447) 已实际下载（2,694,790 字节），SHA-256 `e9fa3c1fe29367bab808d873cd3ccaefeb4c20c18a04099be2b53aea937b0ba5` 与 GitHub digest 匹配；index + 123 资源、379 处本地引用完整，产物含本轮偏好键。保留至 2027-01-08 09:43:31 Asia/Shanghai。
- [Windows Release](https://github.com/walcracia/muleditor/actions/runs/48206793442) 绑定上述发行源成功，从 tag 全新构建并公开 [v0.3.10](https://github.com/walcracia/muleditor/releases/tag/v0.3.10)。三个附件均已实际下载，大小/摘要全部匹配 GitHub，两包同时匹配 SHA256SUMS；标签源提交也经 API 独立确认。公开说明包含本轮变化、升级后设置一次开始记忆、源提交及验证限制。
- 下载：[安装包](https://github.com/walcracia/muleditor/releases/download/v0.3.10/MulEditor-0.3.10-windows-x64-setup.exe)（4,578,868 字节，SHA-256 `cede8e8e455b092d9c713c1218d857b98b68f596f0576ad82f6499f2cb5a3f09`）；[便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.3.10/MulEditor-0.3.10-windows-x64-portable.zip)（5,424,956 字节，SHA-256 `8a71fcfa0fa723bb2c8b498f6be08844d733e71665c3f871048f470e5072d7d0`）；[校验清单](https://github.com/walcracia/muleditor/releases/download/v0.3.10/SHA256SUMS.txt)。ZIP 仅含 EXE 和 README，源提交/版本/Release URL 正确；解压确认 PE32+ x64，程序与安装器 FileVersion/ProductVersion 均 0.3.10、均 NotSigned，EXE SHA-256 `3a4813e660b0260b87983a54f1a403c6e788b6509c472ab55d762b902daed7f2`。下载版未启动，不以产物/浏览器测试代替原生重启实操。
- 接续：源码、依赖版本、设计、交接与下载交付已完成；包含本交接的后续提交仅确认发布文档，运行 `git log -1` 查询。新电脑先按根约定核对状态、fetch，干净工作区 `git pull --ff-only`，首次 `npm ci`。旧版本未记录布局，升级后需设置一次；偏好按本机应用数据保存，不在 Git 或其他电脑间同步。若补验原生重启，使用独立 identifier/数据目录并遵循桌面后台约束，不能未经授权转前台；既有单实例原生实操待补记录仍保留。下一次迭代优先服从用户需求，v0.3.10 不移动、不重用、不替换已公开附件。

## 已发布交接：2026-12-08 单实例与外部文件转交（0.3.9；原生实操待补）

- 用户要求：先打开一个 Markdown，再双击另一文件时使用已有主窗口的新标签，不再保持多个编辑器进程。基准 `f73f52e95eb73a4a3ec5bf188aca31d6e178a29c`，已检查干净 main 并安全 fetch/pull；旧代理端口失效，临时直连参数成功，未修改全局配置。集成分支 `agent/single-instance-20261208`，目标 0.3.9。
- 设计：使用官方单实例插件，后续启动只转交文件路径并恢复主窗口；Rust 队列保存待接收请求，事件仅唤醒，前端读取并处理后确认，防止首次加载/监听尚未就绪时丢文件。相对路径按第二次启动的工作目录解析。
- 文档保护：新路径加入标签并激活；已打开的 Windows 同路径仅切换，保留正文、dirty 和撤销，不用磁盘内容替换现有编辑。启动与外部转交顺序协调，错误不得清空工作区，后续请求仍可处理。
- 模块：`src-tauri/src/lib.rs` 在首个插件注册前创建共享队列，`pending_open_requests` 为非破坏快照，`acknowledge_open_requests` 仅移除指定 ID；首次启动与转交共用路径解析。官方 single-instance 2.5.5 的并发启动重试要求 Tauri >=2.12，本轮锁定 Tauri 2.12.0 及兼容运行时依赖，dialog 保持原锁定版本。前端 `desktopOpenRequests.ts` 先监听再读取一次启动文件，串行处理至空队列；`externalFiles.ts` 按最新工作区合并，现有标签对象与 ID 保持不变。
- 分工：Rust、前端、浏览器 IPC 回归在独立工作树完成；独立审查推动修复处理期间无第二次唤醒的队列遗漏、Save As 与外部打开同时发生的旧对象插入风险。主 agent 负责整合、文档、真实验证及发布。用户最新工具偏好为桌面 `cua-driver` 后台、网页 `ego-browser`；本机未挂载 Cua MCP，使用同工具 CLI 后台服务，没有切换内置 Computer Use 或前台输入。
- 已验证：本机 Windows x64，锁定 `npm ci`、`npm run check`、`npm test`（126/126）和 `npm run build` 通过；版本校验 0.3.9 通过。后端独立目标目录最终 locked cargo check/test 通过，15/15 测试。新增前端 13 项单元测试与 7 项浏览器回归；本机浏览器实操使用 Ego，不启动 Playwright 浏览器。Ego、原生构建与云端实际结果见下文；真实原生界面验收因后台工具拒绝而未执行。
- 验收范围：连续启动、启动早期转交、多个文件、路径含中文/空格/相对路径、重复文件/另存后身份及 dirty/撤销保护；区分实际原生进程/窗口与浏览器 IPC 模拟，实际已执行/未执行项以下文为准。
- 发行源：`9aa6b511362c555fd8729e4a3b99e73c9b974f3a` 已快进到 main 并推送；注释标签 v0.3.9 对象 `a8635e5b0dd06d0df660e41020d00a6a535d4d29` 已推送，未覆盖旧版本。Git 直连后续超时，改用本机临时代理参数恢复，未写入仓库或全局配置。首次原生构建因 Rust 2.12/API 2.11 minor 不一致失败，已同步 `@tauri-apps/api` 与 npm 锁文件到 2.12.0；最终类型检查、126 单元测试和前端构建重新通过。
- Ego 实操：最终 API 2.12 构建中，启动前/延迟启动的队列按序打开，重复 Windows 大小写/斜杠路径保留 dirty 正文，切换后撤销恢复原文，实际保存 IPC 内容正确；单次唤醒排空三次请求，另存后重开原文件得到独立标签，原标签草稿/撤销不丢，失败请求不清空工作区且后续恢复，无文件唤醒不建空白页。追加 JSON 后当前格式为 JSON、Monaco 实际加载完成；始终仅一个 Ego Page。浏览器 IPC 模拟不等于 Windows 原生互斥验收。
- 原生验证边界：使用独立 identifier 和 WebView2 目录的配置 overlay 构建成功；`cua-driver` 0.73.6 后台 `launch_app(start_minimized:true)` 返回 `background_unavailable`（app_launch），后续目标窗口列表为空。本轮未执行真实原生启动/双击/窗口恢复验收，没有转用内置 Computer Use、其他工具或前台输入，也未安装/卸载用户程序。协议路径/队列/并发/确认由 15 项 Rust 单元测试覆盖；实际 Windows 行为需在允许后台启动的环境或用户手动操作中补验。
- 正式配置已重新执行 `npm.cmd run tauri:build -- --no-sign`，EXE/NSIS 成功；`scripts/package-release.ps1` 使用发行源与 ExpectedVersion 0.3.9 生成两包和清单。EXE 为 x64，11,998,720 字节、FileVersion/ProductVersion 0.3.9、NotSigned。本机构建保留既有大 chunk 提示和 STATIC_VCRUNTIME 弃用提示；npm audit 仍为 3 low/1 high，未在本轮扩大范围强制升级。系统默认应用关联 hook 未改；本轮生成 NSIS 为 currentUser，包含并调用原 hook，没有通用 APP_ASSOCIATE。
- 云端：[main CI](https://github.com/walcracia/muleditor/actions/runs/48040333208) 与 [相同源的分支 CI](https://github.com/walcracia/muleditor/actions/runs/48039760967) 均成功，绑定上述发行源的全新锁定安装、版本/类型/构建、126 前端测试、44 浏览器回归和 15 Rust 测试通过。浏览器回归包含实际下载 HTML 的离线公式、图表、字体、本地图片与净化，不是仅检查预览。
- [main 前端 artifact](https://github.com/walcracia/muleditor/actions/runs/48040333208/artifacts/16158531871) 已实际下载（2,694,719 字节），ZIP SHA-256 `0e973d591e39150b0f9aea9ff75472cab27959b8b344c98dd6cf3c2065a2a4d9` 与 GitHub digest 完全匹配；index.html + 123 资源，379 处本地引用均存在。保留至 2027-01-07 18:35:16 Asia/Shanghai，过期后使用 Release 或重新构建。
- [Windows Release](https://github.com/walcracia/muleditor/actions/runs/48040341341) 已成功，从 tag 全新构建并公开 [v0.3.9](https://github.com/walcracia/muleditor/releases/tag/v0.3.9)，三个正式附件均已实际下载，大小与服务端摘要全部一致，两包同时匹配校验清单。注释标签已通过 GitHub API 独立确认指向发行源；公开发布说明包含本次变化、源提交及真实原生验证限制，没有替换旧版附件。
- 正式下载：[安装包](https://github.com/walcracia/muleditor/releases/download/v0.3.9/MulEditor-0.3.9-windows-x64-setup.exe)（4,577,263 字节，SHA-256 `dee8246ffe73dfdaaa53bb9b39513ff81815fb114c527086f57853e9515a47cd`）；[便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.3.9/MulEditor-0.3.9-windows-x64-portable.zip)（5,424,272 字节，SHA-256 `74750b7e70e25d165e1eedf8b75df3824129b415fa4fcf914aeb1694471a6298`）；[校验清单](https://github.com/walcracia/muleditor/releases/download/v0.3.9/SHA256SUMS.txt)。ZIP 仅含“哞-编辑器.exe”和 README，源提交/版本/Release URL 正确；已解压核对 PE32+ x64，EXE 与安装包 FileVersion/ProductVersion 均为 0.3.9、均 NotSigned，EXE SHA-256 `607faa88b3ad9855cba679d3d76cbac4552fa47ccc90f8aab251e633fef35d36`。下载版没有启动，原生实操不能写为通过。
- 接班：源码、锁文件、设计、交接及可下载生成物已形成闭环；包含本交接的后续提交仅更新发布确认文档，运行 `git log -1` 查询。新电脑先按根约定核对状态、fetch，干净工作区 `git pull --ff-only`，首次 `npm ci`；v0.3.9 不移动、不重用。唯一明确待补的本轮验收是 Windows 实际双击/同进程转交/恢复与安装升级流程，按 RELEASING 的公开夹具步骤在后台工具可用或用户手动环境验证；本机未获前台授权时不能自动升级输入方式。后续开发优先级继续遵循用户的新要求。

## 已完成交接：2026-12-07 沉浸编辑区域加宽（0.3.8）

- 用户反馈：宽屏下沉浸正文两侧留白偏多，希望适当加宽，让每行显示更多字符。基准 `13aefaa`，已核对干净 main、fetch/pull 无新提交；集成分支 `agent/immersive-width-20261207`，版本 0.3.8。
- 实现：仅将 `src/immersive.css` 的 `.immersiveDocument` 最大宽度从 84ch 增到 120ch，保留 14px 字号、行距、边距、居中和缩放；宽屏更多利用横向空间，窄窗口与面板展开时仍受编辑容器约束。独立 HTML 导出仍沿用原有 84ch 阅读版式。
- 本轮沿用刚完成的锁定 `npm ci`（依赖未改，仅项目版本变为 0.3.8），类型检查、前端构建、113 前端测试、版本校验、Rust check/test（`--manifest-path src-tauri/Cargo.toml --locked -j 1`，9 项）通过。保留既有大 chunk 提示，未添加测试或依赖。
- 实际 Edge 宽屏 A/B：同一示例文档、1920×1080/100%、侧栏关闭，正文外宽 689.625→985.1875 CSS px（+42.86%），中文段落 8→6 行；字号 14px、横边距 42px、工具栏 44px、状态栏 25px 不变，无 shell 水平溢出。旧宽度通过同一浏览器页临时覆盖 84ch 再恢复进行对照，不改源代码。用户要求查看后已展示实际截图：[加宽](assets/muleditor-0.3.8-immersive-wide-zh.png)、[旧宽对照](assets/muleditor-0.3.8-immersive-before-zh.png)，均为公开示例内容。
- 实际浏览器矩阵 18 组通过：1040/1600/1920 × 100%/150%/200% × 两侧栏开/关，无编辑 shell 或页面水平溢出、文档边界保持在编辑容器中，字体和工具栏尺寸不变。1920/100% 下英文段落也从 13→8 行；1040 两侧栏开启时已受 560px 容器限制，前后同宽属于预期。表格和代码保留局部滚动；[英文窄窗口](assets/muleditor-0.3.8-immersive-en-minimum.png)已核对。
- 实际保存 Markdown 与输入夹具逐字节 SHA 一致；下载的独立 HTML 离线打开后仍使用 `min(100%,84ch)`、缩放 1，实测宽度 633.9375px 与同页 84ch 探针一致。未将界面 DOM 反推为导出，不为低影响 CSS 添加镜像测试。静态设计扫描无匹配，不能代替完整浏览器审计。
- 附加状态探针首次误用英文可访问名称而中断，修正验证脚本后，100%→150%、面板切换及复位都保持 Saved。恢复输出报告时重复同一矩阵与字节检查，结果一致；未改产品源码、测试断言或生成永久测试。报告中的未找到 favicon 404 不影响文档功能。
- 发行源 `4fbbf004878a4a81f1b1754a7447309b04f7e034` 已推送 main/v0.3.8。从该干净提交执行 `npm.cmd run tauri:build -- --no-sign`（Rust release 1 分 36 秒）和标准打包脚本（版本/源提交参数）通过，生成 EXE/NSIS/ZIP/校验清单。源码变更仅一条沉浸样式、项目版本和相关文档/公开截图，未改变 Windows 候选注册。
- 本机构建版隐藏启动冒烟通过：使用公开 Markdown 和全新隔离 WebView2 用户目录，EXE 版本 0.3.8、GUI 输入就绪、6 个隔离 WebView2 子进程存在且主 WebView2 的父 PID 匹配；随后只关闭本次测试 PID。该项不冒充桌面可见布局验收；宽度/换行的图形证据来自实际 Edge。没有更改用户已安装版本、打开文件或默认应用。
- [云端 CI](https://github.com/walcracia/muleditor/actions/runs/47799017152) 成功：锁定安装、版本/类型/构建、113 前端测试、37 Chromium（57.5 秒）、9 Rust 测试通过。[网页 artifact](https://github.com/walcracia/muleditor/actions/runs/47799017152/artifacts/16051670214) 已实际下载，index.html + 123 个资源，JS/CSS 入口完整，实际 CSS 含 `max-width:120ch`；保留至 2027-01-06 18:25 Asia/Shanghai，服务端摘要 `sha256:875082a195e672cc09ba5bb2fadbb72788d9f435e2f142f4d6859992594f8738` 与上传日志一致，未独立复算归档摘要。
- [Windows Release](https://github.com/walcracia/muleditor/actions/runs/47799684899) 成功，[v0.3.8](https://github.com/walcracia/muleditor/releases/tag/v0.3.8) 已公开，三个附件均实际下载，服务端大小/摘要及两包校验清单匹配。注释标签对象 `c74913638daeb74b24906bfb351e383a5647e104` 经 API 确认指向同一发行源。ZIP 仅 EXE/README，README 完整源提交一致；EXE 11,545,088 字节、版本 0.3.8、x64/PE32+，EXE/安装器均 NotSigned，EXE SHA-256 `c08e826b6b578ef9dad7b13325e7b5241a1ef9861c97e39a9e113ee36af2e1ff`。
- 下载：[安装包](https://github.com/walcracia/muleditor/releases/download/v0.3.8/MulEditor-0.3.8-windows-x64-setup.exe) SHA-256 `81944b693ee8a1ba5ddcdcaa4a399a242bef6112244e436c54c213ad05ddfdb6`；[便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.3.8/MulEditor-0.3.8-windows-x64-portable.zip) SHA-256 `68ca8235978db6d03bf130059f308931aa42374734d251fc41bece4ab8c2771a`；[校验清单](https://github.com/walcracia/muleditor/releases/download/v0.3.8/SHA256SUMS.txt)。本地交付也已解压官方 ZIP，其他电脑可从公开下载重建，README 已更新最新指针。
- 下载版隐藏启动冒烟通过：全新隔离 WebView2 目录和公开 Markdown，EXE 版本 0.3.8、GUI 输入就绪、主进程存活且存在使用该隔离目录的 WebView2 主子进程；随后只关闭该测试 PID。未在用户当前安装目录执行安装/卸载；本轮不冒充完整安装升级流程或桌面可见布局验收，图形证据为上述真实 Edge。
- 下一步：实现、检查、推送与可下载发布均完成。包含本交接的后续提交只确认文档，精确提交运行 `git log -1`；新电脑检查 Git 状态、fetch，干净工作区 `git pull --ff-only`，首次 `npm ci`。需要进一步调整行宽时继续改 `src/immersive.css`，同时保留窄窗口和导出边界，不移动 v0.3.8 或替换附件。既有 CDN/未签名/会话不持久化限制保留。

## 已完成交接：2026-12-07 Windows Markdown 安装关联（0.3.7）

- 用户需要安装版，安装后可在 Windows“打开方式”列表中选择为默认 Markdown 软件。现有 0.3.6 安装包没有文件类型注册，不把旧包描述为已经支持。
- 基准 `dc11b93ebe7d3554bf785f05dbe0496d4ae96981`，已 fetch 并以直接连接参数安全 pull，远端无新提交；分支 `agent/md-association-20261207`，计划版本 0.3.7。普通 pull 使用旧本机代理失败，未改变全局 Git 配置。
- 范围：注册 `.md` / `.markdown` 的候选处理程序与带引号的文件打开命令，提供用户默认应用选择步骤；复用已有启动参数读文件流程。默认选择由用户在 Windows 确认，不修改受保护的 UserChoice，不关联其他文档类型。
- 实现：`src-tauri/windows/installer-hooks.nsh` 在 HKCU 注册独立 ProgID、两种扩展的 OpenWithProgids、Applications 的名称/SupportedTypes/命令、Capabilities 和 RegisteredApplications，并通知 Shell 刷新。卸载在 POSTUNINSTALL 中核对打开命令属于本安装目录，再移除自身值及键，保留扩展共享键、其他应用及默认选择。
- 没有使用 `bundle.fileAssociations`：本机锁定 CLI 2.11.2 的实际 FileAssociation.nsh 会覆盖扩展默认 ProgID，且卸载会恢复备份值，与“仅添加候选”目标不符。NSIS 显式 currentUser，hook 使用 HKCU，不依赖卸载时可变化的 Shell context；未来更改安装模式需一同审查此策略。
- 本轮 Windows x64 / Node 22.14.0 / npm 10.9.2 / Rust 1.99.1：全新 `npm ci`、类型检查、前端构建、113 前端测试、版本校验、Rust check/test（`--manifest-path src-tauri/Cargo.toml --locked -j 1`，9 项）通过。未改依赖版本，安装审计报告 3 low/1 high，未做强制升级；保留既有大 chunk 提示。前端编辑/渲染未变，本机未重复浏览器全量；云端 CI 仍会执行完整回归。
- 发行源 `84d62fa3aef6b8e18f115d883126875a7e65a56f` 已推送 main，新注释标签 v0.3.7 指向该源；从该干净提交执行 `npm.cmd run tauri:build -- --no-sign`（release 编译 1 分 41 秒）和标准打包脚本（版本/源提交参数）通过，生成 EXE、NSIS、ZIP、SHA256SUMS。直接 Git 连接后续出现 reset/超时，改用本机已验证的临时 HTTP 代理参数后推送成功，未修改全局配置。
- 实际生成的 installer.nsi 为 0.3.7/currentUser，包含项目 hook 并调用 POSTINSTALL/POSTUNINSTALL，完整 makensis 编译成功，没有调用旧 APP_ASSOCIATE/APP_UNASSOCIATE。额外只预处理实际 hook 的 harness 使用生成脚本中的真实身份定义，检查 15 项 HKCU 写入、中文显示名、候选/Capabilities/RegisteredApplications、双引号命令、两个卸载路径归属判断与候选值清理通过，无扩展默认值或 UserChoice/FileExts 修改。全脚本 `/PPO` 先因已有 SemverCompare 插件解析失败，未记为通过；harness 仅将通知宏在预处理中置空，不代表执行注册或 Shell 通知。完整构建仍以真实原生编译成功为证。
- 原生路径验证通过：以全新隔离 WebView2 目录启动公开夹具“中文 空格 示例.md”，实际可访问性树读到完整文件名、沉浸正文“Chinese and spaced file argument opened successfully.”及已保存状态。核对 WebView2 主子进程的父 PID 和隔离目录。正常关闭尝试遇到输入/坐标状态限制，随后只结束本次已核对路径的测试 PID；未操作用户原有安装实例或默认应用。
- [云端 CI](https://github.com/walcracia/muleditor/actions/runs/47794122474) 成功，绑定发行源的锁定安装/版本/类型/构建、113 前端测试、37 Chromium（1.2 分钟）、9 Rust 测试通过。[前端 artifact](https://github.com/walcracia/muleditor/actions/runs/47794122474/artifacts/16048842234) 已实际下载：index.html + 123 资源，JS/CSS 入口存在；保留至 2027-01-06 17:56 Asia/Shanghai。服务端 digest `sha256:b9b8477fefc1a5d869186c285dd5dc95ca20635d4b4b4ff653234a5c8e43a98a` 与上传日志一致，未独立复算归档摘要。
- [Windows Release](https://github.com/walcracia/muleditor/actions/runs/47794505343) 成功，[v0.3.7](https://github.com/walcracia/muleditor/releases/tag/v0.3.7) 已公开，三个正式附件均已实际下载，大小/服务端摘要/两包校验清单一致。注释标签对象 `7bfa331c63fed63523d1fe869b042a28762107d7` 经 API 确认指向上述发行源，ZIP 内仅哞-编辑器.exe 与 README.txt，README 源提交匹配。EXE 11,545,088 字节，FileVersion/ProductVersion 0.3.7、PE x64/PE32+，EXE/安装器均 NotSigned；EXE SHA-256 `599d433f2b56f917bfb04f3f0c1d04f538e0c9b15d53890ab677c8e158fc7914`。下载版 EXE 本轮未重复启动，实际界面证据来自同源本机构建。
- 下载：[安装包](https://github.com/walcracia/muleditor/releases/download/v0.3.7/MulEditor-0.3.7-windows-x64-setup.exe) SHA-256 `e617221ae8590b8eca782835204e996a480126ef2c97057c5d3ec4ea5a0d0b11`；[便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.3.7/MulEditor-0.3.7-windows-x64-portable.zip) SHA-256 `23471caf2d5d79fdbfd886cb8ea31e26acbda22c8d057b5d99b2cd530fb38dfd`；[校验清单](https://github.com/walcracia/muleditor/releases/download/v0.3.7/SHA256SUMS.txt)。README 指向 0.3.7，可在其他电脑直接下载，不依赖本地输出目录。
- 实际安装反馈：用户第一次运行本地 0.3.7 后报告“打开方式”中没有。只读检查发现主程序缺失、仅旧 0.3.5 卸载器仍在，32/64 位当前用户注册均没有本程序项，未确定该次安装未落地的具体原因。没有将它记为通过；也排除了 hook 包含顺序假设，按实际先 include、后定义身份的顺序预处理，26 行注册操作/归属判断与原检查一致。
- 用户重新安装同一 0.3.7 后明确确认“打开方式出现了”。随后本机只读复查确认安装主程序版本 0.3.7，HKCU 中两个扩展候选、自有 ProgID 引号命令、Applications 显示名、Capabilities 和 RegisteredApplications 均存在且一致。该项为用户实际安装/系统界面确认与本机注册读取证据，不是自动化安装。默认选择仍由用户点击“始终”确认，本 agent 未修改 UserChoice 或代选默认。
- 验证边界：agent 没有在用户已有目录执行安装/卸载；原生参数与候选注册已验证，卸载和完整独立用户/VM 的首次安装/升级全流程未自动验收。单独传 `/D=` 不能隔离 Tauri 的既有产品查找，不能冒充沙箱。先前首次安装未落地的原因未查明，如复现应保留安装界面的详情日志及当时注册/目标目录状态，再定位；不把它直接归因为代码、系统缓存或杀毒软件。
- 下一步：本轮实现、验证、发布及用户确认完成。包含本交接的后续提交仅补充发布/安装确认，运行 `git log -1` 查询；新电脑先检查状态和 fetch，干净工作区 `git pull --ff-only`，首次 `npm ci`。不移动 v0.3.7 或替换附件；新增修复使用新版本。默认应用设置步骤和安装模式约束见 README、RELEASING。

## 已完成交接：2026-11-30 文档缩放与状态栏去重（0.3.6）

- 用户要求：增加放大/缩小及 Ctrl＋鼠标滚轮；截图中的状态栏路径和“已打开＋文件名”重复，仅保留完整路径作为文件标识。
- 基准 `abaaa731d7b178f64ff949d623e1e90b462361b7`，集成分支 `agent/zoom-status-20261130`，版本 0.3.6。渲染/缩放逻辑、状态栏 UI、浏览器回归各在独立工作树完成，主 agent 已整合 App、文档和验证。发行源为 `4e3daf01a05d924fb4288cb450843318c33dbb7e`；包含本交接确认的后续提交仅更新文档，运行 `git log -1` 查询。
- 设计：统一工作台文档比例 50%–200%，每步 10%，底栏减号/比例复位/加号；Ctrl＋滚轮向上放大、向下缩小，普通滚轮保留滚动。比例跨文件和模式并作为本机偏好保存；工具栏与状态栏保持原尺寸。Markdown/源码/Diff/HTML/结构查看同步，缩放不改文档、dirty、保存或导出内容。
- 去重：打开、历史重开、新建和桌面保存成功不再重复播报文件名；路径占用剩余空间，保留完整值和悬停提示。错误、导出及校验等操作反馈保留，不按中英文文案做字符串猜测。
- 模块入口：`src/lib/documentZoom.ts` 管理本机 `muleditor.zoom.v1` 偏好和唯一窗口捕获监听；Monaco/Diff 禁用自带滚轮缩放并更新字体/行高，沉浸/预览仅缩放文档内部。HTML iframe 使用独立捕获监听并在换文档/卸载时移除，不重新设置 srcDoc。缩放变化取消此前模式切换的迟到定位，下一次模式切换仍正常定位。
- 本轮 Windows x64、Node 22.14.0/npm 10.9.2、Rust 1.99.1：全新 `npm ci`、`npm run check`、`npm test`（113 项）、`npm run build`、版本校验，以及 Rust check/test（`--manifest-path src-tauri/Cargo.toml --locked -j 1`，9 项）通过。构建保留既有大 chunk 提示；依赖无变更，既有 npm audit 的 3 low/1 moderate 未在本轮扩大范围处理。
- 浏览器使用本机 Edge，最终 `npm run test:e2e` 37 组通过（48.6 秒）。含真实 Ctrl＋wheel、50%/200% 限制/复位、普通滚动、比例跨文件/模式/重载保持、源码/Diff 字体、HTML iframe 内滚轮和脚本隔离、缩放后编辑/撤销及字节保真、导出仍为原始比例。300 行之后的模式切换也在 120% 下验证。完整回归检查实际下载 HTML 离线公式/图表/字体/图片与净化，桌面路径场景仍为测试 IPC 模拟。
- 首轮专项 6 项通过/1 项失败：导出标题含锚点辅助文字，测试错误地要求完整可访问名称仅为标题。改为检查实际标题锚点并保留标题/尺寸/离线断言后，完整 37 项通过；补上缩放取消迟到定位后再次完整 37 项通过。没有放宽超时或移除保真断言。
- 双语截图已核对：[中文](assets/muleditor-0.3.6-zoom-status-zh.png)、[英文最小窗口](assets/muleditor-0.3.6-zoom-status-en-minimum.png)。路径最大化剩余宽度，超长时省略但完整 title 可查看/文本可选择；六种格式与缩放控件均在视口内。窄范围静态设计扫描返回空结果，未执行其浏览器解析规则，不称为完整审计。
- 发行源 `4e3daf01a05d924fb4288cb450843318c33dbb7e` 已推送 main，新注释标签 v0.3.6 指向该提交。从该干净提交执行 `npm.cmd run tauri:build -- --no-sign`（Rust release 1 分 33 秒）及标准打包脚本通过，生成 EXE、NSIS、便携 ZIP 与校验清单。没有移动已有标签或覆盖历史附件。
- 原生验证使用公开夹具和独立 WebView2 用户目录，并核对本次进程的 WebView2 子进程确实使用该目录；真实打开文件，底栏路径去重正确。实际点击比例复位、放大及缩小，观察到 100%→110%→100%，文档保持已保存。此前版本的自动输入限制本轮未阻止这些点击。重新启动后的持久化复验未完成：工具报告外部输入，刷新后重启窗口及本次进程均已不存在，不据此判断为通过或应用崩溃。未操作用户既有安装目录中的实例。
- [云端 CI](https://github.com/walcracia/muleditor/actions/runs/46377704308) 已成功，锁定安装、版本/类型/构建、113 前端测试、37 Chromium 回归、9 Rust 测试通过。前端 [artifact](https://github.com/walcracia/muleditor/actions/runs/46377704308/artifacts/15356924146) 已实际下载，含 index.html 和 123 个 assets；保留至 2026-12-30 16:03 Asia/Shanghai，服务端 digest `sha256:8a72e33f3b34962799b53a8d6543e0bd1903485f2d148176c7ae2726ee2d8a33` 与上传日志一致。
- [Windows Release](https://github.com/walcracia/muleditor/actions/runs/46377956458) 成功，[v0.3.6](https://github.com/walcracia/muleditor/releases/tag/v0.3.6) 已公开；注释标签对象及解引用提交均经 API 核对匹配发行源。三个正式附件均已实际下载，文件大小与服务端 SHA-256 digest 一致，便携 ZIP/安装器也与清单逐项匹配。ZIP 恰好包含 README.txt 与哞-编辑器.exe；README 完整源提交一致。EXE 11,545,088 字节，FileVersion/ProductVersion 0.3.6、PE 0x8664 x64，EXE 与安装器均 NotSigned；EXE SHA-256 `e9189d4bd2acc43c3932cbb0b933024b8f345af9f18485ccb74f7db965f9dd6b`。
- 下载：[便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.3.6/MulEditor-0.3.6-windows-x64-portable.zip) SHA-256 `7d9d482467f5143700d5cd2bb8e660b01eae61c0c96cc62a80003550f7f1b12a`；[安装包](https://github.com/walcracia/muleditor/releases/download/v0.3.6/MulEditor-0.3.6-windows-x64-setup.exe) SHA-256 `a812023d9a62af819074c9f6ce2e9ab16c3ff8fb3a23694095d5813b010a631e`；[校验清单](https://github.com/walcracia/muleditor/releases/download/v0.3.6/SHA256SUMS.txt)。本地交付为下载的官方 ZIP 解压目录，可从这些链接在任何电脑重建，不依赖本机路径。
- 下载版启动冒烟通过：以公开夹具和全新隔离 WebView2 目录隐藏启动，进程版本 0.3.6、GUI 输入就绪、窗口已创建，6 个使用该目录的 WebView2 子进程存在，主 WebView2 父进程与本次 EXE PID 匹配；随后只关闭该测试进程。此项证明下载版可启动，未重复其可见界面完整验收。原生 Ctrl＋滚轮、重启后持久化及安装器安装仍未验收；浏览器 Ctrl＋wheel/重载保持与本机构建版可见按钮操作已经通过，证据范围分开记录。
- 下一步：本轮代码、文档、CI 与下载发布已完成。包含本交接的后续提交为发布确认，运行 `git log -1` 查询；新电脑按入口检查 Git 状态、fetch，工作区干净时 `git pull --ff-only`，首次 `npm ci`。如补原生验收，在可交互桌面用公开夹具验证 Ctrl＋滚轮与重启比例，保留用户既有实例和配置；不移动 v0.3.6 或替换已公开附件。CDN、未签名及编辑会话不持久化等既有边界保留。

## 已完成交接：2026-11-26 最近打开文件（0.3.5）

- 用户要求：增加历史入口，能重新打开曾经打开过的文件。基准 `3c0b2212492ead688cd2f2ed23f225bc29db307d`，集成分支 `agent/recent-files-20261126`，目标 0.3.5。存储模块、工具栏菜单与浏览器回归分别在独立工作树开发，主 agent 整合 App、文件访问、文档与发布。
- 设计：在“打开”旁增加下拉入口，桌面版本机保存最近 20 个成功打开/实际查看的文件路径，去重并按最近使用排序；支持移除单条和清空，不保存正文或未保存编辑，不进 Git。打开文件夹不把全部文件灌入历史，仅记录当前查看的文件。
- 重开时从磁盘重新读取；若文件已在标签中打开，直接切换并保留未保存内容。失败保留历史项并显示可恢复的错误，允许重试或移除。另存成功也记录新路径。浏览器不能凭历史路径重获本机文件权限，仍需用户重新选择文件，不冒充持久文件访问能力。
- 实现入口：`src/lib/recentFiles.ts` 负责最多 20 条 MRU、Windows 路径身份、元数据校验及容错存储；`App.tsx` 负责实际查看/打开/另存后的记录、已有标签保护及异步重开；`fileAccess.ts` 复用原有 `read_text_file`，无新增 Rust 命令。`RecentFilesMenu.tsx` / `Toolbar.tsx` / `styles.css` 提供双语、键盘、空/忙/错误状态与窄窗口布局。
- 路径边界：仅收录完整绝对路径，Windows 路径按大小写/斜杠/扩展前缀做字面去重，不解析符号链接或文件系统别名。旧命令行入口若传相对路径，本版不会记录；请用绝对路径重新打开。普通文件对话框、文件夹和系统拖放均提供绝对路径。
- 另存后保留原编辑器 id，但原路径可能不再对应该标签；重开原路径时分配独立 id，保护新路径标签中的修改和撤销记录。文件错误保存原始信息、按当前语言生成文案。存储被阻止时保留本次运行内记录，菜单持续提示无法持久化，语言偏好读取/写入也做容错。
- 本轮 Windows x64、Node 22.14.0/npm 10.9.2、Rust 1.99.1：沿用本会话已完成的 `npm ci`（未新增依赖，仅项目版本变化），类型检查、构建、108 项前端测试、Rust check/test（`--manifest-path src-tauri/Cargo.toml --locked -j 1`，9 项）及版本校验通过。保留既有大 chunk 提示。
- 首轮 4 项历史专项及完整 30 组 Edge 回归通过。复核发现另存标签 id 冲突与旧语言错误文本后修正，并增加回归；5 项专项通过。一次 31 组完整运行有 30 项通过，既有格式状态用例的 Monaco loader.js 请求因 `net::ERR_NETWORK_CHANGED` 失败，未记为通过；改用本机代理重验，未放宽断言/超时。新增存储阻止用例又发现一次状态提示被打开消息覆盖，改为菜单内持久提示后，最终完整 32 组通过（1.1 分钟），含实际下载 HTML 的离线渲染/图片/图表/字体与净化，以及 6 项历史场景。
- 浏览器桌面文件场景使用仅存在于测试的 IPC 模拟，不能冒充原生文件访问。已核对双语截图：[中文](assets/muleditor-0.3.5-recent-files-zh.png)、[英文最小窗口](assets/muleditor-0.3.5-recent-files-en-minimum.png)。静态设计扫描未报匹配，但未运行需页面解析的规则，不称为完整 UI 审计。
- 发行源 `0895d1aa1b712c1978489fd8a34e57fb81451e06` 已合入并推送 `main`，标签 v0.3.5 指向该提交。本机从该干净提交执行 `npm.cmd run tauri:build -- --no-sign` 与标准打包脚本（版本 0.3.5、源提交参数）均通过，生成 EXE/NSIS/便携 ZIP。
- 原生检查使用公开测试文件及独立 WebView2 用户目录；通过 [WEBVIEW2_USER_DATA_FOLDER](https://learn.microsoft.com/en-us/microsoft-edge/webview2/reference/win32/webview2-idl) 仅为测试进程指定目录，并核对 WebView2 子进程参数，未改用户正常配置。程序真实打开了测试文件（可访问性树读到 Native history / Initial file text.），关闭后在该隔离目录读到历史键及文件名，证明原生记录已落盘。
- **原生交互未完成**：桌面自动输入先后返回 `GetCursorPos failed: 拒绝访问。 (0x80070005)` 与 `failed to activate captured window`，无法点击/键盘打开菜单。未把 IPC 模拟或磁盘键存在冒充原生重启后重开成功。只结束本次创建的测试进程，未操作用户已运行的编辑器。恢复步骤：在可交互的 Windows 桌面，使用全新隔离用户目录启动公开夹具，退出后修改夹具正文，再不带参数启动，验证历史重开读到新内容；随后测试缺失文件重试。安装器安装本轮也未执行。
- [云端 CI](https://github.com/walcracia/muleditor/actions/runs/45801557504) 成功：锁定安装、版本/类型/构建、108 前端测试、32 Chromium 回归（55.7 秒）、9 Rust 测试通过。前端 artifact `muleditor-web-0895d1aa1b712c1978489fd8a34e57fb81451e06` 已实际下载，含 index.html 和 123 个 assets，保留至 2026-12-26 18:33 Asia/Shanghai。
- [Windows Release](https://github.com/walcracia/muleditor/actions/runs/45802548547) 成功，[v0.3.5](https://github.com/walcracia/muleditor/releases/tag/v0.3.5) 已公开。三个正式附件均已实际下载；便携包仅 README.txt 与哞-编辑器.exe，README 的完整源提交匹配。EXE FileVersion/ProductVersion 为 0.3.5，x64/PE32+/GUI 子系统，EXE 与安装器均 NotSigned；EXE SHA-256 `fb7e917e80fb1e1eeda4eeef4d9de77756a385cc868d3090c4fb5b6485cf4536`。下载版未启动，不冒充完整原生验收。
- 下载：[便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.3.5/MulEditor-0.3.5-windows-x64-portable.zip) SHA-256 `6430103d7d3d4fbfa7cfdbf126d2891a4c4598f6915cc5fc781a200506d2c0d9`；[安装包](https://github.com/walcracia/muleditor/releases/download/v0.3.5/MulEditor-0.3.5-windows-x64-setup.exe) SHA-256 `6be8274637e545560a28ca7af5af40abac2525613479cf02694af83eeaf7a56e`，均与[校验清单](https://github.com/walcracia/muleditor/releases/download/v0.3.5/SHA256SUMS.txt)及服务端 digest 匹配。注释标签对象与 peeled 源提交均经 API 核对一致。
- 下一步：代码、自动化检查和发布已完成；原生菜单交互验收仍待可交互桌面环境补做，恢复步骤见上述限制。包含本交接的后续提交仅确认文档，运行 `git log -1` 查询。新电脑先检查 Git 状态、fetch，干净工作区 `git pull --ff-only`，首次 `npm ci`，按用户后续优先级继续；不移动 v0.3.5 或替换附件。历史从本版开始积累，既有 CDN/未签名/编辑会话不持久化边界保留。

## 已完成交接：2026-11-26 模式切换保留光标位置

- 用户反馈：源码中已编辑到 300 多行，切回沉浸模式却回到文章开头。要求切换后停留在源码光标对应内容，便于继续编辑。
- 基准 `49bc774c56da2b995ffaf23005a3b94c6be75d6c`，集成分支 `agent/mode-position-20261126` 已合入并推送 `main`，版本 0.3.4。实现与浏览器回归分别使用独立工作树；主 agent 负责整合、验证、文档与发布。
- 已实现：模式按钮点击时经 imperative ref 读取当前编辑器位置，不在每次光标移动时触发 React 更新。Monaco 只返回活动文件、当前模型且非 Diff 的光标；沉浸模式用当前源文临时解析行映射，再把节点路径转回现有模型，保留源文、dirty 和撤销历史。
- 模块：`src/App.tsx` 交换位置命令；`EditorPane.tsx` 读取光标并复用 goTo；`ImmersiveEditor.tsx` 捕获选区、应用定位、可取消的滚动；`immersiveMarkdown.ts` 保存嵌套源码行信息并提供双向映射；共享位置类型在 `src/types.ts`。长列表定位到具体项，代码定位到内容行，表格定位到行；复杂行内语法的列可能近似，公式/图表/原始节点就近定位，不承诺源码符号与可视字符逐一对应。
- 富节点异步渲染完成时可在 10 秒窗口内重新居中；指针/键盘/滚轮/触摸、选区/文档变化、换文件或隐藏会取消旧定位，避免迟到渲染打断用户。未加入持续 RAF 轮询、视图重建或源文格式化。
- 验收：长文档 300 行以后切回沉浸时目标实际进入视口；普通块、列表/代码等位置可继续编辑；仅切换的保存字节和 dirty 保持，源码修改后映射有效，多文件来回切换不串位置。
- 本轮 Windows x64、Node 22.14.0/npm 10.9.2、Rust 1.99.1：重新 `npm ci`、类型检查、构建、101 项前端测试、版本 0.3.4 校验、Rust check/test（`--manifest-path src-tauri/Cargo.toml --locked -j 1`，9 项）通过。保留既有大 chunk 提示；依赖清单未新增包。
- 首次 Edge 完整回归中 21 项既有用例通过，新增长文档脚本点击整个 `.view-lines` 时，Playwright 自动滚动使点击点移出可见区域，两组用例超时；追踪日志明确为点击重试，随后停止该运行，未把其余用例记为通过。改为聚焦真实编辑输入区后，3 项专项全部通过（12.8 秒），未改变产品逻辑、超时或断言。随后完整 26 组全部通过（58.1 秒），包含实际下载 HTML 的离线公式/图表/字体/图片、净化与快速标签切换。
- 已核对本轮截图：[源码第 345 行对应段落](assets/muleditor-0.3.4-position-paragraph.png)、[连续列表第 325 项](assets/muleditor-0.3.4-position-list.png)。源码修改后定位与继续输入、仅切换字节保真、dirty 与撤销保留、多文件隔离均由真实交互验证。
- 本轮从干净发行源执行 `npm.cmd run tauri:build -- --no-sign` 和 `scripts/package-release.ps1 -ExpectedVersion 0.3.4 -SourceCommit <发行源 SHA>` 通过；本机使用可选 Cargo target 缓存，生成 EXE/NSIS/便携 ZIP。新 EXE 传入公开渲染夹具后启动检查通过（版本 0.3.4、窗口“哞-编辑器”、Responding=True），只关闭本次测试进程。未逐项重做原生 UI 或运行安装器安装，交互验收依据为本轮真实浏览器回归。
- 发行源 `d6a15f3a71afb680a4654f5ae1fb34087f322cf9` 已合入并推送 `main`，标签 `v0.3.4` 指向该提交。[云端 CI](https://github.com/walcracia/muleditor/actions/runs/45793339170) 成功：重新锁定安装、版本/类型/构建检查、101 前端测试、26 Chromium 回归（38.3 秒）、9 Rust 测试全部通过。前端 artifact `muleditor-web-d6a15f3a71afb680a4654f5ae1fb34087f322cf9` 已实际下载，含 index.html 和 123 个 assets，保留至 2026-12-26 17:38 Asia/Shanghai。
- [Windows Release](https://github.com/walcracia/muleditor/actions/runs/45793343372) 成功，[v0.3.4](https://github.com/walcracia/muleditor/releases/tag/v0.3.4) 已公开发布。正式三个附件均已实际下载，便携包内仅 README.txt 与哞-编辑器.exe，README 的完整源提交匹配。EXE 的 FileVersion/ProductVersion 为 `0.3.4`，EXE/安装器均 `NotSigned`；EXE SHA-256 `66b806a653b12c4d0f30e8a3b1977379492b3cb71192abe7d2ae66e6fab442bb`。下载版本仅核对元数据和内容，未启动 EXE 或安装器；本机同源构建启动证据见上文。
- 下载：[便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.3.4/MulEditor-0.3.4-windows-x64-portable.zip) SHA-256 `ad5a6367bccf078fc1527a9294346b8b3eb05ab00ebc4ac555bf708750784ce4`；[安装包](https://github.com/walcracia/muleditor/releases/download/v0.3.4/MulEditor-0.3.4-windows-x64-setup.exe) SHA-256 `85bddcde062c72f1aa098327489ee852b1c8927494a88856270440fb8b893889`，均与[校验清单](https://github.com/walcracia/muleditor/releases/download/v0.3.4/SHA256SUMS.txt)匹配。标签对象和 peeled 源提交已通过服务端 API 核对一致。
- 下一步：本轮需求、验证及发布全部完成，无阻塞。包含本交接的后续提交只确认文档，运行 `git log -1` 查询；不移动已发布标签或替换资产。新电脑先检查 `git status --short --branch` 和 fetch，干净工作区 `git pull --ff-only`，首次 `npm ci`，按用户后续需求继续。原有 Monaco CDN、未签名、会话不持久化等边界保留。

## 已完成交接：2026-11-25 格式指示去重与强化高亮

- 用户反馈：当前格式高亮不明显，独立 Markdown 文案重复；以用户红框指向的状态栏独立类型文字为删除对象。
- 基准 `674f15b`，实现分支 `agent/status-contrast-20261125` 与测试恢复分支均已合入并推送 `main`，版本 0.3.3。移除已支持类型的独立文字；右侧当前项采用高对比亮色底/深字、加粗与更大留白，悬停保留具体类型信息。未知文本仍可回退提示。
- 实现入口：`src/components/StatusBar.tsx`、`src/styles.css`；格式仍直接派生 `DocumentTab.format`，不引入额外状态。回归位于 `tests/status-format.spec.ts`，保留原有两组并增加单一指示、悬停具体类型及实际颜色对比断言。
- 本轮 Windows x64、Node 22.14.0/npm 10.9.2、Rust 1.99.1：`npm run check`、`npm run build`、97 项前端测试、版本校验通过；`cargo check` / `cargo test`（`--manifest-path src-tauri/Cargo.toml --locked -j 1`）9 项通过。依赖仅项目版本变化，沿用本会话已完成的 `npm ci`；云端重新锁定安装。
- 原有 17 组 Edge 浏览器回归通过，增强断言后的 2 组格式专项再次通过。实测六类/三个 SPDX 变体切换，保存原文和 dirty 不变；当前底色与状态栏对比至少 7:1，文字与底色至少 4.5:1，中英文 1600/1040 均可见。截图：[MD/中文](assets/muleditor-0.3.3-format-zh.png)、[JSON/英文最小窗口](assets/muleditor-0.3.3-format-en-minimum.png)。保留既有大 chunk 构建提示。
- 发行源 `c8ab7120ee49314a6beb35e4db21695cdf57ecc1` 对应标签 v0.3.3。[Windows Release](https://github.com/walcracia/muleditor/actions/runs/45585922801) 的锁定安装、前端验证、Rust 测试、原生构建和标准打包成功；[正式 Release](https://github.com/walcracia/muleditor/releases/tag/v0.3.3) 已公开。已发布标签和附件不移动、不替换。
- 三个正式附件均已实际下载。便携 ZIP 仅含 `README.txt`、`哞-编辑器.exe`，README 源提交匹配；EXE 版本 `0.3.3`、`NotSigned`、SHA-256 `46a0fcca2f62147da4ac3a3517166e7c36494395f0fed83d89eb9e5599a1a84b`。本轮未启动下载版或安装器；不能把浏览器检查或构建成功冒充完整原生 UI 验证。
- 下载：[便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.3.3/MulEditor-0.3.3-windows-x64-portable.zip) SHA-256 `1e41f6adaa19500f913a7e42ed55e0634084af8136bfb662bff6d39ff5b7b30c`；[安装包](https://github.com/walcracia/muleditor/releases/download/v0.3.3/MulEditor-0.3.3-windows-x64-setup.exe) SHA-256 `5ff60448aaa7cb9b453c1d6efb9f69414624b5d2ced09922e21d1158811630f3`，均与[校验清单](https://github.com/walcracia/muleditor/releases/download/v0.3.3/SHA256SUMS.txt)匹配。
- 本机原生构建两次未完成：首次前端预构建退出 `-1073741819`；限制 Node 堆至 768 MiB 后明确报 `Fatal process out of memory: Zone`，退出 `-2147483645`。当时系统提交内存余量不足 1 GiB，后来降至不足 300 MiB；无本项目遗留进程可释放，未终止其他应用。不能把本地构建写成通过，正式包改用云端干净构建。
- [首次 CI](https://github.com/walcracia/muleditor/actions/runs/45585912740) 的 16 组浏览器通过，既有多格式组合用例在同页第 11 次下载（bom.spdx.yaml 保存）等待事件超时；Rust 与 artifact 因此跳过。推断与 Chromium 连续下载限制有关，恢复方案是把七种格式拆为独立用例、各用新上下文，保留全部保存/导出字节断言及源码界面断言，不加重试或放宽超时；应用源码与发行包不变。
- 测试恢复提交 `128ac22e51e37488848ee6fc97d469154d61a1ca` 的收集检查通过，共 23 组；本机专项浏览器尝试退出 `-1073740791`，同期内存不足，未记为通过。该提交与发行源的差异只有测试及文档，应用、依赖和打包脚本一致。[恢复 CI](https://github.com/walcracia/muleditor/actions/runs/45591535752) 最终成功：重新锁定安装、类型/版本/构建检查、97 项前端测试、23 组 Chromium 浏览器回归（38.4 秒）、9 项 Rust 测试全部通过。前端 artifact `muleditor-web-128ac22e51e37488848ee6fc97d469154d61a1ca` 已实际下载，含 index.html 和 123 个 assets；保留至 2026-12-25 18:09 Asia/Shanghai。
- 下一步：本轮需求与发布均已完成，无阻塞。包含本交接的提交仅确认文档，运行 `git log -1` 查询；不移动发行标签。新电脑先检查 `git status --short --branch`、fetch，干净工作区 `git pull --ff-only`，首次执行 `npm ci`，按用户下一项需求继续。需本机重新构建时先确保足够系统内存，再执行发布文档中的标准命令；既有 CDN、未签名与会话不持久化边界仍保留。

## 已完成交接：2026-11-25 状态栏简化与当前格式高亮

- 用户要求：移除 Tauri 等运行环境信息；底部文件类型列表高亮当前打开文档的格式，随活动文件同步变化。
- 基准 `f2e3f74`，分支 `agent/status-format-20261125` 已合入并推送 `main`；发行标签 `v0.3.2` 的源提交固定为 `015576a15ee2ebfdf56b3f09e4671681fb3bf70c`。本确认仅更新文档，精确提交可运行 `git log -1`，不移动标签或替换附件。
- 实现入口：`StatusBar.tsx`、`src/styles.css`，格式直接派生 `DocumentTab.format`，SPDX 三种变体归为一组；移除 App 传入的 runtime 与对应 UI 文案。开发文档中的技术栈说明保留。
- 已验证：`npm run check`、`npm run build`、97 项前端测试、版本校验，以及本轮原有 15 组和新增 2 组 Edge 浏览器回归均通过；Rust check/test（`--locked -j 1`，manifest 为 `src-tauri/Cargo.toml`）9 项通过。依赖仅项目版本变化，沿用本会话已完成的 `npm ci`；云端还会重新锁定安装。
- 实测多文件切换仅对应项高亮，SPDX 三种变体一致，状态标签不修改文件或 dirty；中英文 1600/1040 均完整显示，运行环境标识消失。截图：[MD 高亮](assets/muleditor-0.3.2-format-zh.png)、[JSON 高亮/英文最小窗口](assets/muleditor-0.3.2-format-en-minimum.png)。未知格式不误亮；未为测试引入生产后门。
- 本轮 Windows `npm.cmd run tauri:build -- --no-sign` 和 `scripts/package-release.ps1` 通过，生成本地 EXE/NSIS/便携 ZIP；未冒充已重做完整原生 UI、安装器安装或下载版启动。
- [云端 CI](https://github.com/walcracia/muleditor/actions/runs/45581326677) 成功，同一源提交锁定安装、97 前端测试、17 组 Chromium 浏览器回归、9 Rust 测试均通过。前端 artifact 已实际下载，含 index.html 和 123 个 assets；保留至 2026-12-25 17:04 Asia/Shanghai。
- [Windows Release](https://github.com/walcracia/muleditor/actions/runs/45581334356) 成功，[v0.3.2](https://github.com/walcracia/muleditor/releases/tag/v0.3.2) 已公开发布。三个附件均已实际下载；便携 ZIP 仅 README.txt 和哞-编辑器.exe，README 源提交一致。EXE 版本 `0.3.2`、`NotSigned`、SHA-256 `49e211943b9c5ebd698f37ca8542a8fe62d194dd846a19912e10fa31392e0ad8`；下载版未启动，不把本机编译或浏览器测试冒充下载版原生启动证据。
- 下载：[便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.3.2/MulEditor-0.3.2-windows-x64-portable.zip) SHA-256 `5dcb5c5f55bd67edc6decebdbf6ee357b0088fcf81a9c4a600f5aa06caa536a7`；[安装包](https://github.com/walcracia/muleditor/releases/download/v0.3.2/MulEditor-0.3.2-windows-x64-setup.exe) SHA-256 `58546e6690e93cd91ac65c005e0d3dd9c133768749a055b15d1e0145c9dbbc7d`，均与[校验清单](https://github.com/walcracia/muleditor/releases/download/v0.3.2/SHA256SUMS.txt)匹配。
- 下一步：本轮需求、验证和发布均已完成。新电脑先检查 Git 状态、fetch；干净工作区 `git pull --ff-only`，首次安装 `npm ci`，再按用户下一项需求继续。既有源码编辑 CDN、未签名与会话不持久化等边界保留在开发文档中。

## 已完成交接：2026-11-25 可关闭工作区与问题面板

- 用户新要求：左侧工作区、底部问题面板可以关闭，并有重新打开入口。关闭只改变显示，保留文档、dirty 状态、编辑历史和诊断计算。
- 基准：`383f40d`（0.3.0 发布确认），集成分支 `agent/closable-panels-20261125` 已合入并推送 `main`；组件与浏览器用例在独立工作树开发。`v0.3.1` 的发行源提交固定为 `45578ad83b08ff733e0c1a4cfbc6a993da9217ff`；测试夹具后续修正于 `8551a8752307d70f213e3d59e63c1cc0e510787e`，应用源码和发行包不变。本确认仅更新文档，精确提交运行 `git log -1`。
- 已实现：面板标题右侧 X、顶部与“大纲”同组的“工作区/问题”切换按钮、编辑区自适应与焦点恢复；支持格式/操作状态移到底栏。设计与决策见 design_progress 中 0.3.1 小节。
- 本轮验证：同一 Windows/Node/Rust 环境，`npm run check`、`npm test` 97 项、`npm run build`、Edge `npm run test:e2e` 15 组（原 13 组与新增 2 组）、版本校验通过；`cargo check --locked -j 1` 和 `cargo test --locked -j 1` 9 项通过，manifest 为 `src-tauri/Cargo.toml`。本轮依赖仅版本号变化，沿用本会话已执行的锁定 `npm ci`。
- 实测两区独立关闭/重开，编辑宽高实际增加，大纲组合全关不留空列；脏状态、源/沉浸内容保留，问题隐藏时 JSON 诊断继续更新，关闭焦点回顶部按钮。中英文 1040/1600 实际截图已核对：[关闭状态](assets/muleditor-0.3.1-panels-closed.png)、[英文最小窗口](assets/muleditor-0.3.1-panels-en-minimum.png)。保留既有大 chunk 构建提示。
- 原生构建：从干净发行源提交执行 `npm.cmd run tauri:build -- --no-sign` 和 `scripts/package-release.ps1` 通过，生成新 EXE、NSIS 和便携 ZIP。本轮不冒充已重复安装器安装或完整原生文件操作验收；交互证据为本轮真实浏览器操作，下载版只核对内容/版本/签名/哈希。
- 首次[CI](https://github.com/walcracia/muleditor/actions/runs/45575899207) 中 14 组浏览器通过，新增 JSON 用例因模拟键入触发 Monaco 自动补齐而留下多余配对字符，保存原文断言失败。`8551a87` 仅将该非法 JSON 夹具改为不含配对符号的文本，仍完整检查隐藏期间诊断、dirty、保存原文和恢复内容；未弱化断言或改动应用实现，也未移动标签。
- 修正后的[CI](https://github.com/walcracia/muleditor/actions/runs/45576694266) 成功：锁定安装、97 前端测试、15 组 Chromium 浏览器回归、9 Rust 测试及前端 artifact。`muleditor-web-8551a8752307d70f213e3d59e63c1cc0e510787e` 保留至 2026-12-25 16:33 Asia/Shanghai。发行源与该提交的差异只有上述测试文件。
- [Windows Release](https://github.com/walcracia/muleditor/actions/runs/45575906971) 成功，正式 [v0.3.1](https://github.com/walcracia/muleditor/releases/tag/v0.3.1) 三个附件已实际下载。ZIP 仅 README.txt 与哞-编辑器.exe，README 源提交匹配；EXE 为 `0.3.1`、`NotSigned`、SHA-256 `82ff2178d8005f9c7dd80a8e5e084fbbb76644a33827f0dc886e2bad698a7e91`。
- 下载：[便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.3.1/MulEditor-0.3.1-windows-x64-portable.zip) SHA-256 `36f13e0e39ddf0e8048ae9bbb5c1828e3fef83ba7483dd2fa3a1874e8764193b`；[安装包](https://github.com/walcracia/muleditor/releases/download/v0.3.1/MulEditor-0.3.1-windows-x64-setup.exe) SHA-256 `46828eb7457d033532b19ec5e90ec2a82b375a189ad94d773a9ffda17ed6c837`，与[校验清单](https://github.com/walcracia/muleditor/releases/download/v0.3.1/SHA256SUMS.txt)一致。
- 下一步：本轮需求及发布均已完成。新电脑先 `git status --short --branch`，再 fetch；干净工作区 `git pull --ff-only`，首次安装 `npm ci`，按用户下一项需求继续。面板显示选择仅当前运行内保留，既有 Monaco CDN、未签名与会话不持久化等边界不变。

## 已完成交接：2026-11-25-01 沉浸模式与源代码模式

- 授权范围：Markdown 的编辑/预览改为均可直接编辑的沉浸模式与源代码模式；HTML 保持源码及预览，XML/YAML/JSON/SPDX 保持源码及结构视图。保留 React、Monaco、多格式架构及统一 Markdown 导出管线。
- 基准：`b3a7d776729b5ad95c9baf6c7468520aaf0479f4`；集成分支 `agent/immersive-20261125` 已合入 `main` 并推送；发布 `v0.3.0` 的源提交固定为 `14d3be6be1563f243c3093f697c56801a486c6e8`。包含本确认的后续提交只更新文档，可运行 `git log -1` 查询。
- 已实现：ProseMirror 可视编辑、源块保真、语义工具栏、模式同步和特殊节点编辑；Markdown 默认沉浸，两种模式都可编辑。普通标题/列表/引用/任务/表格直接操作；公式/图表/图片有表单；脚注编辑对应定义。仅切换不改源文、不置 dirty。
- 验收重点：无编辑切换不改字节、不置 dirty；局部修改不丢 Front Matter、脚注、图表及原始 HTML；源码与沉浸内容同步；另存和离线 HTML 导出保留公式、图表、图片与样式。
- 当前验证：Windows x64、Node 22.14.0/npm 10.9.2、Rust 1.99.1；`npm ci`、版本校验、`npm run check`、`npm run build`、97 个前端测试通过。Edge 的最终 `npm run test:e2e` 13 组全部通过，覆盖实际下载 HTML 离线公式/字体/图表/图片及净化、模式同步、真实选区、工具栏、列表、任务、表格、撤销/重做和迟到 Monaco 加载；额外快速 Home/Shift+End 连续 8 次通过。`cargo check --locked` 通过；Rust test 首次内存分配失败，串行 `cargo test --locked -j 1` 后 9 项通过。Cargo manifest 均为 `src-tauri/Cargo.toml`。
- 视觉证据：本轮实际生产构建的[中文 1600px](assets/muleditor-0.3.0-immersive-zh.png)、[英文 1040px](assets/muleditor-0.3.0-immersive-en-minimum.png)；两种语言 1040/1600 均检查，窄窗口工具栏横向滚动，模式和右侧大纲不裁切。
- 原生：`npm.cmd run tauri:build -- --no-sign`、`scripts/package-release.ps1` 通过，生成 EXE/NSIS/便携 ZIP；本机自编同源 EXE 启动成功，原生 WebView2 显示默认沉浸模式、源码入口和工作台，打开文件对话框可显示。完整安装器安装及全原生文件编辑/保存流程未逐项重测。下载版仅检查包内容、哈希、版本与签名，不把自编启动冒充下载版启动。
- 云端 [CI](https://github.com/walcracia/muleditor/actions/runs/45571804007) 成功：97 前端测试、13 组 Chromium 浏览器回归、9 Rust 测试。前端 artifact 已实际下载，含 index.html 和 123 个 assets；保留至 2026-12-25 15:58 Asia/Shanghai。
- [Windows Release](https://github.com/walcracia/muleditor/actions/runs/45572106053) 成功，`v0.3.0` 已公开发布，三个附件均实际下载；ZIP 只有 README.txt 与哞-编辑器.exe，README 的源提交匹配。下载 EXE 版本 `0.3.0`、`NotSigned`、SHA-256 `5ee2296890a9b2f2e5ad5e6e406c01ee4d07cecd6c51233814eef8b14010af0e`。
- 下载：[便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.3.0/MulEditor-0.3.0-windows-x64-portable.zip) SHA-256 `0f7cc6896daf89b6a26e8f84a1342d5452f8ba4dd154d69d915a4fa4e022c901`；[安装包](https://github.com/walcracia/muleditor/releases/download/v0.3.0/MulEditor-0.3.0-windows-x64-setup.exe) SHA-256 `b941ad28e7d269ba3d87e1cbd48a4cf61eac3d16ebad03dfbcfab38da261ccb1`，均与[清单](https://github.com/walcracia/muleditor/releases/download/v0.3.0/SHA256SUMS.txt)匹配。
- 下一步：沉浸编辑迭代和发布已完成。先检查 Git 状态、fetch/pull 最新 main，再按用户后续需求迭代；当前稳定下载为 [v0.3.0](https://github.com/walcracia/muleditor/releases/tag/v0.3.0)。
- 保真边界：只规范化真实修改的顶层块；复杂 HTML/未知语法保留原文节点；源码变更/格式化会重建相应沉浸撤销历史。GFM 表格不提供合并单元格或持久列宽。跨标签切换保留内容与已有模式；跨非 Markdown 标签保留沉浸历史。
- 模块入口：`src/components/ImmersiveEditor.tsx`、`src/lib/immersiveMarkdown.ts`、`src/immersive.css`；模式/文档生命周期仍在 `src/App.tsx`，Monaco 在 `EditorPane.tsx`；预览/特殊节点及 HTML 导出仍共用 `src/lib/markdown.ts`。

## 历史交接：2026-11-20 Markdown 统一渲染与导出

- 用户范围：保留 React、Monaco、多格式架构，补公式、预览代码高亮、脚注、标题锚点、本地图片、HTML 净化，并统一预览和导出以保留图表/样式。
- 当前分支 `main`；功能分支已整合并推送。三个子任务在独立 worktree/分支实施，合并前不共享未提交源码。
- 当前发布 `v0.2.0`，源码固定为 `86ee229e150fbb65034b1297087acebd083a1a1d`；随后包含本交接的提交仅确认文档，不移动标签或替换已发布资产。
- 当前状态：本地与云端检查全部通过；65 个前端测试、9 个 Rust 测试、3 组浏览器回归和 Windows EXE/NSIS 构建通过。三个 Release 附件已实际下载，两个包的哈希与清单匹配，ZIP 来源提交和 EXE 版本/签名已核验。
- 下一步：迁移/本轮功能均已完成。接班先 `git status --short --branch`，工作区干净后 `git fetch origin --prune`、`git pull --ff-only`；新环境 `npm ci`，按用户下一项需求创建独立分支。此处候选事项不自动替代用户优先级。
- 模块：`markdown.ts` 统一渲染和同步标题/脚注锚点解析；`markdownSanitize.ts` 净化用户 HTML 与生成的公式/SVG；`markdownResources.ts` 对接 Rust/浏览器 File；`exporters.ts`、`markdownExportStyles.ts` 生成自包含 HTML，`src/markdown.css` 同时用于预览/导出。
- 本次覆盖：KaTeX 四种分隔符和 math fence、代码高亮/未知语言回退、脚注/返回链接、中文/重复/Setext 标题、Front Matter 行号、Mermaid/HTML 净化、本地图片/字体离线内联、预览隐藏导出、快速切换、链接不离开工作台及 JSON 导出。
- 本次边界：完整安装器安装过程和全格式桌面 UI 尚未逐项回归。Monaco 保留原 CDN 加载方式，应用编辑区仍需访问 jsDelivr；导出 HTML 可离线查看。
- 原生验证：新 EXE 从启动参数打开测试 Markdown，窗口标题/版本正确且响应正常；真实 WebView2 窗口中观察到 Monaco 源码、公式、代码高亮、Mermaid 图、脚注和本地图片元素，引用诊断正常。只关闭了本次创建的测试进程。
- 资源限制：本地图片只接受相对路径，支持 `../` 和中文/空格/编码文件名，每图 10 MiB；导出图片合计 50 MiB，远程图片需允许浏览器跨源读取，读取/解码 10 秒超时；SVG 外部依赖、未支持的媒体和缺图会明确阻止导出。
- 浏览器不同导入根互相隔离，同名根重新导入替换映射；普通多选保留图片，同名图片以最后选择为准。图片由预览检查，不匹配文本标签误报。
- 安全依赖：直接渲染使用锁定 DOMPurify；非破坏性修复已消除高危告警，现有 Monaco/Mermaid 嵌套依赖仍有 1 中危/3 低危告警，未强制降级 Monaco 或升级 Mermaid 主版本。

### 本次验证与下载证据（2026-11-20）

- 环境：Windows x64，Node `22.14.0`、npm `10.9.2`、Rust `1.99.1`；本地浏览器为 Edge，云端浏览器为 Playwright Chromium。
- `npm ci`、`npm run check`、`npm test`、`npm run build`、`cargo check --locked`、`cargo test --locked`、`npm run tauri:build -- --no-sign`：均通过（Cargo manifest 为 `src-tauri/Cargo.toml`；本机 target-dir 缓存是可选配置）。保留已有 chunk 大小警告。
- 浏览器 `npm run test:e2e`：3 组通过；下载 HTML 离线加载公式/字体/图表/本地图片，检查源 HTML 净化、快速切换、预览隐藏导出、链接保留工作台、1040×680 单栏阅读和 JSON 导出。代理机器的本地服务检测由配置中的 NO_PROXY 保证直连。
- [云端 CI](https://github.com/walcracia/muleditor/actions/runs/44686314724)：成功，覆盖锁定安装、版本/类型检查、65 个前端测试、3 组 Chromium 回归、Rust 测试及前端 artifact。
- [Windows 发布构建](https://github.com/walcracia/muleditor/actions/runs/44686352750)：成功，从上述标签重新构建并发布 Windows x64 安装包、便携 ZIP 和 SHA-256 清单。
- 前端 artifact `muleditor-web-86ee229e150fbb65034b1297087acebd083a1a1d` 保留 30 天，当前到期 2026-12-20 14:18 Asia/Shanghai；Windows artifact 同样保留 30 天。长期下载请使用下面的 Release。
- [v0.2.0 Release](https://github.com/walcracia/muleditor/releases/tag/v0.2.0) 三个附件已实际下载；ZIP 内只有 `README.txt`、`哞-编辑器.exe`，README 中的源提交与标签一致。下载版 EXE 版本 `0.2.0`、`NotSigned`，SHA-256 `54b1f9086b93ee4339b2c0f4f97afd8da07d846aecfc2ceaffe3d501d7d07eec`。
- 下载版只做哈希、包内容及版本/签名的只读核验；原生启动与渲染验证使用本机同源构建完成，未运行安装器安装。本次确认只更新文档，使用 `[skip ci]` 复用同源成功检查与下载产物。

| 下载 | 已核验 SHA-256 |
| --- | --- |
| [便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.2.0/MulEditor-0.2.0-windows-x64-portable.zip) | `d4add1bdd74ff9e55fe6704a2ce662afe9adcf6c229afaae8ce1476d56ec7259` |
| [安装包](https://github.com/walcracia/muleditor/releases/download/v0.2.0/MulEditor-0.2.0-windows-x64-setup.exe) | `36476dbb4cc618a99f3b37dd0ec81c48c5a9f04925670c12dd713569b06d3691` |
| [校验清单](https://github.com/walcracia/muleditor/releases/download/v0.2.0/SHA256SUMS.txt) | `821c709dbad73043d6acfb8940a3f02e72c376b4a0028e07d994dc5466c92d7f` |

## 上一次交接：2026-11-07 GitHub 迁移

- 仓库：<https://github.com/walcracia/muleditor>。
- 当前项目版本：`0.1.0`。
- 当前目标：首次 GitHub 迁移、云端验证和可下载发布已完成。后续先同步本仓库，再按用户的新需求发起迭代。
- 代码基准：包含本交接文件的提交。使用 `git log -1 --format=fuller` 和 `git rev-parse HEAD` 获取实际提交；不要把旧电脑的本地目录当基准。
- 本次改动范围：仓库初始化/同步、README、AGENTS、交接协议、设计记录、构建产物排除规则、CI 与 Windows 发布脚本；未计划更改编辑器产品行为。
- 本次验证与发布状态：本地检查、云端 CI、Windows Release 全部通过；三个 Release 附件已实际下载，哈希匹配，便携程序启动通过。详细证据见文末。

接班时先核对最新提交、[Actions](https://github.com/walcracia/muleditor/actions) 与 [v0.1.0 Release](https://github.com/walcracia/muleditor/releases/tag/v0.1.0)。第一步执行 `git status --short --branch`，确认工作区干净后 `git fetch origin --prune`、`git pull --ff-only`；新电脑 `git clone` 后按下述命令恢复依赖。当前没有未完成的迁移工作；候选功能需遵循用户的下一项优先级。

## 源码当前状态

- 技术：Tauri 2 + React 18 + TypeScript + Vite + Monaco `0.56.0`；Markdown 使用 ProseMirror 沉浸模型及 markdown-it + KaTeX + highlight.js + DOMPurify 共享渲染，保留 npm/Cargo 锁文件。
- 新启动只有空 `untitled.md`；首次打开/新建实际文档会替换未编辑的占位标签。
- 支持 Markdown/Mermaid 预览、HTML 预览、JSON/YAML/XML/SPDX 基础分析、各格式导航与片段、跨文件引用索引、中英文界面。
- 支持打开文件/目录、保存、导出、桌面启动文件参数和拖放；浏览器模式以文件选择及下载实现可用回退。
- Diff 可比较已保存版本或其他打开文件；两侧只读，保留空白差异，使用 Monaco advanced diff 与实验性的 moved-block 显示。原文顺序不改变。
- Rust 现有 9 个单元测试，新增图片路径、类型/签名、超限与 SVG 图片用法测试，本次均通过。

| 任务类型 | 主要入口 |
| --- | --- |
| 状态、文档标签与动作 | `src/App.tsx`、`src/types.ts` |
| 编辑/比较与模型生命周期 | `src/components/EditorPane.tsx` |
| Markdown 沉浸编辑与源块保真 | `src/components/ImmersiveEditor.tsx`、`src/lib/immersiveMarkdown.ts`、`src/immersive.css` |
| 各格式扩展 | `src/lib/formatAdapters.ts`、`formatAnalyzers.ts`、`workspaceExtractors.ts` |
| 工作区引用索引 | `src/lib/workspace.ts` |
| Markdown 与 Mermaid | `src/lib/markdown.ts`、`mermaid.ts`、`src/components/DocumentPreview.tsx` |
| 文件桥接与导出 | `src/lib/fileAccess.ts`、`exporters.ts`、`src-tauri/src/lib.rs` |
| UI 与语言 | `src/components/`、`src/styles.css`、`src/lib/i18n.ts` |
| 构建与发布 | `package.json`、`src-tauri/tauri.conf.json`、`scripts/package-release.ps1`、`.github/workflows/` |

## 新电脑恢复与轮流工作

新环境：

```powershell
git clone https://github.com/walcracia/muleditor.git
cd muleditor
git status --short --branch
git log -5 --oneline
npm ci
npm run check
npm run build
```

Windows 桌面还需 Rust stable MSVC、C++ Build Tools/Windows SDK 和 WebView2。前端开发端口 `6400`，生产预览端口 `6401`；Tauri 配置应与 npm 脚本保持一致。

已有 checkout：先 `git status --short --branch` 查看未提交改动，再 `git fetch origin --prune`。工作区干净且继续共享分支时用 `git pull --ff-only`。若需恢复未合并工作，直接从交接中记录的分支继续；若从主线发起新任务，使用独立的 `agent/<task>` 分支。

并行电脑各用独立分支，通过 PR 或审查后合并。拉取失败先检查远端新增提交，整合后重跑必要验证；不强推、不覆盖其他 agent 的工作。尚未完结也应推送可恢复的工作分支，并在本文准确记录状态。

## 验证与下载流程

```powershell
npm run check
npm run build
cargo check --manifest-path src-tauri/Cargo.toml --locked
cargo test --manifest-path src-tauri/Cargo.toml --locked
npm run tauri:build -- --no-sign
$sourceCommit = git rev-parse HEAD
pwsh -NoProfile -File ./scripts/package-release.ps1 -SourceCommit $sourceCommit
```

只涉及文档时检查命令、路径和链接即可；涉及前端/桌面时按范围运行检查，并记录未执行项。UI 验证至少覆盖受影响操作，必要时检查 `1040×680` 最小桌面尺寸；浏览器验证不能替代原生文件对话框和桌面包验证。

普通 push/PR：在 [Actions](https://github.com/walcracia/muleditor/actions) 中查看对应提交，成功后在 Artifacts 下载前端构建结果。记录运行 URL、提交 SHA、产物名称和保留期；过期后须重新构建或使用 Release。前端 artifact 不包含 Windows 桌面程序。

正式发布：同步 npm、Cargo、Tauri 项目版本，提交并推送后创建全新 `v{version}` tag。tag 触发发布工作流；确认 [Release](https://github.com/walcracia/muleditor/releases) 的 Assets 包含安装包、便携 ZIP 和 `SHA256SUMS.txt`，下载核对后在本文记录最终链接。发布版本应能追溯到 tag 的提交，不移动已发布 tag。

发布脚本将包写入 `release/github/`，`-ValidateOnly` 仅检查项目版本一致性；实际包需要另外检查 ZIP 内容并使用 `Get-FileHash` 与清单比对。正式发布使用干净提交的构建，`-SourceCommit` 应是该提交的完整 SHA。不传来源参数时脚本记录 `local-uncommitted`，这种包不能当作正式、可追溯的发布结果。

本地 `release/`、`dist/`、`src-tauri/target/` 是生成物目录，不进 Git；正式下载包通过 Release 共享。不要使用工作区中不同日期的旧 EXE/ZIP 充当当前源码的构建结果。历史 `design_progress.md` 中的本地镜像、绝对路径及产物哈希只描述当时环境。

## 已知限制与后续候选任务

- Monaco 从 `src/main.tsx` 配置的 jsDelivr CDN 加载；完全离线编辑尚未解决。后续可评估本地打包 Monaco 与 worker，再验证桌面及 Diff 行为。
- JSON Schema、XSD/DTD 和完整 SPDX 语义校验尚非已完成能力。基础解析与引用提示不能代替完整标准校验。
- 目前下载目标为 Windows x64；macOS/Linux 原生包尚未验证。
- 当前包未签名；发布时须如实说明签名状态。
- 历史构建有 Monaco/Mermaid 相关的 chunk 大小警告。优化包体时避免破坏 worker、预览和模型释放。
- 已有持续运行的 Markdown 预览/HTML 导出和 JSON 导出 Playwright 回归；其他格式与完整桌面 UI 按改动范围补验证。历史截图不证明本次行为。
- 原生目录导入当前最多 1000 个文件、每个文件最多 5 MiB；工作区文档会话尚未持久化，界面语言、文档缩放、面板显隐和最近文件路径记录已在本机持久化。

迁移完成后，下个 agent 先复现基线、核对当前 UI 和下载包，再根据用户下一项需求选择任务；上述候选任务没有自动替代用户优先级。

## 每次交接模板

复制并填写以下结构，用新状态替换“当前交接”及当次验证记录；长期决策写入设计文档，必要历史保留在进度日志。

```text
更新时间（含时区）：
目标 / 用户已授权范围：
分支 / PR / 基准 SHA：
交接提交：包含本交接的提交（或准确的已推送 SHA）
完成内容 / 关键文件 / 设计理由：
未完成项 / 已知问题 / 阻塞：
下一步第一条命令及预期结果：
环境：OS、Node/npm、Rust/Cargo、必要桌面依赖
本次验证：命令、结果、实际行为证据；未执行项及原因
CI：运行 URL、对应 SHA、结论
产物：版本、平台、源提交、构建方式、签名状态
下载：Release / Actions URL、文件名、SHA-256、保留期（如适用）
Git 状态：已推送分支；未提交内容及归属（如有）
三项检查：AI 可复现 / 跨电脑可接班 / 产物可下载
```

## 历史验证与发布记录：2026-11-07 v0.1.0

- 日期：2026-11-07（Asia/Shanghai）；Windows x64，Node `22.14.0`、npm `10.9.2`、Rust/Cargo `1.99.1`。
- `npm ci --prefer-offline --no-audit --no-fund`：通过；`npm run check`、`npm run build`：通过，保留已有大于 500 kB 的 chunk 警告。
- `cargo test --locked --manifest-path src-tauri/Cargo.toml --target-dir ../environment/cargo-target`：4 个测试通过。`--target-dir` 是本机缓存选项，新电脑可省略。
- `npm run tauri:build -- --no-sign`：通过，重新生成 Windows x64 EXE 与 NSIS；本次构建临时指定本机 `CARGO_TARGET_DIR`，不依赖历史 EXE。
- 新 EXE 启动检查：进程运行、有原生窗口句柄、`Responding = True`，产品版本 `0.1.0`，`NotSigned`。只关闭了本次启动的测试进程，没有操作用户已运行的应用。本次没有重做完整界面回归。
- 工作流 YAML 解析、版本校验、打包脚本和 ZIP 双文件内容/EXE 一致性：通过；上传候选文件未检出常见 token/私钥模式，依赖和缓存目录已排除。
- 已推送源码：`6e663c9456ed22a986e2e824ce6db2b0fcb5acff`（标签 `v0.1.0`）。后续发布确认只修改文档，源码和发布标签不变。
- 云端 [CI #42384077811](https://github.com/walcracia/muleditor/actions/runs/42384077811)：已成功，包含全新依赖安装、版本检查、前端检查/构建与 Rust 测试。
- 前端产物：`muleditor-web-6e663c9456ed22a986e2e824ce6db2b0fcb5acff`，下载入口为上述 CI 的 Artifacts（需登录）；保留 30 天，当前到期时间 2026-12-07 23:01 Asia/Shanghai。前端产物需 HTTP 服务器运行。
- [Windows Release #42384087359](https://github.com/walcracia/muleditor/actions/runs/42384087359)：已成功，在全新 Windows 环境从 `v0.1.0` 构建并公开发布。Windows Actions 备份产物保留 30 天；长期入口为下表的 Release。
- 已实际下载 [正式 Release](https://github.com/walcracia/muleditor/releases/tag/v0.1.0) 的全部三个附件，两个程序包与 `SHA256SUMS.txt` 完全匹配。ZIP 仅包含 `README.txt` 和 `哞-编辑器.exe`；README 的源提交与标签一致。
- 下载版程序启动验证：窗口标题 `哞-编辑器`、窗口句柄非零、进程响应正常、版本 `0.1.0`、签名 `NotSigned`。EXE SHA-256：`690538427136b68311f22e4b789b1b9fe01705f298fd2680812892f998e13055`。未运行安装器安装流程，也未重做完整 UI 回归。
- CI 前端 artifact 也已实际下载，含 `index.html` 与 65 个 assets 文件。正式包的校验值对应云端构建，不能拿历史或本机另一次构建的二进制哈希替代。
- 本确认提交仅更新文档，使用 `[skip ci]` 避免重复编译；所关联的源提交、已通过的 CI 与可下载 Release 均为上述版本。源码、配置或依赖改动仍按正常 CI/发布流程验证。
- Git 交接：`main` 已推送，包含本交接的提交为最新文档确认提交；本地没有未提交的源码工作。获取精确确认提交运行 `git log -1`；正式发布源提交固定为 `6e663c9456ed22a986e2e824ce6db2b0fcb5acff`。

| 可下载附件 | 已下载验证的 SHA-256 |
| --- | --- |
| [便携 ZIP](https://github.com/walcracia/muleditor/releases/download/v0.1.0/MulEditor-0.1.0-windows-x64-portable.zip) | `2f50da432bae363c3833eaca2df62caee607bbe336286c3a32dbfff92de501d3` |
| [Windows 安装包](https://github.com/walcracia/muleditor/releases/download/v0.1.0/MulEditor-0.1.0-windows-x64-setup.exe) | `7b902fdaf3c7f5011d0b736a152a34b2d1fa448b1989a0f1e1ea0b1fd76db0e7` |
| [SHA256SUMS.txt](https://github.com/walcracia/muleditor/releases/download/v0.1.0/SHA256SUMS.txt) | `ddf1aebf869c74d5ec0e683ab9654a9b0bb50aadd191a85ab52bc0c3d4db0803` |
