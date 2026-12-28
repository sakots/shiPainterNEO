# Proposal

## Why

キャンバスを右クリックすると、鉛筆などで描いてしまう。Java 版では、押した所の色を拾う。

## What Changes

- キャンバスの右ボタンで、見えている色を現在の色にする。
- 左ボタン以外では描かない。

## Capabilities

### Modified Capabilities

- `drawing`: 右ボタンで色を拾う。

## Impact

`src/painter.ts`、`src/toolbar.ts`、`src/palette.ts`。
