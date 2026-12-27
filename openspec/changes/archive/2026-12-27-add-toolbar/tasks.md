# Tasks

## 1. ツールバー

- [x] 1.1 spec の各シナリオに対応するテストを `test/toolbar.test.ts` に書き、`pnpm test` で失敗することを確認する
- [x] 1.2 `src/toolbar.ts` にツール定義・状態・DOM 生成を実装し、`createContainer` が描画画面を返すようにして `Neo.start()` からツールバーを置き、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [x] 1.3 `src/neo.css` にツールバーの配置と配色を追加し、`pnpm build` 後に `test/index.html` をブラウザで開いて、ツール切り替え・一覧からの選択・ドラッグ移動ができることを確認する
- [x] 1.4 README の使い方と更新履歴、changelog にツールバーを追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec/specs/toolbar/spec.md` が作られていることを確認する。
