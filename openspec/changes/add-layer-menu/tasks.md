# Tasks

## 1. レイヤーのメニュー

- [x] 1.1 spec の各シナリオに対応するテストを `test/layer-menu.test.ts` に書き、`pnpm test` で失敗することを確認する
- [x] 1.2 `src/layer.ts` でレイヤーを名前・不透明度・合成方法の配列で持ち、メニュー・新規レイヤー・削除を実装し、`src/layer-property.ts` にプロパティのダイアログを作って、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [x] 1.3 `src/neo.css` にメニューとダイアログの見た目を追加し、`pnpm build` 後に `test/index.html` をブラウザで開いて、新規・削除・プロパティを確認する
- [x] 1.4 README の使い方と更新履歴、changelog にメニューを追記する

## Workflow follow-up

- 実装完了後に change を archive し、`openspec/specs/layer-menu/spec.md` の Purpose を書いて `openspec validate --specs --strict` が通ることを確認する。
