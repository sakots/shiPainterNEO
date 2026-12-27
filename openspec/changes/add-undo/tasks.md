# Tasks

## 1. 取り消しとやり直し

- [x] 1.1 spec の各シナリオに対応するテストを `test/undo.test.ts` に書き、`pnpm test` で失敗することを確認する
- [x] 1.2 `src/history.ts` と `src/topbar.ts` を作り、`src/painter.ts`・`src/layer.ts` から操作を記録し、`src/toolbar.ts`・`src/neo.ts` で記録を渡して、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [x] 1.3 `src/neo.css` に上端のバーの見た目とウインドウの位置を追加し、`pnpm build` 後に `test/index.html` をブラウザで開いて、ボタン・キーボード・レイヤーの操作の取り消しを確認する
- [x] 1.4 README の使い方と更新履歴、changelog に取り消しを追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec/specs/undo/spec.md` の Purpose を書いて `openspec validate --specs --strict` が通ることを確認する。
