## Why

Java 版の上端のバーにある「Fill」ボタンが無い。

## What Changes

- 上端のバーの「戻る」の右に「塗潰し」ボタンを置く。
- 押すと、どのツールでも塗りつぶす状態になり、キャンバスを押すと、つながる範囲を下の色と混ぜずに現在の色とツールの A に置き換える。ツールの切り替えか描画方法の選択で終わる。

## Capabilities

### Modified Capabilities

- `undo`: 上端のバーに「塗潰し」を加える。
- `drawing`: 上端の塗潰しボタンの塗り方を決める。

## Impact

`src/topbar.ts`、`src/toolbar.ts`、`src/painter.ts`、`src/neo.ts`、関連するテストと資料。
