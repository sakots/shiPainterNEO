## Why

Java 版のツールバーには「Color」ボタンがあり、色相の帯と彩度・明度の四角で色を選べる。こちらには無い。

## What Changes

- ツールバーの消し系ボタンの下に「カラー」ボタンを置く。
- 押すとカラーウインドウを開き、四角と帯で現在の色を選べるようにする。選んだ色と選ぶ直前の色を枠に表示する。

## Capabilities

### New Capabilities

- `color-window`: カラーウインドウの表示と、色の選び方。

### Modified Capabilities

- `toolbar`: 「カラー」ボタンを加える。

## Impact

`src/toolbar.ts`、新しい `src/color-window.ts`、`src/icons.ts`、`src/neo.css`、関連するテストと資料。
