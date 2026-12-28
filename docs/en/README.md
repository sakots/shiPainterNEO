# ShiPainterNEO

[日本語](../../README.md) · English · [简体中文](../zh-Hans/README.md) · [繁體中文](../zh-Hant/README.md) · [한국어](../ko/README.md) · [Español](../es/README.md) · [Português](../pt/README.md)

![Last commit](https://img.shields.io/github/last-commit/sakots/ShiPainterNEO)
![version](https://img.shields.io/github/v/release/sakots/ShiPainterNEO)
![Downloads](https://img.shields.io/github/downloads/sakots/ShiPainterNEO/total)
![License](https://img.shields.io/github/license/sakots/ShiPainterNEO)

## Overview

[neo](https://github.com/funige/neo) exists as a clone of PaintBBS.

Its author, funige, said they would not be making a Shi-Painter NEO, so, well…
Made using Codex and Claude Code.

## Current status

ShiPainterNEO is written in TypeScript and distributed as `dist/s-neo.js` and `dist/s-neo.css`. Embedding and startup parameters follow the latest version of [neo](https://github.com/funige/neo).

This is an alpha version under development. You can draw with the main tools and layers of the Java version, submit to an oekaki board, continue drawing an earlier picture, and play back the steps of a drawing.

## Documents

| For | Document | Contents |
| --- | --- | --- |
| People who draw | [Usage](usage.md) | Screen layout, available tools, and how to work with colors, sizes, layers, and undo |
| People embedding it in a board | [Embedding in a board](setup.md) | How to load it, startup parameters, and what scripts can use |
| People who used the Java version | [Differences from the Java version](java-differences.md) | What was changed on purpose, and small differences |
| People having trouble using or embedding it | [Troubleshooting](troubleshooting.md) | What to check when you cannot draw or it does not start |
| Developers | [How it works (Japanese)](../architecture.md) and [Development (Japanese)](../development.md) | Internal structure, how it is matched to the Java version, building, testing, and change management |

## Changelog

The full history is in [changelog.md (Japanese)](../../changelog.md).
