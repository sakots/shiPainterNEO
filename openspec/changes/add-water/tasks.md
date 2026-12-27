# Tasks

## 1. 水彩

- [ ] 1.1 spec の各シナリオに対応するテストを `test/water.test.ts` に書き、`test/drawing.test.ts` の「他のツールでは描かない」を覆焼に変えて、`pnpm test` で失敗することを確認する
- [ ] 1.2 `src/painter.ts` でツールごとの描き方を分け、neo の規則で水彩を実装して、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [ ] 1.3 `pnpm build` 後に `test/index.html` をブラウザで開いて水彩で描き、取り消せることを確認する
- [x] 1.4 README の使い方と更新履歴、changelog に水彩を追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec validate --specs --strict` が通ることを確認する。
