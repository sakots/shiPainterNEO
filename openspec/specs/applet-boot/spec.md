# applet-boot Specification

## Purpose
掲示板の HTML に neo と同じ書き方で組み込まれた ShiPainterNEO を検出し、起動パラメータに従って描画画面を表示する。

## Requirements

### Requirement: 起動対象の検出
システムは、文書順で最初に見つかった `name="paintbbs"` の `applet` 要素、`name="paintbbs"` の `applet-dummy` 要素、または `neo-applet-paintbbs` クラスを持つ要素を起動対象としなければならない（SHALL）。無ければ、同じ書き方で名前が `pch` の要素を再生画面の起動対象とし、起動パラメータは `Neo.params` の `pch` から読まなければならない（SHALL）。`Neo.init()` は起動対象が見つかれば `true`、無ければ `false` を返さなければならない（SHALL）。

#### Scenario: applet-dummy タグを検出する
- **WHEN** ページに `<applet-dummy name="paintbbs">` があり `Neo.init()` を呼ぶ
- **THEN** `true` が返る

#### Scenario: クラス指定の要素を検出する
- **WHEN** ページに `<div class="neo-applet-paintbbs">` があり `Neo.init()` を呼ぶ
- **THEN** `true` が返る

#### Scenario: 再生画面
- **WHEN** ページに `<div class="neo-applet-pch">` だけがあり、`Neo.init()` と `Neo.start()` を呼ぶ
- **THEN** その位置に再生画面が表示される

#### Scenario: 起動対象が無い
- **WHEN** ページに起動対象が無い状態で `Neo.init()` を呼ぶ
- **THEN** `false` が返り、ページは変更されない

### Requirement: 起動パラメータの読み込み
システムは、`Neo.params`（未設定なら `Neo.param`）が空でないオブジェクトの場合は、その `paintbbs` プロパティを起動パラメータとして使わなければならない（SHALL）。それ以外の場合は起動対象の子要素の `param` タグの `name` と `value` を使わなければならない（SHALL）。読み込んだパラメータは `Neo.config` に文字列として格納しなければならない（SHALL）。

#### Scenario: param タグから読み込む
- **WHEN** 起動対象に `<param name="image_width" value="400">` があり `Neo.params` が未設定
- **THEN** `Neo.config.image_width` は `"400"` になる

#### Scenario: Neo.params を優先する
- **WHEN** `Neo.params = { paintbbs: { image_width: 200 } }` で、起動対象に `<param name="image_width" value="400">` がある
- **THEN** `Neo.config.image_width` は `"200"` になる

### Requirement: パラメータ値の正規化
システムは、パラメータ値が `#` と 16 進 5 桁の場合は `#0` と残り 5 桁に変換しなければならない（SHALL）。大文字小文字を問わず `true` / `false` の場合は小文字に変換しなければならない（SHALL）。

#### Scenario: 5 桁の色指定
- **WHEN** パラメータ `color_bk` の値が `#12345`
- **THEN** `Neo.config.color_bk` は `#012345` になる

#### Scenario: 真偽値の大文字
- **WHEN** パラメータ `neo_confirm_unload` の値が `TRUE`
- **THEN** `Neo.config.neo_confirm_unload` は `true` になる

### Requirement: アプレットサイズ
システムは、起動対象の `data-width` / `data-height` 属性、無ければ `width` / `height` 属性を、描画画面全体の幅と高さ（px）としなければならない（SHALL）。どちらも無い場合は幅 450、高さ 470 としなければならない（SHALL）。

#### Scenario: 属性からサイズを決める
- **WHEN** 起動対象が `<applet-dummy name="paintbbs" width="520" height="460">`
- **THEN** 描画画面全体の大きさは 520×460px になる

#### Scenario: data 属性を優先する
- **WHEN** 起動対象に `width="520"` と `data-width="600"` がある
- **THEN** 描画画面全体の幅は 600px になる

### Requirement: キャンバスの生成
システムは、`image_width` × `image_height`（どちらも未指定なら 300）の大きさのキャンバスを、拡大・縮小と表示位置の移動ができる枠に入れて等倍で表示しなければならない（SHALL）。キャンバスは `image_bkcolor`（未指定なら `#ffffff`）で塗りつぶさなければならない（SHALL）。

#### Scenario: 指定サイズのキャンバス
- **WHEN** `image_width` が `400`、`image_height` が `250` で起動する
- **THEN** 幅 400、高さ 250 のキャンバスが表示される

#### Scenario: 既定のキャンバス
- **WHEN** `image_width`、`image_height`、`image_bkcolor` を指定せずに起動する
- **THEN** 白で塗られた 300×300 のキャンバスが表示される

