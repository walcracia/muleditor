# 随 MulEditor 分发的开源文档字体

此目录只包含 SIL Open Font License 1.1 授权的字体。方正聚珍新仿、文悦古体仿宋等商业字体不在仓库和安装包中。

字体来源、源文件和结果的 SHA-256、内部名称、字重、字符映射计数及许可摘要保存在 [manifest.json](manifest.json)。该清单由 [prepare_webfonts.py](prepare_webfonts.py) 从实际文件生成，不能用旧版字体的覆盖说明代替本版本检查。

## 资产与来源

| 本地文件 | 固定上游 | 原始文件 | 原始字重 | WOFF2 字节数 |
| --- | --- | --- | --- | --- |
| `wenkai/MulEditorWenKai-Regular.woff2` | [霞鹜文楷 v1.530](https://github.com/lxgw/LxgwWenKai/releases/tag/v1.530)，提交 `4becfb4d5cf0c92cfdb60a6e9b504bda43315325` | `LXGWWenKai-Regular.ttf`，25,928,940 字节 | 400 Regular | 9,926,784 |
| `wenkai/MulEditorWenKai-Medium.woff2` | 同上 | `LXGWWenKai-Medium.ttf`，25,800,076 字节 | 500 Medium | 10,748,228 |
| `sotyr/MulEditorFangsong-Regular.woff2` | [仲春仿宋 v0.23-beta](https://github.com/Hulenkius/sotyr/releases/tag/v0.23-beta)，提交 `c2ca2cb8b4ac4d9b4e02e57f65bf119b2d3b4b63` | `SotyrFangsong-Regular.ttf`，39,011,816 字节 | 400 Regular | 17,961,952 |

仲春仿宋是聚珍仿宋二号长体的数字化复刻项目，仍为上游测试版；它不是方正聚珍新仿或文悦古体仿宋。三个原始 TTF 合计 90,740,832 字节（约 86.54 MiB），不提交这些重复的大文件。

三个 WOFF2 合计 38,636,964 字节（约 36.85 MiB）。离线 HTML 只应嵌入实际选择的字体；Base64 体积约为对应二进制的 4/3，未裁剪的完整中文字体会使导出文件明显增大。

三个源文件均实际覆盖 GB2312 的全部 6,763 个汉字。霞鹜文楷两款各有 47,336 个字形、46,926 个 Unicode cmap 映射；仲春仿宋有 28,584 个字形、28,460 个映射。常见简体样本“汉马龙书门风云爱国体学语广万东乐车后发台里网为这说对实动从无时来见听线点数问题编辑”均存在。此统计只证明相应编码位置存在，不承诺上游每个字形的设计或质量，也不代表覆盖所有简体、扩展汉字或其他文字。

霞鹜文楷 Medium 是中等字重，不是原生 700 Bold；仲春仿宋只有 Regular。应用如何处理标题、粗体和缺字回退由样式决定，不通过修改文档内容来换字。

## 修改与许可

分发文件是完整 WOFF2 修改版本：只修改字体 `name` 表中的 family、subfamily、full、unique、PostScript 和相关排版名称，然后使用 WOFF2 的无损 Brotli 压缩转换；不裁剪字形、不修改轮廓、字符映射、度量或 OpenType 排版表。转换使用 WOFF2 标准的 null-transform，保留 `glyf` / `loca` 原始字节，避免 Python 对大字库逐点编解码的耗时。转换脚本保留原始创建/修改时间，逐表确认除名称与容器字段外的字节一致，包括全部轮廓、组件、hinting 程序和排版表，并保存原 copyright 与 license 元数据。

- 霞鹜文楷改名为 **MulEditor WenKai**，子系列为 **Regular / Medium**，PostScript 名为 `MulEditorWenKai-Regular` / `MulEditorWenKai-Medium`。
- 仲春仿宋改名为 **MulEditor Fangsong**，子系列为 **Regular**，PostScript 名为 `MulEditorFangsong-Regular`。

霞鹜文楷原许可包含 `霞鹜`、`霞鶩`、`落霞孤鹜`、`落霞孤鶩`、`LXGW` 保留字体名称；本项目使用自己的内部字体名称。上游 copyright、作者、许可证及网址仍保留，以满足归属要求。界面可以注明字体的原作来源，不能将作者表述为对修改版背书。

OFL 允许修改字体与软件一起分发、嵌入；每份分发须同时保留版权声明与完整 OFL，不单独销售字体，字体修改版仍使用 OFL。创建的文档不因使用字体而必须采用 OFL。具体文本以随附原始许可证为准：

- [wenkai/OFL.txt](wenkai/OFL.txt)：LXGW 与 The Klee Project Authors 的版权和完整 OFL，原件固定在上述霞鹜文楷提交。
- [sotyr/OFL.txt](sotyr/OFL.txt)：hulenkius 的版权和完整 OFL，原件固定在上述仲春发布提交。
- [sotyr/Cormorant-OFL.txt](sotyr/Cormorant-OFL.txt)：仲春上游说明其西文、阿拉伯数字、半角标点基于 Cormorant。另保留 [Cormorant 原始 OFL](https://github.com/CatharsisFonts/Cormorant/blob/de7fc8d316e2cbd1ab5e0fd8629e0bf560c565a5/OFL.txt)，包含 Cormorant Project Authors 版权；该文件不改变仲春发布版本的来源。

安装包、便携包以及内嵌字体的离线 HTML 必须保留所用字体的上述许可。HTML 可以使用可读注释保存完整文本；不能只保存短链接。CSS 的 family 别名不替代字体文件本身的内部重命名。

## 可复现转换与核对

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
