# Proposal

## Why

鉛筆・水彩・エアブラシ・ペンで描けるようになったが、ツールバーで「Ein」を選んでも描けない。Java 版の Ein は、サイズごとに違う絵柄のスタンプを線に沿って押していくツールである。押し方は Java 版を測って合わせ、絵柄は Java 版の画像（`res.zip` の `pm3/`）を使わずに独自に作る。

## What Changes

- ツールが「Ein」で描画方法が「手書」のとき、キャンバスに描けるようにする。
- サイズ 0〜7 ごとに独自の絵柄（雲・点を散らした模様・ぼかした丸・花のような模様を大小 2 つずつ）を持ち、押した位置と、線に沿ってサイズで決まる間隔ごとにスタンプを押す。
- スタンプは下の色を拾わず、現在の色を「絵柄の濃さ × A ÷ 255」の不透明度で重ねる。
- 対象外: マスク、手書以外の描画方法、Java 版と同じ絵柄。

## Capabilities

### New Capabilities

なし

### Modified Capabilities

- `drawing`: Ein で描く要件を追加し、描けるツールに Ein を加える

## Impact

- 新規: `src/ein.ts`、`src/ein-textures.ts`（絵柄）、`test/ein.test.ts`
- 変更: `src/painter.ts`、`src/brush.ts`（エアブラシと共通の重ね方）、`src/airbrush.ts`
- 依存の追加なし
