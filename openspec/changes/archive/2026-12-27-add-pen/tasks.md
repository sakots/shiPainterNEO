# Tasks

## 1. ペン

- [x] 1.1 spec の各シナリオに対応するテストを `test/pen.test.ts` に書き、`pnpm test` で失敗することを確認する
- [x] 1.2 `src/pen-masks.ts` に重みの表を置き、`src/pen.ts` を作って `src/painter.ts` に登録し、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [x] 1.3 `pnpm build` 後に、Java 版と同じ操作で描いて測定値と比べる
- [x] 1.4 README の使い方と更新履歴、changelog にペンを追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec validate --specs --strict` が通ることを確認する。
