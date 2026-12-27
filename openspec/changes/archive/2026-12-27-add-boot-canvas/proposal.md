# Proposal

## Why

ShiPainterNEO はまだコードが無く、掲示板の HTML に組み込んでも何も起動しない。描画機能を積み上げる土台として、neo と同じ組み込み方法でページ上にキャンバスを表示できる最初の起動処理が必要。

## What Changes

- `dist/neo.js` / `dist/neo.css` を読み込んだページで、`DOMContentLoaded` 時に描画画面を自動起動する。
- neo と同じく `applet` / `applet-dummy` タグ（`name="paintbbs"`）と `.neo-applet-paintbbs` 要素を起動対象として扱う。
- 起動パラメータを `Neo.params.paintbbs`（`Neo.param` も可）または子要素の `param` タグから読み込む。
- 起動対象をアプレットサイズのコンテナに置き換え、`image_width` × `image_height` のキャンバスを `image_bkcolor` で塗って表示する。
- 起動時に `document.paintbbs` から `Neo` を参照できるようにし、`paintBBSCallback("start")` を呼ぶ。
- グローバル `Neo`（`Neo.version` / `Neo.config` / `Neo.params` / `Neo.init()` / `Neo.start()`）を公開する。
- 動画ビューア（`name="pch"`）、ツール類、描画操作、投稿は対象外。

## Capabilities

### New Capabilities

- `applet-boot`: ページ上の起動対象の検出、起動パラメータの読み込み、描画画面（コンテナとキャンバス）の生成

### Modified Capabilities

なし

## Impact

- 新規: `package.json`、`tsconfig.json`、`src/`、`test/`、ビルド成果物 `dist/neo.js`・`dist/neo.css`
- 依存: TypeScript、esbuild（バンドル）、Vitest・happy-dom（テスト）
- 既存の掲示板 HTML（neo 用の `applet-dummy` 記述や `Neo.params` 記述）をそのまま使える
