# Proposal

## Why

手書きで描けるツールが増えたが、ツールバーで「覆焼」を選んでも何も起きない。Java 版の覆い焼きを測って、同じ規則で明るくできるようにする。

## What Changes

- ツールが「覆焼」で描画方法が「手書」のとき、なぞった所を明るくする。
- 筆の形はエアブラシと同じ表を使い、画素の R・G・B に「1 + 重み × 0.74 ÷ 3 × A ÷ 255」を掛ける。打つ間隔はサイズごとに Java 版を測った表にする。
- 対象外: マスク、手書以外の描画方法、焼込など他のツール。

## Capabilities

### New Capabilities

なし

### Modified Capabilities

- `drawing`: 覆焼で描く要件を追加し、描けるツールに覆焼を加える

## Impact

- 新規: `src/dodge.ts`、`test/dodge.test.ts`
- 変更: `src/painter.ts`、`src/airbrush.ts`（重みに掛ける係数を共有する）
- 依存の追加なし
