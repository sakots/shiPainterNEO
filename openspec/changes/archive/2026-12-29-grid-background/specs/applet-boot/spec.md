## ADDED Requirements

### Requirement: 背景の格子
システムは、描画画面の背景色の上に、16 ドット間隔・1 ドットの線の格子を `color_bk2`（未指定なら `#bbbbff`）の色で表示しなければならない（SHALL）。再生画面には表示してはならない（SHALL NOT）。

#### Scenario: 格子の色を指定する
- **WHEN** `color_bk` に `#999999`、`color_bk2` に `#556677` を指定して起動する
- **THEN** 背景は `#999999` の地に `#556677` の格子になる

## MODIFIED Requirements

### Requirement: アプリ名とバージョンの表示
システムは、描画画面の左下に `ShiPainterNEO` と現在のバージョンを表示しなければならない（SHALL）。背景の格子と重ならないよう、枠と、ウインドウと同じ地の色を付けなければならない（SHALL）。α版では、バージョンの `-alpha` を `α`、`-alpha.2` を `α2` のように表示しなければならない（SHALL）。

#### Scenario: α版の表示
- **WHEN** バージョン `1.0.0-alpha` の描画画面が起動する
- **THEN** 左下に `ShiPainterNEO 1.0.0α` が表示される

#### Scenario: 番号付きのα版の表示
- **WHEN** バージョン `1.0.0-alpha.2` の描画画面が起動する
- **THEN** 左下に `ShiPainterNEO 1.0.0α2` が表示される
