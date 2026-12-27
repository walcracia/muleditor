# MulEditor · 哞-编辑器

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

在 Windows 上读写中文长文、技术文档、表格与配置文件的用户。支持中英文界面。

## Product Purpose

打开本地文件即可编辑。在 Markdown 排版视图与源文之间切换时保留内容、光标与撤销记录。导出 HTML 后，读者可以离线阅读。

## Operating Context

以 Windows 桌面和鼠标键盘为主。资源管理器双击复用现有窗口，多个文件用标签切换。浏览器版本仅处理用户主动选择的文件。桌面最小窗口为 1040 × 680。工作区、问题、大纲各自可以关闭和恢复。

## Capabilities and Constraints

保留 React、Monaco 和多格式架构。Markdown 支持沉浸编辑与源码，HTML 支持预览，XML、JSON、YAML、SPDX 支持结构化查看。只读比较保持只读。Monaco 依赖 CDN。正文内置字库需可随软件分发，字体来源和许可必须能离线查看。

## Product Principles

- 编辑与外观分开，修改偏好不得改写原文件。常用操作就近提供，较少修改的选项集中到设置。
- 保持正文的可读性，给长行和表格留出空间。区分当前文档、活动模式、未保存状态与错误。
- 本机保存个人偏好。设置恢复不触碰文件、编辑历史或最近文件记录。
- 设计理由、校验证据、交接与下载以仓库中的 [设计记录](docs/design_progress.md)、[交接](docs/HANDOFF.md) 和 [发布说明](docs/RELEASING.md) 为准。
