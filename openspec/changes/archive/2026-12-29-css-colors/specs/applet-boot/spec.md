## ADDED Requirements

### Requirement: CSSでの配色
システムは、`color_bk`・`color_bk2`・`color_bar` と、`tool_color_`・`window_color_` で始まる色の起動パラメータが無いとき、`.NEO` の中の同じ名前のクラスに CSS で指定された `color` を、その値として使わなければならない（SHALL）。起動パラメータがあれば、そちらを優先しなければならない（SHALL）。どちらも無ければ、既定値を使わなければならない（SHALL）。

#### Scenario: テーマのCSSで色を変える
- **WHEN** ページの CSS に `.NEO .color_bk { color: #999; }` があり、`color_bk` を指定せずに起動する
- **THEN** 描画画面の背景色は `#999999` になる

#### Scenario: 起動パラメータを優先する
- **WHEN** 同じ CSS で、`color_bk` に `#112233` を指定して起動する
- **THEN** 描画画面の背景色は `#112233` になる

### Requirement: ウインドウの色を補う
システムは、`window_color_` で始まる色が起動パラメータにも CSS にも無いとき、PaintBBS NEO 用の CSS の色で補わなければならない（SHALL）。`window_color_bk` は `color_icon`、`window_color_text` と `window_color_bar_text` は `color_text`、`window_color_bar` は `color_bar`、`window_color_frame` は `tool_color_frame` を使わなければならない（SHALL）。

#### Scenario: PaintBBS NEO 用のテーマ
- **WHEN** ページの CSS に `.NEO .color_icon { color: #333; }` だけがある状態で起動する
- **THEN** ウインドウと上端のバーの背景色は `#333333`、ほかの色は既定値になる
