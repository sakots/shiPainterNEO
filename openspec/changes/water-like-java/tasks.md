# Tasks

## 1. Java 版の水彩

- [ ] 1.1 spec の各シナリオに対応するよう `test/water.test.ts` を書き直し、`pnpm test` で失敗することを確認する
- [ ] 1.2 `src/water-kernels.ts` に測った重みの表を置き、`src/water.ts` を Java 版の規則に書き直し、`src/painter.ts` でレイヤーの透明な画素を白で作って、`pnpm test` と `pnpm typecheck` が通ることを確認する
- [ ] 1.3 `pnpm build` 後に、Java 版と同じ操作で描いて測定値と比べ、ブラウザで描き心地と速さを確かめる
- [x] 1.4 README と changelog の水彩の記述を Java 版に合わせる

## Workflow follow-up

- 実装完了後に change を archive し、`openspec validate --specs --strict` が通ることを確認する。
