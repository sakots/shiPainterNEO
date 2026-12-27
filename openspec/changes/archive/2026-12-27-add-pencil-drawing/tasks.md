# Tasks

## 1. 鉛筆の手書き

- [x] 1.1 spec の各シナリオに対応するテストを `test/drawing.test.ts` に書き、`pnpm test` で失敗することを確認する
- [x] 1.2 `src/pencil-shapes.ts` に観察した点の形の表を置き、`src/painter.ts` に描画と表示を実装し、`src/toolbar.ts`・`src/layer.ts`・`src/neo.ts` から状態を渡して、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [x] 1.3 `pnpm build` 後に `test/index.html` をブラウザで開いて、Java 版と同じ線・点・重なり・レイヤーの表示になることを確認する
- [x] 1.4 README の使い方と更新履歴、changelog に描画を追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec/specs/drawing/spec.md` の Purpose を書いて `openspec validate --specs --strict` が通ることを確認する。
