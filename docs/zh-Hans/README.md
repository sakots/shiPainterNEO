# ShiPainterNEO

[日本語](../../README.md) · [English](../en/README.md) · 简体中文 · [繁體中文](../zh-Hant/README.md) · [한국어](../ko/README.md) · [Español](../es/README.md) · [Português](../pt/README.md)

![Last commit](https://img.shields.io/github/last-commit/sakots/ShiPainterNEO)
![version](https://img.shields.io/github/v/release/sakots/ShiPainterNEO)
![Downloads](https://img.shields.io/github/downloads/sakots/ShiPainterNEO/total)
![License](https://img.shields.io/github/license/sakots/ShiPainterNEO)

## 概要

作为 PaintBBS 的克隆，已经有 [neo](https://github.com/funige/neo) 了。

但它的作者 funige 说过不会做 Shi-Painter（しぃペインター）的 NEO 版，所以嘛……
使用 Codex 和 Claude Code 制作。

## 现状

使用 TypeScript 实现，以 `dist/s-neo.js` 和 `dist/s-neo.css` 的形式分发。嵌入方法和启动参数遵循最新版的 [neo](https://github.com/funige/neo)。

目前是供试用的 β 版。可以使用 Java 版的主要工具和图层绘画，向留言板投稿，继续绘制已有的画，以及回放绘制过程。

## 文档

| 对象 | 文档 | 内容 |
| --- | --- | --- |
| 绘画的人 | [使用方法](usage.md) | 画面构成、可用的绘画工具，以及颜色、大小、图层、撤销的操作 |
| 要嵌入留言板的人 | [嵌入留言板](setup.md) | 加载方法、启动参数、可在脚本中使用的功能 |
| 用过 Java 版的人 | [与 Java 版的区别](java-differences.md) | 有意改动之处、细微差异 |
| 在操作或嵌入时遇到问题的人 | [疑难解答](troubleshooting.md) | 无法绘制、无法启动时的检查事项 |
| 开发者 | [工作原理](../architecture.md)（日语）、[开发](../development.md)（日语） | 内部结构、与 Java 版保持一致的方法、构建、测试、变更管理 |

## 更新历史

完整的更新历史请参阅 [changelog.md](../../changelog.md)（日语）。
