# Proposal

## Why

細かい所を大きくして描けず、描画画面より大きいキャンバスは端が隠れて描けない。

## What Changes

- キャンバスを枠に入れ、「＋」「−」で拡大・縮小できるようにする。
- 枠に収まらないとき、スクロールバーで表示位置を動かせるようにする。
- 枠はツールバーと上端のバーを避けて置く。

## Capabilities

### New Capabilities

- `view`: キャンバスの倍率と表示位置。

### Modified Capabilities

- `applet-boot`: キャンバスを枠に入れて置く。

## Impact

`src/view.ts`（新規）、`src/container.ts`、`src/neo.ts`、`src/painter.ts` の座標、`src/text.ts`、`src/neo.css`。