### Requirement: 起動対象の置き換え
システムは、`Neo.start()` で起動対象のあった位置に描画画面を挿入し、起動対象を文書から取り除かなければならない（SHALL）。描画画面の背景色は `color_bk`（未指定なら `#ccccff`）でなければならない（SHALL）。

#### Scenario: 起動対象が描画画面に置き換わる
- **WHEN** `Neo.init()` が `true` を返した後に `Neo.start()` を呼ぶ
- **THEN** 起動対象は文書から無くなり、同じ位置に描画画面が表示される

### Requirement: アプリ名とバージョンの表示
システムは、描画画面の左下に、アプリ名（日本語では `しぃペインターNEO`、ほかの言語では `ShiPainterNEO`）と現在のバージョンを表示しなければならない（SHALL）。押されたら `https://oekakibbs.moe` を新しいタブで開き、描いている絵を変えてはならない（SHALL NOT）。背景の格子と重ならないよう、枠と、ウインドウと同じ地の色を付けなければならない（SHALL）。α版とβ版では、バージョンの `-alpha` を `α`、`-alpha.2` を `α2`、`-beta.1` を `β1` のように表示しなければならない（SHALL）。

#### Scenario: α版の表示
- **WHEN** バージョン `1.0.0-alpha` の描画画面が起動する
- **THEN** 左下に `しぃペインターNEO 1.0.0α` が表示される

#### Scenario: 番号付きのα版の表示
- **WHEN** バージョン `1.0.0-alpha.2` の描画画面が起動する
- **THEN** 左下に `しぃペインターNEO 1.0.0α2` が表示される

#### Scenario: β版の表示
- **WHEN** バージョン `1.0.0-beta.1` の描画画面が起動する
- **THEN** 左下に `しぃペインターNEO 1.0.0β1` が表示される

### Requirement: 表示する言語
システムは、描画画面と再生画面の文字・確認・エラーを、起動パラメータ `neo_language`、無ければ起動対象かその外側でいちばん近い `lang` 属性の言語で表示しなければならない（SHALL）。対応する言語は日本語・英語・簡体字中国語・繁体字中国語・韓国語・スペイン語・ポルトガル語とし、対応していない言語なら英語、どちらの指定も無ければ日本語で表示しなければならない（SHALL）。

#### Scenario: 掲示板の言語
- **WHEN** `<html lang="es-MX">` のページで起動する
- **THEN** スペイン語で表示される

#### Scenario: パラメータの優先
- **WHEN** `<html lang="ja">` のページで `neo_language` に `en` を指定して起動する
- **THEN** 英語で表示される

#### Scenario: 中国語の地域
- **WHEN** `lang` が `zh-TW` のページで起動する
- **THEN** 繁体字で表示される

### Requirement: 自動起動と開始通知
システムは、`DOMContentLoaded` 時に `Neo.init()` が `true` を返した場合は `Neo.start()` を実行しなければならない（SHALL）。`Neo.start()` は `document.paintbbs` に `Neo` を設定し、ページに関数 `paintBBSCallback` があれば引数 `"start"` で呼ばなければならない（SHALL）。

#### Scenario: 開始通知
- **WHEN** ページに `paintBBSCallback` 関数がある状態で `Neo.start()` を呼ぶ
- **THEN** `paintBBSCallback("start")` が 1 回呼ばれ、`document.paintbbs` は `Neo` になる

### Requirement: グローバル API
システムは、`s-neo.js` の読み込み時に `window.Neo` と `document.neo` に同じオブジェクトを公開しなければならない（SHALL）。このオブジェクトは `version`、`config`、`params`、`init()`、`start()` を持たなければならない（SHALL）。

#### Scenario: 読み込み直後に設定できる
- **WHEN** `s-neo.js` を読み込んだ直後のスクリプトで `Neo.params = { paintbbs: {...} }` を設定する
- **THEN** その設定が `DOMContentLoaded` 時の起動に使われる

### Requirement: 静止画から描画を再開する
システムは、`image_canvas` が指定されたらページの URL を基準に画像を読み込み、開始通知までに最下層に原寸で左上から配置しなければならない（SHALL）。キャンバス外は切り取り、透明度を維持しなければならない（SHALL）。初期画像の配置を取り消し履歴に含めてはならない（SHALL NOT）。読み込めない場合は利用者に通知し、空のキャンバスで起動しなければならない（SHALL）。

#### Scenario: 投稿済み PNG に描き足す
- **WHEN** `image_canvas` に投稿済み PNG の相対 URL を指定して起動する
- **THEN** 開始通知までに画像が表示され、描き足した線を取り消しても初期画像は残る

