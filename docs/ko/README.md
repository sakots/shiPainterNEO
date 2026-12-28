# ShiPainterNEO

[日本語](../../README.md) · [English](../en/README.md) · [简体中文](../zh-Hans/README.md) · [繁體中文](../zh-Hant/README.md) · 한국어 · [Español](../es/README.md) · [Português](../pt/README.md)

![Last commit](https://img.shields.io/github/last-commit/sakots/ShiPainterNEO)
![version](https://img.shields.io/github/v/release/sakots/ShiPainterNEO)
![Downloads](https://img.shields.io/github/downloads/sakots/ShiPainterNEO/total)
![License](https://img.shields.io/github/license/sakots/ShiPainterNEO)

## 개요

PaintBBS의 클론으로 [neo](https://github.com/funige/neo)가 있습니다.

제작자인 funige 님이 시페인터(しぃペインター) NEO는 만들지 않겠다고 하셔서…
Codex와 Claude Code를 사용했습니다.

## 현재 상태

TypeScript로 구현하며, `dist/s-neo.js`와 `dist/s-neo.css`로 배포합니다. 설치 방법과 실행 매개변수는 [neo](https://github.com/funige/neo) 최신 버전을 따릅니다.

개발 중인 알파 버전입니다. Java판의 주요 도구와 레이어를 사용해 그림을 그리고, 게시판에 올리고, 이어서 그리고, 그린 과정을 재생할 수 있습니다.

## 문서

| 대상 | 문서 | 내용 |
| --- | --- | --- |
| 그림을 그리는 분 | [사용법](usage.md) | 화면 구성, 그릴 수 있는 도구, 색상·크기·레이어·실행 취소 조작 |
| 게시판에 설치하는 분 | [게시판에 설치하기](setup.md) | 불러오는 방법, 실행 매개변수, 스크립트에서 사용할 수 있는 것 |
| Java판을 사용하던 분 | [Java판과의 차이](java-differences.md) | 일부러 바꾼 부분, 세세한 차이 |
| 조작이나 설치에 문제가 있는 분 | [문제 해결](troubleshooting.md) | 그려지지 않거나 실행되지 않을 때 확인할 사항 |
| 개발하는 분 | [구조](../architecture.md) (일본어)·[개발](../development.md) (일본어) | 내부 구성, Java판에 맞추는 방법, 빌드·테스트·변경 관리 |

## 변경 이력

전체 변경 이력은 [changelog.md](../../changelog.md) (일본어)에 있습니다.
