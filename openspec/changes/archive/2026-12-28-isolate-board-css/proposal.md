# Proposal

## Why

テスト掲示板で、テーマのCSSが描画画面の中にも効き、上端のバーのボタンが青くなって中央に寄り、ツールバーの文字も中央寄せになった。掲示板のテーマで見た目が変わらないようにする。

## What Changes

- 文字の書式・寄せ方と箱の大きさの数え方を、描画画面の中で決め直す。
- ボタン・入力欄の色を、掲示板の `!important` より優先する。

## Capabilities

### Modified Capabilities

- `applet-boot`: 掲示板のCSSに左右されない表示。

## Impact

`src/neo.css` のみ。API・操作・描画結果は変わらない。
