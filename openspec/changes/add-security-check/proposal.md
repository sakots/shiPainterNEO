# Proposal

## Why

試し描きや荒らしの投稿を減らすため、PaintBBS と neo には、手数や時間が足りない投稿を断る設定がある。ShiPainterNEO では効かない。

## What Changes

- `neo_emulate_security_error` が `true` のとき、`security_click`・`security_timer` に足りない投稿を送らず、`security_url` に移る。
- 移る前に絵を自動保存し、戻って続きから描けるようにする。
- 手数と時間を描きかけの保存に含め、開き直しても引き継ぐ。

## Capabilities

### Modified Capabilities

- `upload`: 手数と時間の確認。

## Impact

起動パラメータが 4 つ増える。`neo_emulate_security_error` を指定しなければ、今までと同じ。
