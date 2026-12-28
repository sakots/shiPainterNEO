## MODIFIED Requirements

### Requirement: キャンバスの生成
システムは、`image_width` × `image_height`（どちらも未指定なら 300）の大きさのキャンバスを、拡大・縮小と表示位置の移動ができる枠に入れて等倍で表示しなければならない（SHALL）。キャンバスは `image_bkcolor`（未指定なら `#ffffff`）で塗りつぶさなければならない（SHALL）。

#### Scenario: 指定サイズのキャンバス
- **WHEN** `image_width` が `400`、`image_height` が `250` で起動する
- **THEN** 幅 400、高さ 250 のキャンバスが表示される

#### Scenario: 既定のキャンバス
- **WHEN** `image_width`、`image_height`、`image_bkcolor` を指定せずに起動する
- **THEN** 白で塗られた 300×300 のキャンバスが表示される
