# upload Specification

## Purpose
Java 版しぃペインターの「Upload」と neo と同じ送信の API・起動パラメータで、描いた絵を掲示板に投稿する。

## Requirements

### Requirement: 投稿の確認
システムは、上端のバーの「投稿」が押されたら、「絵を投稿しますか？」と確認し、了承されたときだけ送らなければならない（SHALL）。ページに `paintBBSCallback` があれば先に `"check"` で呼び、`false`・`"false"`・`0`・`"0"` が返ったら送ってはならず（SHALL NOT）、`true`・`"true"`・`1`・`"1"` が返ったら確認を出さずに送らなければならない（SHALL）。送信中は「投稿」を押せないようにしなければならない（SHALL）。

#### Scenario: 確認を断る
- **WHEN** 「投稿」を押し、確認を断る
- **THEN** 何も送られない

#### Scenario: コールバックで確認を省く
- **WHEN** `paintBBSCallback("check")` が `"true"` を返すページで「投稿」を押す
- **THEN** 確認を出さずに送る

### Requirement: 送信の形式
システムは、表示中の絵（背景色の上に表示中のレイヤーを重ねた画像）を PNG にし、`url_save` にページの URL を基準として POST しなければならない（SHALL）。本体は、識別文字（`header_magic`、既定は `S`）、拡張ヘッダのバイト数（10 進 8 桁、0 埋め）、拡張ヘッダ、PNG のバイト数（8 桁）、`\r\n`、PNG の順でなければならない（SHALL）。`neo_send_with_formdata` が `true` なら、代わりに `header` と `picture`（PNG）を持つ FormData を送らなければならない（SHALL）。どちらも `X-Requested-With: PaintBBS` を付けなければならない（SHALL）。

#### Scenario: 既定の形式
- **WHEN** `send_header` が `foo=1&bar=2` で、300×300 の絵を投稿する
- **THEN** 本体は `S00000011foo=1&bar=2`、PNG のバイト数 8 桁、`\r\n`、300×300 の PNG の順になる

#### Scenario: FormData
- **WHEN** `neo_send_with_formdata` が `true` で投稿する
- **THEN** FormData の `header` に拡張ヘッダ、`picture` に PNG が入る

### Requirement: 拡張ヘッダ
システムは、拡張ヘッダを、`paintBBSCallback("header")` が空でない文字列を返せばその文字列、そうでなければ `send_header`（無ければ空）としなければならない（SHALL）。`send_header_image_type` が `true` なら、その前に `image_type=png&` を付けなければならない（SHALL）。

`send_header_count` と `send_header_timer` がそれぞれ `true` の場合に限り、システムは投稿の確認を通過した時点の手数を `count=<手数>&`、経過時間を `timer=<ミリ秒>&` として、拡張ヘッダの先頭に `timer`、`count`、`image_type` の順で付けなければならない（SHALL）。手数と時間は投稿制限と同じ数え方とし、既定の投稿形式と FormData の両方で同じ拡張ヘッダを使わなければならない（SHALL）。

#### Scenario: 画像の種類
- **WHEN** `send_header_image_type` が `true`、`send_header` が `a=1` で投稿する
- **THEN** 拡張ヘッダは `image_type=png&a=1` になる

#### Scenario: 手数と時間を付ける
- **WHEN** 両方のフラグと画像の種類のフラグが `true` で、確認を通過した時点で手数が 2 回、経過時間が 3391 ミリ秒、コールバックが `a=1` を返す
- **THEN** 拡張ヘッダは `timer=3391&count=2&image_type=png&a=1` になる

#### Scenario: 手数だけを付ける
- **WHEN** `send_header_count` だけが `true` で、投稿時の手数が 0 回で、拡張ヘッダに追加する文字列が他にない
- **THEN** 拡張ヘッダは `count=0&` になり、`timer` は含まれない

