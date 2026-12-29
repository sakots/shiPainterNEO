## ADDED Requirements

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
