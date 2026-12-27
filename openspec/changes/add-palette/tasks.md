# Tasks

## 1. パレット

- [ ] 1.1 spec の各シナリオに対応するテストを `test/palette.test.ts` に書き、`pnpm test` で失敗することを確認する
- [ ] 1.2 `src/palette.ts` に既定色・`color_N` の読み込み・選択・登録・初期化を実装し、`createToolbar` からマスクボタンの下に置いて、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [ ] 1.3 `src/neo.css` にパレットの配置を追加し、`pnpm build` 後に `test/index.html` をブラウザで開いて、選択・登録・初期化ができることを確認する
- [x] 1.4 README の使い方と更新履歴、changelog にパレットを追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec/specs/palette/spec.md` が作られていることを確認する。
