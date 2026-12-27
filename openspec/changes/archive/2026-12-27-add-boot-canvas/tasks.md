# Tasks

## 1. 基盤

- [x] 1.1 `package.json`（scripts: `build` / `test` / `typecheck`）、`tsconfig.json`、`vitest.config.ts`、`.gitignore` を作成し、`pnpm install` が成功することを確認する
- [x] 1.2 `src/neo.css` を作成し、`pnpm build` で `dist/neo.js` と `dist/neo.css` が生成されることを確認する

## 2. 起動処理

- [x] 2.1 spec の各シナリオに対応するテストを `test/` に書き、`pnpm test` で失敗することを確認する
- [x] 2.2 起動対象の検出、パラメータの読み込みと正規化、アプレットサイズを実装し、該当テストが通ることを確認する
- [x] 2.3 描画画面とキャンバスの生成、起動対象の置き換え、開始通知、グローバル公開を実装し、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [x] 2.4 `test/index.html` を作成し、ブラウザで背景色 `color_bk` の描画画面の中央に白いキャンバスが表示されることを確認する
- [x] 2.5 README の「技術とか」「使い方」に、ビルド方法と組み込み方法を記載する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec/specs/applet-boot/spec.md` に反映されていることを確認する。
