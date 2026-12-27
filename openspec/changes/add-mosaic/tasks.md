# Tasks

## 1. ﾓｻﾞｲｸ

- [x] 1.1 spec の各シナリオに対応するテストを `test/mosaic.test.ts` に書き、`pnpm test` で失敗することを確認する
- [x] 1.2 `src/pencil.ts` の形と線の通り方を共通にし、`src/mosaic.ts` を作って `src/painter.ts` に登録し、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [x] 1.3 `pnpm build` 後に、Java 版と同じ操作でかけて範囲とブロックを比べる
- [x] 1.4 README・changelog の更新履歴と、`docs/` の使い方・構成にﾓｻﾞｲｸを追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec validate --specs --strict` が通ることを確認する。
