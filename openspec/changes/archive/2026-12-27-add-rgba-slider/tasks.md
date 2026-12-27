# Tasks

## 1. RGBA スライダー

- [x] 1.1 spec の各シナリオに対応するテストを `test/slider.test.ts` に書き、`pnpm test` で失敗することを確認する
- [x] 1.2 `src/slider.ts` を作り、`src/palette.ts` に現在の色の設定と選択の通知を加え、`src/toolbar.ts` でスライダーを置いて色とツールごとの不透明度を連動させ、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [x] 1.3 `src/neo.css` にスライダーの見た目を追加し、`pnpm build` 後に `test/index.html` をブラウザで開いて、位置・ドラッグ・端のボタン・パレットとツールとの連動を確認する
- [x] 1.4 README の使い方と更新履歴、changelog に RGBA スライダーを追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec/specs/rgba-slider/spec.md` の Purpose を書いて `openspec validate --specs --strict` が通ることを確認する。
