# Tasks

## 1. ぼかし

- [x] 1.1 spec の各シナリオに対応するテストを `test/blur.test.ts` に書き、ツール名の変更をテストに反映して、`pnpm test` で失敗することを確認する
- [x] 1.2 ツール名を「ぼかし」にし、`src/blur.ts` を作って `src/painter.ts` に登録し、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [x] 1.3 Java 版と同じ操作で描いて比べる
- [x] 1.4 README・changelog の更新履歴と、`docs/` の使い方・構成・Java版との違いにぼかしを追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec validate --specs --strict` が通ることを確認する。
