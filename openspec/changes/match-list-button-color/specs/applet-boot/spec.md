## MODIFIED Requirements

### Requirement: CSSでの配色
システムは、`color_bk`・`color_bk2`・`color_bar` と、`tool_color_`・`window_color_` で始まる色の起動パラメータが無いとき、`.NEO` の中の同じ名前のクラスに CSS で指定された `color` を、その値として使わなければならない（SHALL）。起動パラメータがあれば、そちらを優先しなければならない（SHALL）。どちらも無ければ、既定値を使わなければならない（SHALL）。ただし `tool_color_button2` は、暗い色で選択済みに見えないよう、`tool_color_button` のクラスの色を使わなければならない（SHALL）。

#### Scenario: テーマのCSSで色を変える
- **WHEN** ページの CSS に `.NEO .color_bk { color: #999; }` があり、`color_bk` を指定せずに起動する
- **THEN** 描画画面の背景色は `#999999` になる

#### Scenario: 起動パラメータを優先する
- **WHEN** 同じ CSS で、`color_bk` に `#112233` を指定して起動する
- **THEN** 描画画面の背景色は `#112233` になる

#### Scenario: 一覧が開くボタンの色
- **WHEN** ページの CSS に `.NEO .tool_color_button { color: #778; }` と `.NEO .tool_color_button2 { color: #445; }` がある状態で起動する
- **THEN** 描画方法とマスクのボタンと、その一覧の背景色は、ツールボタンと同じ `#777788` になる
