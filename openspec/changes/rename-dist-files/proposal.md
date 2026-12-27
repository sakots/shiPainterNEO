# Proposal

## Why

AGENTS.md で、ビルド成果物を `dist/s-neo.js` と `dist/s-neo.css` にすると決めた。neo 本体の `neo.js` / `neo.css` と同じページや同じディレクトリに置いても名前がぶつからないようにする。

## What Changes

- **BREAKING** ビルド成果物を `dist/neo.js` / `dist/neo.css` から `dist/s-neo.js` / `dist/s-neo.css` に変更する。
- README と動作確認用ページの読み込み記述を新しいファイル名にそろえる。

## Capabilities

### New Capabilities

なし

### Modified Capabilities

- `applet-boot`: グローバル API を公開するスクリプトのファイル名を `s-neo.js` にする

## Impact

- `package.json` の `build` スクリプト、`README.md`、`test/index.html`
- 掲示板側の HTML は `s-neo.js` / `s-neo.css` を読み込むよう記述する
