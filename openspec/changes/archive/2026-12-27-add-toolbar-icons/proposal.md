# Proposal

## Why

ツールバーのボタンが文字だけで、Java 版しぃペインターのように絵でツールや描画方法を見分けられない。Java 版のアイコン画像はリソースの流用が禁止されているため、似た意匠の画像を自作して表示する。

## What Changes

- ツールボタン（19 ツール）に、ツールを表す画像をラベルの右上に表示する。
- 描画方法ボタンと描画方法の一覧（9 種類）にも画像を表示する。描画方法なしのツールでは画像も出さない。
- 画像はすべて自作の SVG とし、Java 版の画像ファイルは使わない。

## Capabilities

### New Capabilities

なし

### Modified Capabilities

- `toolbar`: ボタンにツール・描画方法の画像を表示する要件を追加

## Impact

- 新規: `src/icons.ts`
- 変更: `src/toolbar.ts`、`src/neo.css`、`test/toolbar.test.ts`
