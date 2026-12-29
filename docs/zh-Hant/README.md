# ShiPainterNEO

[日本語](../../README.md) · [English](../en/README.md) · [简体中文](../zh-Hans/README.md) · 繁體中文 · [한국어](../ko/README.md) · [Español](../es/README.md) · [Português](../pt/README.md)

![Last commit](https://img.shields.io/github/last-commit/sakots/ShiPainterNEO)
![version](https://img.shields.io/github/v/release/sakots/ShiPainterNEO)
![Downloads](https://img.shields.io/github/downloads/sakots/ShiPainterNEO/total)
![License](https://img.shields.io/github/license/sakots/ShiPainterNEO)

## 概要

PaintBBS 已有名為 [neo](https://github.com/funige/neo) 的複製版。

因為作者 funige 說過不會做しぃペインター（Shi-Painter）的 NEO，所以嘛……
使用 Codex、Claude code 製作。

## 現況

以 TypeScript 實作，並以 `dist/s-neo.js` 與 `dist/s-neo.css` 的形式發布。嵌入方式與啟動參數依循 [neo](https://github.com/funige/neo) 的最新版。

目前是供試用的 β 版。可以使用 Java 版的主要工具與圖層作畫、投稿到留言板、接續先前的畫作繼續畫，以及播放繪製過程。

## 文件

| 對象 | 文件 | 內容 |
| --- | --- | --- |
| 畫圖的人 | [使用方式](usage.md) | 畫面組成、可用來作畫的工具，以及顏色、大小、圖層、復原的操作 |
| 要嵌入留言板的人 | [嵌入留言板](setup.md) | 載入方式、啟動參數、可從指令碼使用的項目 |
| 用過 Java 版的人 | [與 Java 版的差異](java-differences.md) | 刻意更改之處、細微差異 |
| 操作或嵌入時遇到困難的人 | [疑難排解](troubleshooting.md) | 無法作畫、無法啟動時的檢查項目 |
| 開發者 | [運作原理（日文）](../architecture.md)、[開發（日文）](../development.md) | 內部結構、配合 Java 版的方法、建置、測試與變更管理 |

## 更新履歷

完整的更新履歷請參閱 [changelog.md（日文）](../../changelog.md)。
