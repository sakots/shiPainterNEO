# Tasks

## 1. 焼込

- [ ] 1.1 spec の各シナリオに対応するテストを `test/burn.test.ts` に書き、`pnpm test` で失敗することを確認する
- [ ] 1.2 `src/dodge.ts` を覆焼と焼込で共通にし、`src/painter.ts` に登録して、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [ ] 1.3 Java 版と同じ操作で描いて、線の暗さを比べる
- [ ] 1.4 README・changelog の更新履歴と、`docs/` の使い方・構成・Java版との違いに焼込を追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec validate --specs --strict` が通ることを確認する。
