# Tasks

## 1. レイヤーの行

- [ ] 1.1 spec の各シナリオに対応するテストを `test/layer.test.ts` に書き、`pnpm test` で失敗することを確認する
- [ ] 1.2 `src/layer.ts` を作り、`src/toolbar.ts` でサイズの行の下に置いて、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [ ] 1.3 `src/neo.css` にレイヤーの行の見た目を追加し、`pnpm build` 後に `test/index.html` をブラウザで開いて、切り替えと表示・非表示を確認する
- [x] 1.4 README の使い方と更新履歴、changelog にレイヤーの行を追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec/specs/layer-row/spec.md` の Purpose を書いて `openspec validate --specs --strict` が通ることを確認する。
