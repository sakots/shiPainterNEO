# Design

## Context

パレット（`palette`）は現在の色を内部に持ち、外からは見えない。スライダーの見た目と操作は、Java 版を CheerpJ 上で動かして観察した結果に合わせる（クラスファイルの逆コンパイルはしない）。観察した主な挙動:

- 各行は「左端のボタン・地・右端のボタン」。地の幅はおよそ 51px で、押した位置 1px あたり 5 ずつ値が変わる（左端 0、右端 255）。
- 押したまま動かすと、スライダーの外（上下）に出ても横の位置に追従する。
- 端のボタンは押すたびに 1 だけ変わる。押し続けても連続しない。ホイールでは変わらない。
- 塗りの色は R `#fa9696`、G `#82f238`、B `#8080ff`、A `#c0c0c0`、地は `#ddddff`、端のボタンは `tool_color_button2` の色。
- パレットで色を選ぶと R・G・B が変わる。色を選んだあと B を変えると、選ばれているパレットの色も同じ色に変わる。
- A はツールを替えると変わり、戻すと元の値に戻る。R・G・B はツールに関係ない。
- 右クリックで R・G・B が H・S・B 表示に切り替わる。操作したスライダーには赤枠が付き、パレットを押すと消える。どちらも今回は扱わない。

## Goals / Non-Goals

**Goals:**

- spec の挙動を DOM とポインタイベントだけで実現する。

**Non-Goals:**

- HSB 表示、操作中の赤枠、現在の色と不透明度の外部への公開（描画機能の変更で扱う）。

## Decisions

- **スライダー部品**: `src/slider.ts` の `createSlider(name, fillColor, config, onChange)` が 1 行分の要素と `setValue(value)` を返す。押した位置から値を求め、`setPointerCapture` で外に出ても `pointermove` を受ける。値は地の要素の `getBoundingClientRect()` に対する割合 × 255 を四捨五入し、0〜255 に収める。`onChange` は利用者の操作で値が変わったときだけ呼ぶ。
- **パレットとの連動**: `createPalette(config, onSelect)` は要素と `setCurrent(color)` を返すように変える。クリックで色を選んだら `onSelect(color)` を呼び、`setCurrent` は現在の色と選択中の色を変える。
- **調停役**: `createToolbar` が R・G・B の値から `#rrggbb` を作って `setCurrent` に渡し、`onSelect` の色を R・G・B に分けて `setValue` する。A はツール定義に `alpha` を持たせ、`render()` で選択中のツールの値を表示し、変更時はそのツールに書き込む。
- **見た目**: 塗りは地の要素の `linear-gradient` で値の割合まで塗る。地の色は `tool_color_bar`（既定 `#ddddff`）。

## Risks / Trade-offs

- [Java 版との 1px 単位の値のずれ] → 地の幅が違えば 1px あたりの変化量も違うため、比例関係だけを合わせる。
