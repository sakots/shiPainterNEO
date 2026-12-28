# Proposal

## Why

描画画面の背景が無地で、PaintBBS NEO や Java 版と見た目が違う。左下のバージョンの文字も小さくて読みにくい。

## What Changes

- 描画画面の背景に、`color_bk2` の色の格子を描く。
- 左下のアプリ名とバージョンを大きくし、枠と地の色を付ける。

## Capabilities

### Modified Capabilities

- `applet-boot`: 背景の格子と、アプリ名とバージョンの見せ方。

## Impact

`src/container.ts`、`src/neo.css`、設置の資料。
