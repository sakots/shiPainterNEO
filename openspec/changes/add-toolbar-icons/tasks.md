# Tasks

## 1. ボタンの画像

- [ ] 1.1 spec のシナリオに対応するテストを `test/toolbar.test.ts` に追加し、`pnpm test` で失敗することを確認する
- [ ] 1.2 `src/icons.ts` に 19 ツールと 9 描画方法の SVG を作り、`src/toolbar.ts` でボタンと一覧に表示して、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [ ] 1.3 `src/neo.css` で画像をラベルの右上に配置し、`pnpm build` 後に `test/index.html` をブラウザで開いて全ツール・全描画方法の画像を目視で確認する
- [x] 1.4 README と changelog の更新履歴に追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec/specs/toolbar/spec.md` に反映されていることを確認する。
