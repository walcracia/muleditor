# 构建、下载与发布

本项目遵循三条持续要求：让 AI 能直接迭代源码；让不同电脑上的 AI agent 能通过仓库接续；让生成物可以下载。每次交接同时更新 `docs/HANDOFF.md` 与 `docs/design_progress.md`，记录本次实际验证、源码提交、产物位置与下一步。下载文件必须能追溯到对应源码，不能只写本机绝对路径。

## Windows 构建环境

- Windows x64、PowerShell 7、Git、Node.js 22 与 npm。
- Rust stable，使用 MSVC 工具链。
- Visual Studio Build Tools 的“使用 C++ 的桌面开发”工作负载、Windows SDK、Microsoft Edge WebView2 Runtime，参考 [Tauri Windows 前置条件](https://v2.tauri.app/start/prerequisites/#windows)。
- 构建需要访问 npm、crates.io、GitHub 等下载源。现有 `src/main.tsx` 从 jsDelivr 加载 Monaco 0.56.0，当前产物不能承诺完全离线使用。

在仓库根目录运行：

```powershell
npm ci
npm run check
npm run build
npm test
cargo test --locked --manifest-path src-tauri/Cargo.toml
npm run tauri:build -- --no-sign
```

`tauri:build` 会再次运行前端构建。默认输出为 `src-tauri/target/release/muleditor.exe` 和 `src-tauri/target/release/bundle/nsis/哞-编辑器_<版本>_x64-setup.exe`。不要使用历史残留的 `MulEditor_<版本>_x64-setup.exe`。

## 本地生成可分发文件

先完成当次构建，再运行：

```powershell
$releaseCommit = git rev-parse HEAD
pwsh -NoProfile -File scripts/package-release.ps1 -SourceCommit $releaseCommit
```

脚本读取版本与产品名，校验 `package.json`、`package-lock.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`、`src-tauri/tauri.conf.json` 的版本一致性，并检查 EXE 的版本与 x64 PE 类型。可用 `-ExpectedVersion 0.1.0` 显式限制版本，或用 `-ValidateOnly` 只检查这些版本（不检查二进制或生成物）。版本目前限定为稳定版 `X.Y.Z`。

如果在本机自定义了 Cargo 目标目录：

```powershell
$releaseCommit = git rev-parse HEAD
pwsh -NoProfile -File scripts/package-release.ps1 -TargetDir ..\environment\cargo-target -SourceCommit $releaseCommit
```

`-TargetDir` 指 Cargo target 根目录，其下必须有 `release/muleditor.exe` 和当前产品名的 NSIS 安装包；相对路径以仓库根目录为基准。目标目录是可选的本机配置，不要把上述目录当作其他电脑的必要条件。省略 `-SourceCommit` 只适合本地检查，此时 README 会明确标为 `local-uncommitted`，不能当作正式发布证据。

`release/github/` 产生三个分发文件：

| 文件 | 用途 |
| --- | --- |
| `MulEditor-<版本>-windows-x64-portable.zip` | 解压运行，ZIP 内只有 `哞-编辑器.exe` 与 `README.txt`。README 记录源码提交、运行条件、快捷键入口和字体许可 |
| `MulEditor-<版本>-windows-x64-setup.exe` | NSIS 安装程序 |
| `SHA256SUMS.txt` | 两个文件的 SHA-256 校验值 |

生成物不提交到 Git。正式文件通过 GitHub Release 下载，过程文件通过 Actions Artifacts 下载。目前使用 `--no-sign`，便携 EXE 与安装包均未做 Windows 代码签名。脚本只打包现有文件，不能证明文件由指定提交编译；正式流程必须从干净的指定 tag 重新构建。

## 正文字体与许可

0.3.12 起，完整 WOFF2 字体随前端与桌面包分发。固定版本、摘要、转换脚本和原始 OFL 见 [字体资产说明](../src/assets/fonts/README.md)。正常构建只使用已提交字体，不下载字体 CDN、不要求 Python；更新字库才运行说明中的固定工具链。

当前源码只允许已核对可随软件分发的开源字库，禁止捆绑或专门探测本机商业字体。OFL 修改版遵守保留名，完整保留版权与许可。原版压缩转换与扩展汉字子集分别复现，方法见[字库说明](../src/assets/fonts/README.md)。`npm run check` 必须通过字体和许可审计，新增字库必须给出固定来源、许可、哈希、版权入口及覆盖数据。不要把所有字体都下载或内嵌到每个文档。

0.4.0 起，`npm run build` 同时验证构建输出字体并生成 `dist/FONT-LICENSES.txt`。出现未批准字体时先查实际来源与许可，不能跳过检查。确认 CI 下载的网页包含该文件，安装应用界面“设置 → 字体许可”可读取同一套声明。

安装版应用、便携包 README 和导出 HTML 共享 `credits.json`。发布时核对在线、离线实际字体，至少包含两个新正文、扩展汉字、数学符号、表情及 KaTeX 公式、SVG 图表、本地图片。验证便携说明中能找到完整许可，导出不含无关正文字库。仅检查 CSS 名称不足以证明字形来自正确的字体。

## Windows Markdown 文件关联

0.3.7 起，NSIS 采用 `currentUser` 安装模式，`src-tauri/windows/installer-hooks.nsh` 在 HKCU 注册 `.md` / `.markdown` 的“打开方式”候选与默认应用能力。它不修改扩展默认值或 UserChoice；卸载核对命令归属后仅删除本程序注册。不要额外启用通用 `bundle.fileAssociations` 而不检查其生成逻辑：锁定 CLI 2.11.2 的默认 NSIS 宏会覆盖扩展默认值。

变更此 hook 时，检查实际生成的 `target/release/nsis/x64/installer.nsi`、完整 NSIS 编译及程序/`%1` 参数的双重引用。文件路径包含中文和空格时也应正常打开。改变安装模式、主程序名或产品标识时必须同步审查注册键及卸载逻辑。

完整系统验收使用独立 Windows 用户或 VM：安装 → 在 Markdown 文件“打开方式”中选哞-编辑器并设为始终 → 双击 → 升级后再打开 → 卸载后检查自身候选已清理、其他应用与默认选择未被擅自改动。安装器 `/D=` 只改变目标目录，仍可能找到并升级当前用户已有安装，不能视为隔离。未执行安装流程时，应明确记录脚本/参数检查与实际系统界面的区别。

交付给用户安装包，并说明右键文件 → 打开方式 → 选择其他应用 → 哞-编辑器 → 始终；或在“设置 → 应用 → 默认应用”搜索 `.md` 后选择。便携 ZIP 不写入系统关联。

0.3.9 起桌面版通过单实例插件将新文件转交给已有窗口。升级后先关闭仍在运行的旧版本，再使用新版本；旧进程无法参与新增的转交协议。测试时只改变 EXE 路径或 WebView2 用户目录不能隔离单实例命名空间，必须使用不提交的配置 overlay 指定独立 `identifier`，并使用独立 WebView2 数据目录。验收后重新用正式配置构建分发文件，不能发布隔离测试包。后台验证应遵循当前电脑的桌面工具偏好；禁止把浏览器 IPC 模拟当作真实进程转交证据。

单实例手动验收：关闭旧版，打开公开夹具 A.md，做一处未保存修改；从资源管理器打开 B.md，再打开 A.md，应始终为一个主窗口，A 的星号/正文/撤销保持。接着连续打开含中文/空格的多份文件和 JSON，检查标签与当前格式；无参数再次启动应恢复已有主窗口，不新增空白标签。另存 A 到 C 后再打开 A，两个文件应有独立标签。记录实际进程、窗口、版本与结果；WebView2 子进程不计为重复的 MulEditor 主进程。工具无法后台启动时记录为未执行，不擅自转前台。

## Windows 快捷键验收

使用隔离环境和两份公开的 Markdown 文件。键位见 [README](../README.md#常用快捷键)。`tests/shortcuts.spec.ts` 中的文件桥接模拟和浏览器按键不能覆盖操作系统或 WebView2 的全部按键行为。

1. 按 `Ctrl+O` 打开两份文件，`Ctrl+Tab` 和 `Ctrl+Shift+Tab` 往返切换。修改其中一页并重新打开同一路径，确认修改仍在。用 `Ctrl+W` 触发关闭确认，按 Esc 保留草稿。最后一页应保留。
2. 在中文输入法中输入候选词，确认不会触发新建或关闭。选中短文本后按 `Ctrl+F`，检查 Enter、Shift+Enter、Esc 和选区。按 `Ctrl+E` 检查两种 Markdown 模式的焦点、位置及源文保真。
3. 测试 `Ctrl+S`、`Ctrl+Shift+S` 和 `Ctrl+Shift+E`。核对文件内容、另存路径、未保存标记和 HTML 导出。用 `Ctrl+Shift+/` 搜索操作名和组合键，确认与工具提示一致。记录实际版本、环境和未验证项。

## 持续验证与过程下载

当前 CI 也运行 `npm test`，再安装 Playwright Chromium 并执行 `npm run test:e2e`，验证预览与实际下载 HTML。Windows 本机已有 Edge 时可以临时设置 `$env:PLAYWRIGHT_CHANNEL = 'msedge'`，有网络代理需求时可设置 `PLAYWRIGHT_PROXY`，不要把本机代理地址提交进项目配置。

[CI 工作流](../.github/workflows/ci.yml) 在分支 push、pull request 和手动触发时运行 Windows 检查：锁定依赖安装、版本一致性、TypeScript 检查、前端构建与 Rust 测试。成功后上传 `muleditor-web-<commit>`，内容为 `dist/`，保留 30 天。这是浏览器构建，不是 Windows 安装程序，需要通过 HTTP 服务器运行。

前往 [Actions](https://github.com/walcracia/muleditor/actions)，打开对应 commit 的成功 CI run，在 Artifacts 中下载。Actions Artifacts 下载可能要求 GitHub 登录，过期后应重新构建。长期提供的桌面版本放在 [Releases](https://github.com/walcracia/muleditor/releases)，最新版本入口为 [latest](https://github.com/walcracia/muleditor/releases/latest)。

## 发布一个新版本

1. 先阅读当前 `AGENTS.md`、`docs/HANDOFF.md` 和设计文档，确认接续分支、未完成事项与最新远端状态。已有未提交改动时先妥善提交；不要强制覆盖其他电脑的工作。
2. 在迭代分支同步版本：`package.json`、`package-lock.json` 根版本及根 package、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock` 中本项目版本、`src-tauri/tauri.conf.json`。使用尚未发布的新版本号；不要移动或重用已发布 tag。
3. 完成本次验证，并在交接与设计文档中记录命令结果、已知问题、准备发布的版本与下一步。提交源码及文档，合入远端主分支后再次 `git fetch origin`，确认准备打 tag 的具体 commit。
4. 给这个已验证的 commit 打 tag 并推送，例如下列命令中的版本与提交必须替换为本次真实值：

   ```powershell
   git tag -a v0.1.1 <verified-commit-sha> -m "MulEditor 0.1.1"
   git push origin v0.1.1
   ```

5. [Windows Release 工作流](../.github/workflows/release.yml) 从这个 tag 全新检出，核对版本与源码 SHA，重新验证、构建 Windows x64 EXE/NSIS、打包和生成校验文件，最后创建 GitHub Release。先上传草稿，三项文件上传成功后才发布。
6. 等待工作流完成，打开实际 Release 链接，确认三个附件均可下载、校验值匹配、便携包内文件正确，并检查应用可启动。将实际 Release URL、tag、源码 SHA、验证结果与后续任务回填交接和设计文档，再提交文档更新。区分“发布源码提交”和后续“发布确认文档提交”。

发布工作流也可手动运行，输入已存在的 `vX.Y.Z` tag。若上次只留下草稿，重试会更新草稿附件再发布；若已经发布，工作流会停止，要求使用新版本，不静默替换公开文件。发布流程对同一 tag 串行执行，不取消正在上传的构建。需要仓库开启 Actions，内置 `GITHUB_TOKEN` 能获得 `contents: write`；通常无需个人 token。

如果某次迭代不发布桌面新版本，也必须在交接中写清原因，并给出本次 CI 生成物下载页与当前稳定 Release 链接。历史记录里的“通过”不能代替本次实际结果。

## 验证下载

将附件下载到同一目录，运行：

```powershell
Get-FileHash -Algorithm SHA256 .\MulEditor-0.1.0-windows-x64-portable.zip
Get-FileHash -Algorithm SHA256 .\MulEditor-0.1.0-windows-x64-setup.exe
Get-Content .\SHA256SUMS.txt
```

逐项比较文件名与哈希；示例版本需替换为实际版本。网页中的自动“Source code”ZIP 只有源码，不能替代安装包或便携包。

工作流使用经官方仓库核验的 [checkout](https://github.com/actions/checkout)、[setup-node](https://github.com/actions/setup-node)、[upload-artifact](https://github.com/actions/upload-artifact) v7 提交，并使用 [GitHub CLI Release](https://cli.github.com/manual/gh_release_create) 发布。以后升级 Action 时保留完整提交 SHA，并重新验证工作流。
