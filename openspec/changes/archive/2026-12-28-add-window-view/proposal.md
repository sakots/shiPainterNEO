# Proposal

## Why

描画画面の大きさは掲示板が決めるので、大きなキャンバスや小さな端末では狭い。Java 版の「Float」と neo の「窓」にあたる、描画画面を広げる手段が無い。

## What Changes

- 上端のバーの「投稿」の隣に「窓」ボタンを置き、描画画面をブラウザの画面いっぱいに広げ、もう一度押すと戻す。
- 切り替えを `neo:fullscreenchange` イベントで知らせる。

## Capabilities

### Modified Capabilities

- `view`: 画面いっぱいの表示。
- `undo`: 上端のバーのボタンの並び。

## Impact

`src/window-view.ts`（新規）、`src/view.ts`、`src/topbar.ts`、`src/neo.ts`、`src/neo.css`。
