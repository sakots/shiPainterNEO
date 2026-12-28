## Context

PaintBBS NEO はスタイルシートの規則を文字列として走査するため、別オリジンの CSS、`var()`、無効にしたスタイルシートを正しく扱えない。

## Goals / Non-Goals

起動した後にテーマを切り替えたときの追従と、パレットの色の指定はしない。

## Decisions

- `.NEO` の中に各クラスの要素を一時的に置き、計算後の `color` を読む。目印の色を親に付け、同じままなら指定なしとみなす。
- 優先順位は、起動パラメータ、同じ名前のクラス、補う色のクラス、既定値の順とする。
- 補う色は、ウインドウの地に `color_icon`、文字に `color_text`、タイトルに `color_bar` と `color_text`、枠に `tool_color_frame` を使う。どれも PaintBBS NEO で同じ役割か、隣り合って使われる組。

## Risks / Trade-offs

- 起動時に CSS が読み込まれていなければ既定値になる。PaintBBS NEO と同じ。