#### Scenario: 画像がキャンバスより大きい
- **WHEN** キャンバスより大きく透明部分を持つ PNG を指定する
- **THEN** 左上から原寸で表示し、右端と下端の外を切り取り、透明部分には背景が見える

#### Scenario: 画像を取得できない
- **WHEN** URL が存在しないか画像をデコードできない
- **THEN** 読み込み失敗が通知され、空のキャンバスで描ける

### Requirement: 掲示板のCSSに左右されない表示
システムは、要素名で指定された掲示板のCSSや、置かれた場所から引き継ぐ文字の書式にかかわらず、描画画面のボタン・文字・入力欄を同じ見た目で表示しなければならない（SHALL）。`!important` 付きの色の指定にも左右されてはならない（SHALL NOT）。

#### Scenario: ボタンの色と文字寄せを指定する掲示板
- **WHEN** 中央寄せの場所に描画画面を置き、掲示板のCSSが `button` の背景色を `!important` で青にしている
- **THEN** 上端のバーのボタンの背景は透明のままで、バーとツールバーの文字は左寄せで表示される

### Requirement: レイヤーを復元して描画を再開する
システムは、`pch_file` が指定されたらページの URL を基準に npch を読み込み、開始通知までに、レイヤーの絵・名前・不透明度・合成方法・並び順と選択中のレイヤーを復元しなければならない（SHALL）。このとき `image_canvas` と `layer_count` は使わず（SHALL NOT）、復元そのものを 1 回の操作として取り消し履歴に含めてはならない（SHALL NOT）。

#### Scenario: 投稿したレイヤーに描き足す
- **WHEN** 半透明の絵がある上のレイヤーを乗算・不透明度 50% にして投稿し、その npch を `pch_file` に指定して起動する
- **THEN** 投稿時と同じ表示になり、下のレイヤーだけを消しても上のレイヤーの絵は変わらない

### Requirement: レイヤーを復元できないとき
システムは、npch を取得できない、壊れている、またはキャンバスと大きさが違うときは、復元できないことを利用者に通知し、`image_canvas` があればその画像、無ければ空のキャンバスで起動しなければならない（SHALL）。

#### Scenario: ファイルが壊れている
- **WHEN** 壊れた npch と `image_canvas` を指定して起動する
- **THEN** 通知の後、`image_canvas` の絵が最下層に置かれ、描ける

### Requirement: 背景の格子
システムは、描画画面の背景色の上に、16 ドット間隔・1 ドットの線の格子を `color_bk2`（未指定なら `#bbbbff`）の色で表示しなければならない（SHALL）。再生画面には表示してはならない（SHALL NOT）。

#### Scenario: 格子の色を指定する
- **WHEN** `color_bk` に `#999999`、`color_bk2` に `#556677` を指定して起動する
- **THEN** 背景は `#999999` の地に `#556677` の格子になる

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

### Requirement: ウインドウの色を補う
システムは、`window_color_` で始まる色が起動パラメータにも CSS にも無いとき、PaintBBS NEO 用の CSS の色で補わなければならない（SHALL）。`window_color_bk` は `color_icon`、`window_color_text` と `window_color_bar_text` は `color_text`、`window_color_bar` は `color_bar`、`window_color_frame` は `tool_color_frame` を使わなければならない（SHALL）。

#### Scenario: PaintBBS NEO 用のテーマ
- **WHEN** ページの CSS に `.NEO .color_icon { color: #333; }` だけがある状態で起動する
- **THEN** ウインドウと上端のバーの背景色は `#333333`、ほかの色は既定値になる

### Requirement: 描きかけの絵からの起動
システムは、同じ絵の描きかけの保存があれば、保存した日時を示して続きから描くか確認しなければならない（SHALL）。了承されたら、`pch_file` と `image_canvas` の代わりに保存した絵で起動し、手順があれば前の操作も取り消せなければならない（SHALL）。断られたら通常どおりに起動し、次に絵が変わるまで保存を残さなければならない（SHALL）。保存を読めないときは、通常どおりに起動しなければならない（SHALL）。

#### Scenario: 復元する
- **WHEN** 線を引いて投稿せずに開き直し、確認を了承する
- **THEN** レイヤーの構成と絵が元に戻る

#### Scenario: 復元を断る
- **WHEN** 確認を断り、何も描かずに開き直す
- **THEN** 通常どおりに起動し、開き直すとまた確認が出る

#### Scenario: 断って描き始める
- **WHEN** 確認を断って別の線を引き、保存された後に開き直して了承する
- **THEN** 新しく引いた線だけの絵が戻る
