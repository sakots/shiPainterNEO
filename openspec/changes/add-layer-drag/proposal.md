## Why

Java 版では、レイヤーウインドウの名前をドラッグして、レイヤーの並びを変えたり 2 枚を結合したりできる。こちらには無い。

## What Changes

- 名前をドラッグして別のレイヤーの行で離すと、「移動」「結合」の一覧を開く。
- 「移動」はその位置へ並びを変え、「結合」は 2 枚を離した行のレイヤーにまとめる。どちらも取り消せる。

## Capabilities

### Modified Capabilities

- `layer-window`: 名前のドラッグを加える。

## Impact

`src/layer.ts`、`src/painter.ts`、`src/neo.css`、関連するテストと資料。
