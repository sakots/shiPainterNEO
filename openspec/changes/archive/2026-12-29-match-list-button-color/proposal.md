# Proposal

## Why

PaintBBS NEO 用のテーマでは `tool_color_button2` が `tool_color_button` より暗いことが多い（noReita の 18 種類のテーマはすべてそう）。描画方法とマスクのボタンや一覧だけが暗くなり、選択済みに見える。

## What Changes

- 掲示板の CSS で配色するとき、`tool_color_button2` にも `tool_color_button` のクラスの色を使う。

## Capabilities

### Modified Capabilities

- `applet-boot`: CSS での配色。

## Impact

描画方法とマスクのボタン・一覧、スライダーとサイズの端のボタン。起動パラメータでの指定と、既定の配色は変わらない。