### Requirement: 応答の扱い
システムは、応答のどこかの行頭が `error` とその改行なら、その後ろの文字を表示し、描画画面に残って「投稿」を押せるように戻さなければならない（SHALL）。`neo_validate_exact_ok_text_in_response` が `true` で応答が `ok` でないとき、HTTP のエラー、通信の失敗のときは、「投稿に失敗しました」と表示して同じく戻さなければならない（SHALL）。それ以外は、`Neo.handleExit` が関数ならそれを呼び、そうでなければ応答が `URL:` で始まればその後ろ、始まらなければ `url_exit`（無ければ `finish.cgi`）へ、ページの URL を基準に移らなければならない（SHALL）。

#### Scenario: 成功
- **WHEN** `url_exit` が `exit.html` で、応答が `ok`
- **THEN** `exit.html` に移る

#### Scenario: 応答で移動先を指定する
- **WHEN** 応答が `URL:done.html?x=1`
- **THEN** `done.html?x=1` に移る

#### Scenario: エラー
- **WHEN** 応答が `error\nだめです`
- **THEN** 「だめです」と表示され、描画画面に残り、また「投稿」を押せる

### Requirement: レイヤーのファイルの送信
システムは、`thumbnail_type` が `animation` なら、全レイヤーの絵・名前・不透明度・合成方法・並び順と選択中のレイヤーを収めた npch ファイルを PNG と一緒に送らなければならない（SHALL）。FormData では `pch` に入れ、既定の形式では PNG の後ろにバイト数（10 進 8 桁、0 埋め）とファイルを続けなければならない（SHALL）。指定が無ければ送ってはならない（SHALL NOT）。

#### Scenario: FormData で送る
- **WHEN** `thumbnail_type` が `animation`、`neo_send_with_formdata` が `true` で投稿する
- **THEN** FormData の `picture` に PNG、`pch` に npch が入る

#### Scenario: 指定が無い
- **WHEN** `thumbnail_type` を指定せずに投稿する
- **THEN** 送る内容に npch は含まれない

### Requirement: レイヤーを保存できないときの確認
システムは、拡張ヘッダ・PNG・npch の合計が `neo_max_pch`（MB。無いか 0 以下なら無制限）を超えるとき、手順を除けば収まるなら、動画を保存できないことを示して確認し、了承されたら手順を除いて送らなければならない（SHALL）。それでも収まらないか npch を作れないときは、レイヤーを保存できないことを示して確認し、了承されたら npch を除いて送らなければならない（SHALL）。断られたら送ってはならない（SHALL NOT）。

#### Scenario: 手順だけが大きい
- **WHEN** 手順を含むと上限を超え、除くと収まり、確認を了承する
- **THEN** レイヤーだけの npch と PNG が送られる

#### Scenario: 上限を超える
- **WHEN** 手順を除いても `neo_max_pch` を超え、確認を断る
- **THEN** 何も送られず、また「投稿」を押せる

### Requirement: 手数と時間の確認
システムは、`neo_emulate_security_error` が `true` で `security_url` があるとき、投稿の確認が了承された時点で、描いた操作の回数が `security_click` より少ないか、描画画面を開いてからの秒数が `security_timer` より短ければ、絵を送らず、自動保存してから `security_url` へページの URL を基準に移らなければならない（SHALL）。回数には取り消した操作を含め、続きから描く絵の前回までの操作を含めてはならない（SHALL NOT）。描きかけの絵を復元したときは、保存したときまでの回数と秒数を引き継がなければならない（SHALL）。

#### Scenario: 手数が足りない
- **WHEN** `security_click` が `2`、`security_url` が `short.html` で、線を 1 本引いて投稿する
- **THEN** 何も送られず、`short.html` に移る

#### Scenario: 手数に達している
- **WHEN** 同じ設定で、線を 2 本引いて 1 本取り消し、投稿する
- **THEN** 絵が送られる

#### Scenario: 時間が足りない
- **WHEN** `security_timer` が `60` で、開いてから 59 秒後に投稿する
- **THEN** 何も送られず、`security_url` に移る

#### Scenario: 断られた絵の続き
- **WHEN** 手数が足りずに断られ、開き直して続きから描き、合わせて `security_click` の回数になってから投稿する
- **THEN** 絵が送られる

#### Scenario: 指定が無い
- **WHEN** `neo_emulate_security_error` を指定せず、手数の足りない絵を投稿する
- **THEN** 絵が送られる
