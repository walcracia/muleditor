# 随 MulEditor 分发的开源文档字体

本目录的文档字体全部使用 SIL Open Font License 1.1。已移除商业字体选项、本机字体探测与本机字体嵌入路径。系统默认使用系统提供的通用字体，不复制系统字库。

## 可分发字库和覆盖

- 正文可选 [Noto Sans CJK SC 2.004](https://github.com/notofonts/noto-cjk/tree/f8d157532fbfaeda587e826d4cd5b21a49186f7c/Sans)、[Noto Serif CJK SC 2.003](https://github.com/notofonts/noto-cjk/tree/f8d157532fbfaeda587e826d4cd5b21a49186f7c/Serif)、霞鹜文楷衍生版和仲春仿宋衍生版。四种均覆盖 GB2312 的 6,763 个汉字。
- [遍黑体 V2.9.5795](https://github.com/Fitzgerald-Porthmouth-Koenigsegg/Plangothic_Project/releases/tag/V2.9.5795) 的 P1/P2 来自官方 Web ZIP，SHA-256 为 `e6e33c7238768d825cf811d13733384b4a0d50386da0ef2e098018d6ca81a7cb`。仅提取 Unicode 17 的 B–J 扩展汉字和补充平面兼容汉字。原始 cmap 内的越界、重叠或私用映射不作为覆盖依据。子集内部重命名为 MulEditor Han 1 / 2，保留作者和 OFL，不使用保留字体名作为修改版名称。
- [Noto Sans Symbols、Symbols 2、Math、Emoji](https://github.com/google/fonts/tree/d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl) 补充符号、数学、盲文、箭头及单色表情。全部 Noto 文件仅转换为 WOFF2 容器，原始许可没有指定保留字体名，保留原有名称。除 head 与容器丢弃的 DSIG 外逐表比对。Symbols 和 Symbols 2 的两份许可逐字节相同，黑体和宋体的许可也相同。
- 11 个文档字库文件合计 80,722,688 字节，按需加载。合并 cmap 排除控制码、私用区和非字符后为 124,990 个码位，含 [Unicode 17.0 Unified_Ideograph](https://www.unicode.org/Public/17.0.0/ucd/PropList.txt) 定义的全部 101,996 个码位。此项是多个字库的映射并集，不能推断单一字体完整覆盖、所有异体选择符和表情序列均正确，或所有平台的字形质量相同。
- [credits.json](credits.json) 是应用、便携说明和导出 HTML 的共用版权入口。KaTeX 字体由 npm 锁定版本原样提供，KaTeX 0.19.1 的 20 组 TTF、WOFF、WOFF2 共 60 份字体在 name ID 13 标明 OFL 与各自保留名称。使用带单独版权头的同一份 OFL 1.1 正文。字体许可见 [OFL 官方条款](https://openfontlicense.org/open-font-license-official-text/) 和 [FAQ 第 1 节](https://openfontlicense.org/ofl-faq/)，不得单独出售字体。此处核对的是字体，不替代整个软件的许可审查。
- CI 的 `npm run check` 使用 [check-font-assets.mjs](../../../scripts/check-font-assets.mjs) 校验每份字库与许可摘要、归属和覆盖索引，拒绝此目录未列明的新字库。修改时先核对许可，保留来源、版本、字形变更说明和改名依据。禁止从本机字体目录复制、探测或打包商业字库。

`npm run build` 额外对 `dist/` 中字体文件和内联字体做 SHA-256 比对，生成 `FONT-LICENSES.txt`。KaTeX 的集合摘要按文件名排序，每项为 UTF-8 文件名、一个空字节、文件 SHA-256 的小写十六进制文本和换行。升级时先复核原始文件版权、OFL、保留名及 `credits.json`，再更新 `scripts/check-font-assets.mjs` 中固定值。禁止仅为通过检查自动接受新摘要。

### 扩展资产复现

[coverage-manifest.json](coverage-manifest.json) 保存新增 8 个文件的来源、摘要、版权和映射统计。[ranges.json](ranges.json) 由全部字库生成，工作台的 FontFace 与导出时按实际正文选择补字共用它。正文嵌入当前所选字库，补字只嵌入命中的常规字重。系统默认不附带整套中文正文字库。代码、公式和图表各自排版。

沿用下方 Python 环境。从清单的 source_url 下载固定文件到仓库外，URL 解码后的文件名保留方括号。遍黑体只需下载一次原始 ZIP，忽略 URL 井号后的成员名称。下面命令在仓库根目录执行，使用下文的 `$fontPython` 和 `$fontOriginals`。

```powershell
$manifest = Get-Content -Raw src/assets/fonts/coverage-manifest.json | ConvertFrom-Json
foreach ($url in ($manifest.fonts.source_url | ForEach-Object { ($_ -split '#')[0] } | Sort-Object -Unique)) {
  $name = [Uri]::UnescapeDataString(([Uri]$url).Segments[-1])
  Invoke-WebRequest $url -OutFile (Join-Path $fontOriginals $name)
}
& $fontPython -B src/assets/fonts/prepare_coverage.py --source-dir $fontOriginals
& $fontPython -B src/assets/fonts/prepare_coverage.py --verify-only
npm run check
git diff -- src/assets/fonts
```

`--verify-only` 无需原始文件。构建子集时上游 WOFF2 解析可能提示越界或重叠 cmap 分组，生成物验证不应再有该告警。转换、子集和许可分别遵守各自上游条件。普通构建不需 Python。

## 文楷与仲春仿宋的原始资产

字体来源、源文件和结果的 SHA-256、内部名称、字重、字符映射计数及许可摘要保存在 [manifest.json](manifest.json)。该清单由 [prepare_webfonts.py](prepare_webfonts.py) 从实际文件生成，不能用旧版字体的覆盖说明代替本版本检查。

### 来源与版本

| 本地文件 | 固定上游 | 原始文件 | 原始字重 | WOFF2 字节数 |
| --- | --- | --- | --- | --- |
| `wenkai/MulEditorWenKai-Regular.woff2` | [霞鹜文楷 v1.530](https://github.com/lxgw/LxgwWenKai/releases/tag/v1.530)，提交 `4becfb4d5cf0c92cfdb60a6e9b504bda43315325` | `LXGWWenKai-Regular.ttf`，25,928,940 字节 | 400 Regular | 9,926,784 |
| `wenkai/MulEditorWenKai-Medium.woff2` | 同上 | `LXGWWenKai-Medium.ttf`，25,800,076 字节 | 500 Medium | 10,748,228 |
| `sotyr/MulEditorFangsong-Regular.woff2` | [仲春仿宋 v0.23-beta](https://github.com/Hulenkius/sotyr/releases/tag/v0.23-beta)，提交 `c2ca2cb8b4ac4d9b4e02e57f65bf119b2d3b4b63` | `SotyrFangsong-Regular.ttf`，39,011,816 字节 | 400 Regular | 17,961,952 |

仲春仿宋是聚珍仿宋二号长体的数字化复刻项目，仍为上游测试版；它不是方正聚珍新仿或文悦古体仿宋。三个原始 TTF 合计 90,740,832 字节（约 86.54 MiB），不提交这些重复的大文件。

三个 WOFF2 合计 38,636,964 字节（约 36.85 MiB）。离线 HTML 嵌入实际选择的字体和需要的补字字库；Base64 体积约为对应二进制的 4/3，未裁剪的完整中文字体会使导出文件明显增大。

三个源文件均实际覆盖 GB2312 的全部 6,763 个汉字。霞鹜文楷两款各有 47,336 个字形、46,926 个 Unicode cmap 映射；仲春仿宋有 28,584 个字形、28,460 个映射。常见简体样本“汉马龙书门风云爱国体学语广万东乐车后发台里网为这说对实动从无时来见听线点数问题编辑”均存在。此统计只证明相应编码位置存在，不承诺上游每个字形的设计或质量，也不代表覆盖所有简体、扩展汉字或其他文字。

霞鹜文楷 Medium 是中等字重，不是原生 700 Bold；仲春仿宋只有 Regular。应用如何处理标题、粗体和缺字回退由样式决定，不通过修改文档内容来换字。

### 修改与许可

分发文件是完整 WOFF2 修改版本：只修改字体 `name` 表中的 family、subfamily、full、unique、PostScript 和相关排版名称，然后使用 WOFF2 的无损 Brotli 压缩转换；不裁剪字形、不修改轮廓、字符映射、度量或 OpenType 排版表。转换使用 WOFF2 标准的 null-transform，保留 `glyf` / `loca` 原始字节，避免 Python 对大字库逐点编解码的耗时。转换脚本保留原始创建/修改时间，逐表确认除名称与容器字段外的字节一致，包括全部轮廓、组件、hinting 程序和排版表，并保存原 copyright 与 license 元数据。

- 霞鹜文楷改名为 **MulEditor WenKai**，子系列为 **Regular / Medium**，PostScript 名为 `MulEditorWenKai-Regular` / `MulEditorWenKai-Medium`。
- 仲春仿宋改名为 **MulEditor Fangsong**，子系列为 **Regular**，PostScript 名为 `MulEditorFangsong-Regular`。

霞鹜文楷原许可包含 `霞鹜`、`霞鶩`、`落霞孤鹜`、`落霞孤鶩`、`LXGW` 保留字体名称；本项目使用自己的内部字体名称。上游 copyright、作者、许可证及网址仍保留，以满足归属要求。界面可以注明字体的原作来源，不能将作者表述为对修改版背书。

OFL 允许修改字体与软件一起分发、嵌入；每份分发须同时保留版权声明与完整 OFL，不单独销售字体，字体修改版仍使用 OFL。创建的文档不因使用字体而必须采用 OFL。具体文本以随附原始许可证为准：

- [wenkai/OFL.txt](wenkai/OFL.txt)：LXGW 与 The Klee Project Authors 的版权和完整 OFL，原件固定在上述霞鹜文楷提交。
- [sotyr/OFL.txt](sotyr/OFL.txt)：hulenkius 的版权和完整 OFL，原件固定在上述仲春发布提交。
- [sotyr/Cormorant-OFL.txt](sotyr/Cormorant-OFL.txt)：仲春上游说明其西文、阿拉伯数字、半角标点基于 Cormorant。另保留 [Cormorant 原始 OFL](https://github.com/CatharsisFonts/Cormorant/blob/de7fc8d316e2cbd1ab5e0fd8629e0bf560c565a5/OFL.txt)，包含 Cormorant Project Authors 版权；该文件不改变仲春发布版本的来源。

安装包、便携包以及内嵌字体的离线 HTML 必须保留所用字体的上述许可。HTML 可以使用可读注释保存完整文本；不能只保存短链接。CSS 的 family 别名不替代字体文件本身的内部重命名。

### 可复现转换与核对

本次工具环境为 Windows x64、Python 3.13.17、fonttools 4.69.1、Brotli 1.2.1。Python 依赖固定在 [requirements.txt](requirements.txt)，与应用的 npm/Cargo 构建依赖无关；常规启动和发布直接使用已提交 WOFF2，不需要 Python。

以下命令从仓库根目录执行。临时环境和原始字体放在仓库外的自行指定目录；不依赖上一台电脑的盘符。PowerShell 示例使用系统临时目录：

```powershell
$fontWorkDir = Join-Path ([IO.Path]::GetTempPath()) 'muleditor-font-assets'
$fontOriginals = Join-Path $fontWorkDir 'originals'
$fontVenv = Join-Path $fontWorkDir 'venv'
New-Item -ItemType Directory -Path $fontOriginals -Force | Out-Null
python -m venv $fontVenv
$fontPython = Join-Path $fontVenv 'Scripts/python.exe'
& $fontPython -m pip install -r src/assets/fonts/requirements.txt
Invoke-WebRequest 'https://github.com/lxgw/LxgwWenKai/releases/download/v1.530/LXGWWenKai-Regular.ttf' -OutFile (Join-Path $fontOriginals 'LXGWWenKai-Regular.ttf')
Invoke-WebRequest 'https://github.com/lxgw/LxgwWenKai/releases/download/v1.530/LXGWWenKai-Medium.ttf' -OutFile (Join-Path $fontOriginals 'LXGWWenKai-Medium.ttf')
Invoke-WebRequest 'https://github.com/Hulenkius/sotyr/releases/download/v0.23-beta/SotyrFangsong-Regular.ttf' -OutFile (Join-Path $fontOriginals 'SotyrFangsong-Regular.ttf')
& $fontPython src/assets/fonts/prepare_webfonts.py --source-dir $fontOriginals
& $fontPython src/assets/fonts/prepare_webfonts.py --verify-only
git diff -- src/assets/fonts
```

Linux/macOS 对应 venv 中的 Python 路径为 `bin/python`。脚本不联网，不自动升级依赖；源文件 SHA 不匹配会停止。只有主动重建字体资产时才运行转换，转换全部字形可能需要数分钟。检查新结果应与本目录已提交的结果 SHA 一致。

仅核对已提交文件，可在安装上述固定工具后运行 `--verify-only`，不需要原始 TTF。它检查 WOFF2/许可 SHA 与实际内部名称、字重及 cmap 统计；源文件存在时的转换还比较所有保留表的完整原始字节。脚本支持 `--font MulEditorWenKai-Regular`、`--font MulEditorWenKai-Medium`、`--font MulEditorFangsong-Regular` 分开转换；三个进程各自完成后，用相同 `--source-dir` 加 `--collect-manifest` 合并清单。中间元数据仅写到指定的原始字体目录，不进入仓库。

字体界面加载、切换、离线导出及桌面打包由主项目的当次验证记录说明，本目录资产检查不能代替产品交互验证。

2026-12-25 资产核验：三个源文件 SHA 均匹配官方 Release digest；三款已完成完整保留表字节比较、全部命名记录重命名检查、版权/许可/时间戳检查、cmap 统计，以及生成清单后的 `--verify-only`。输出 SHA 见 `manifest.json`。这份资产提交本身未执行界面或桌面构建，也未单独发布或推送；主项目集成后应继续运行实际浏览器字体解码、离线 HTML 和发布验证。
