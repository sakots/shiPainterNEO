# Tasks

## 1. サイズの行

- [ ] 1.1 spec の各シナリオに対応するテストを `test/size.test.ts` に書き、`pnpm test` で失敗することを確認する
- [ ] 1.2 `src/size.ts` を作り、`src/toolbar.ts` でサイズの行を置いてツールごとのサイズ・最大値と矢印の色を連動させ、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [ ] 1.3 `src/neo.css` にサイズの行の見た目を追加し、`pnpm build` 後に `test/index.html` をブラウザで開いて、位置・ドラッグ・ボタン・ツールとの連動を確認する
- [x] 1.4 README の使い方と更新履歴、changelog にサイズの行を追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec/specs/size/spec.md` の Purpose を書いて `openspec validate --specs --strict` が通ることを確認する。
