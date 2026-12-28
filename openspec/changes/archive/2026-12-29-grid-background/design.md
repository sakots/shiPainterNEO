## Context

PaintBBS NEO は 16 ドット間隔・1 ドットの線の格子を描き、色を `color_bk2`（既定 `#bbbbff`）で決める。

## Goals / Non-Goals

再生画面の背景は変えない。

## Decisions

- 格子は CSS のグラデーションで描き、間隔と太さ、既定の色を PaintBBS NEO に合わせる。
- アプリ名とバージョンは 13px にし、ウインドウと同じ地の色・文字の色の箱に入れて、格子と重ならないようにする。

## Risks / Trade-offs

- 箱はキャンバスの枠より後ろにあり、広げたときは隠れる。これまでと同じ。
