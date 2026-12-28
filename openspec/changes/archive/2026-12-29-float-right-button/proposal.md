# Proposal

## Why

「右」ボタンは上端のバーの右端にあり、スマートフォンでは横に送らないと見えない。また、「右」の後に指が少しずれるとページのスクロールとみなされ、何も起きないまま「右」が解除される。

## What Changes

- 「右」ボタンを、見えている画面の右端に浮かべ、上下に動かせるようにする。
- パレットとレイヤーの行で指がずれても右クリックの動作をし、操作が中断されたときは「右」を解除しない。

## Capabilities

### Modified Capabilities

- `toolbar`: 「右」ボタンの位置と、中断されたときの扱い。

## Impact

`src/right-button.ts`、`src/topbar.ts`、`src/neo.ts`、`src/neo.css`、使い方と設置の資料。
