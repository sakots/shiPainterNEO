## ADDED Requirements

### Requirement: レイヤーのファイルの送信
システムは、`thumbnail_type` が `animation` なら、全レイヤーの絵・名前・不透明度・合成方法・並び順と選択中のレイヤーを収めた npch ファイルを PNG と一緒に送らなければならない（SHALL）。FormData では `pch` に入れ、既定の形式では PNG の後ろにバイト数（10 進 8 桁、0 埋め）とファイルを続けなければならない（SHALL）。指定が無ければ送ってはならない（SHALL NOT）。

#### Scenario: FormData で送る
- **WHEN** `thumbnail_type` が `animation`、`neo_send_with_formdata` が `true` で投稿する
- **THEN** FormData の `picture` に PNG、`pch` に npch が入る

#### Scenario: 指定が無い
- **WHEN** `thumbnail_type` を指定せずに投稿する
- **THEN** 送る内容に npch は含まれない

### Requirement: レイヤーを保存できないときの確認
システムは、npch を作れないとき、または拡張ヘッダ・PNG・npch の合計が `neo_max_pch`（MB。無いか 0 以下なら無制限）を超えるときは、レイヤーを保存できないことを示して絵だけの投稿を確認し、了承されたときだけ npch を除いて送らなければならない（SHALL）。

#### Scenario: 上限を超える
- **WHEN** 合計が `neo_max_pch` を超え、確認を断る
- **THEN** 何も送られず、また「投稿」を押せる
