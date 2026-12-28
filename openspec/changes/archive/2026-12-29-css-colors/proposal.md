# Proposal

## Why

PaintBBS NEO は `.NEO .color_bk { color: #999; }` のような掲示板の CSS で配色を変えられ、テーマごとに用意されている。ShiPainterNEO は起動パラメータでしか変えられず、テーマの中で浮く。

## What Changes

- 起動パラメータに無い色を、PaintBBS NEO と同じ書き方の CSS から読む。
- PaintBBS NEO に無いウインドウの色は、同じ名前のクラスで指定でき、無ければ近い役割の色で補う。

## Capabilities

### Modified Capabilities

- `applet-boot`: CSS からの配色の読み込み。

## Impact

`src/css-colors.ts`（新規）、`src/neo.ts`、設置の資料。
