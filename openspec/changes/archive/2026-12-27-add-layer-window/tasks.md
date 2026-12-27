# Tasks

## 1. レイヤーウインドウ

- [x] 1.1 spec の各シナリオに対応するテストを `test/layer-window.test.ts` に書き、`test/layer.test.ts` を変更後の `layer-row` に合わせ、`pnpm test` で失敗することを確認する
- [x] 1.2 `src/window.ts` を作ってツールバーを移し、`src/layer.ts` でレイヤーの状態を行とウインドウで共有して、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [x] 1.3 `src/neo.css` にウインドウの見た目を追加し、`pnpm build` 後に `test/index.html` をブラウザで開いて、開閉・移動・選択・不透明度・表示の操作を確認する
- [x] 1.4 README の使い方と更新履歴、changelog にレイヤーウインドウを追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec/specs/layer-window/spec.md` の Purpose を書いて `openspec validate --specs --strict` が通ることを確認する。
