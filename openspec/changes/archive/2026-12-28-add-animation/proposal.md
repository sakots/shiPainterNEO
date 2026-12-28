# Proposal

## Why

描いた手順が残らないので、PaintBBS NEO のように描く様子を動画として見られない。

## What Changes

- 描いた手順を記録し、投稿時の npch にレイヤーと一緒に収める。手順は続きから描いても引き継ぐ。
- `name="pch"` の要素に、npch の手順を再生する画面を表示する。
- `neo_record_steps` に `false` を指定すると、今までどおりレイヤーだけを収める。

## Capabilities

### New Capabilities

- `animation`: 描いた手順の記録と再生。

### Modified Capabilities

- `upload`: 大きすぎるときに手順だけを省く確認。
- `applet-boot`: 再生画面の起動対象。

## Impact

描画・レイヤー・取り消し、npch の形式、起動、掲示板への組み込み資料。npch はまだ公開していないので、形式の互換は考えない。
