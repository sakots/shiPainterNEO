# 掲示板への組み込み

日本語 · [English](en/setup.md) · [简体中文](zh-Hans/setup.md) · [繁體中文](zh-Hant/setup.md) · [한국어](ko/setup.md) · [Español](es/setup.md) · [Português](pt/setup.md)

お絵かき掲示板にShiPainterNEOを組み込む方向けの説明です。組み込み方と起動パラメータは[PaintBBS NEO](https://github.com/funige/neo)最新版に合わせています。

## 必要なもの

- `dist/s-neo.js` と `dist/s-neo.css`（リリースの配布ファイル、または[開発](development.md)の手順で `pnpm build` して作ったもの）
- ES2020とPointer Eventsに対応したブラウザー

## 組み込み方

1. `s-neo.css` と `s-neo.js` をページで読み込みます。
2. 描画画面を出したい位置に、起動対象の要素を置きます。起動対象は `name="paintbbs"` の `applet` 要素または `applet-dummy` 要素か、`neo-applet-paintbbs` クラスを持つ要素です。ページに複数ある場合は、文書順で最初の要素だけを使います。
3. ページの読み込みが終わると、起動対象が描画画面に置き換わります。

`param` タグで起動パラメータを渡す場合:

```html
<link rel="stylesheet" href="s-neo.css">
<script src="s-neo.js"></script>

<applet-dummy name="paintbbs" width="520" height="460">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
</applet-dummy>
```

スクリプトで起動パラメータを渡す場合:

```html
<link rel="stylesheet" href="s-neo.css">
<script src="s-neo.js"></script>

<div class="neo-applet-paintbbs" data-width="520" data-height="460"></div>
<script>
  Neo.params = {
    paintbbs: { image_width: 300, image_height: 300 },
  };
</script>
```

`Neo.params`（または別名の `Neo.param`）が空でなければ、`param` タグより優先します。描画画面全体の大きさは `data-width`・`data-height` 属性、無ければ `width`・`height` 属性で決まり、どちらも無いときは450×470pxです。

## 起動パラメータ

値はすべて文字列として扱います。`#` と16進5桁の色は先頭に0を補い（`#12345` → `#012345`）、`TRUE`・`FALSE` は小文字にします。

| パラメータ | 内容 | 既定値 |
| --- | --- | --- |
| `image_width`・`image_height` | キャンバスの幅と高さ（px） | 300 |
| `image_bkcolor` | キャンバスの背景色 | `#ffffff` |
| `layer_count` | 起動時のレイヤーの数 | 2 |
| `undo`・`undo_in_mg` | 取り消せる回数。`undo` を `undo_in_mg` の倍数に切り上げた数より1少ない回数まで取り消せます | 90・15 |
| `color_1`〜`color_14` | パレットの初期色 | Java版と同じ14色 |
| `color_bk` | 描画画面の背景色 | `#ccccff` |
| `color_bk2` | 描画画面の背景の格子の色 | `#bbbbff` |
| `tool_color_button` | ツールボタンの背景色 | `#e8dfae` |
| `tool_color_button2` | 描画方法・マスクのボタン、スライダーの両端のボタン、サイズの行、保管ペンの空の枠と「▼」の背景色 | `#f8daaa` |
| `tool_color_text` | ツールバーの文字、ボタンの線の絵、サイズの矢印の色 | `#773333` |
| `tool_color_frame` | ツールバーの枠の色 | `#000000` |
| `tool_color_bar` | スライダー・レイヤーの行の地の色 | `#ddddff` |
| `window_color_bar` | ウインドウとキャンバスのタイトル部分の背景色 | `#6666ff` |
| `window_color_bar_text` | ウインドウとキャンバスのタイトルの文字色 | `#ffffff` |
| `window_color_bk` | ウインドウと上端のバーの背景色 | `#cfcfff` |
| `window_color_text` | ウインドウと上端のバーの文字色 | `#505078` |
| `window_color_frame` | ウインドウとキャンバスの枠の色 | `#000000` |
| `color_bar` | キャンバスの枠のスクロールバーのつまみの色 | `#6f6fae` |
| `neo_language` | 表示する言語。`ja`・`en`・`zh-Hans`・`zh-Hant`・`ko`・`es`・`pt`（[表示する言語](#表示する言語)） | 掲示板の `lang` 属性 |
| `image_canvas` | 起動時に最下層へ原寸で置く静止画のURL。相対URLはページ基準。別オリジンの画像はCORSが必要 | なし |
| `pch_file` | 投稿時に受け取ったファイル（npch）のURL。レイヤーを元に戻して起動し、`image_canvas` と `layer_count` は使いません。読み込めないときは `image_canvas` の絵で起動します | なし |
| `thumbnail_type` | `animation` なら、投稿のときにレイヤーと描いた手順のファイル（npch）も送ります | なし |
| `neo_record_steps` | `false` なら、npchに描いた手順を入れません。レイヤーは入れます | `true` |
| `neo_max_pch` | 拡張ヘッダ・PNG・npchの合計の上限（MB）。超えるときは、手順を除くか、絵だけを投稿するかを確認します。0以下なら無制限 | なし |
| `neo_confirm_unload` | `true` なら、投稿していない絵があるとき、ページを閉じる前にいつも確認します。指定しなければ、自動保存が済んでいないときだけ確認します | `false` |
| `neo_emulate_security_error` | `true` なら、手数か時間の足りない投稿を断ります。`security_url` も必要です | `false` |
| `security_click` | 投稿に必要な最小の手数。取り消した操作も数えます | なし |
| `security_timer` | 描画画面を開いてから投稿までに必要な最小の秒数 | なし |
| `security_url` | 断ったときに移るページ。絵は自動保存され、描画画面に戻ると続きから描けます | なし |
| `url_save` | 投稿の送り先。ページのURLを基準にします | なし |
| `url_exit` | 投稿できた後に移るページ | `finish.cgi` |
| `send_header` | 投稿のときに送る拡張ヘッダ | なし |
| `send_header_image_type` | `true` なら `image_type=png&` を付けます | `false` |
| `send_header_count` | `true` なら投稿時の手数を `count=<手数>&` として拡張ヘッダに付けます。取り消した操作も数えます | `false` |
| `send_header_timer` | `true` なら投稿時までの経過時間を `timer=<ミリ秒>&` として拡張ヘッダに付けます | `false` |
| `header_magic` | 送るデータの先頭の識別文字 | `S` |
| `neo_show_right_button` | `true` なら、タッチできない端末でも、右クリックの代わりをする「右」ボタンを画面の右端に出します | `false` |
| `neo_send_with_formdata` | `true` なら、`header`（拡張ヘッダ）と `picture`（PNG）を持つFormDataで送ります | `false` |
| `neo_validate_exact_ok_text_in_response` | `true` なら、応答が `ok` でないときは投稿の失敗とします | `false` |

### CSSで色を変える

PaintBBS NEOと同じように、掲示板のCSSでも色を変えられます。PaintBBS NEO用のテーマがあれば、そのまま使えます。

```css
.NEO .color_bk { color: #999; }
.NEO .color_bk2 { color: #567; }
.NEO .window_color_bk { color: #333; }
```

クラス名は、上の表の `color_bk`・`color_bk2`・`color_bar` と、`tool_color_`・`window_color_` で始まるパラメータと同じです。どのクラスも `color` で指定します。同じ色を起動パラメータでも指定したときは、起動パラメータを使います。CSSは起動する前に読み込まれている必要があります。

`tool_color_button2` のクラスは使わず、`tool_color_button` の色にします。PaintBBS NEO用のテーマでは暗い色が多く、描画方法とマスクのボタンが選択済みに見えるためです。色を分けたいときは、起動パラメータで指定してください。

`window_color_` で始まる色はPaintBBS NEOにはないので、どこにも指定がなければ、次のクラスの色で補います。

| 色 | 補うクラス |
| --- | --- |
| `window_color_bk` | `color_icon` |
| `window_color_text`・`window_color_bar_text` | `color_text` |
| `window_color_bar` | `color_bar` |
| `window_color_frame` | `tool_color_frame` |

ここに無いパラメータは読み込みますが、まだ使いません。

## スクリプトから使えるもの

- `Neo`（`window.Neo`、`document.neo`）: `version`、`config`（読み込んだ起動パラメータ）、`params`、`init()`、`start()` を持ちます。`init()` は起動対象が見つかれば `true` を返し、`start()` で描画画面に置き換えます。ページの読み込み時に自動で呼ばれるので、通常は呼ぶ必要はありません。
- `Neo.getColors()`・`Neo.setColors(colors)`・`Neo.setColor(color)`: 掲示板のパレット欄などから、色を読み書きします。描画画面が開いてから使えます。
  - `getColors()` は、パレットの14色を `#rrggbb` の改行区切りで返します。順番は、上の行から左・右の順です。
  - `setColors()` は、同じ書式の文字列でパレットを入れ替えます。Shift+クリックで戻る色も替わり、現在の色は変わりません。足りない色と `#rrggbb` でない色は、元のまま残します。入れ替えた後は、パレットのどの色も選択されていない状態になります。
  - `setColor()` は、現在の色を替えます。パレットで選択中の色があれば、その色も替わります。色は `#rrggbb` で指定し、ほかの書式は無視します。
- `Neo.resizeCanvas()`: ページのCSSなどで描画画面（`#neo-container`）の大きさを変えた後に呼ぶと、キャンバスの枠とウインドウを新しい大きさに合わせて置き直します。絵と倍率は変わりません。
- `paintBBSCallback`: ページにこの名前の関数があれば、描画画面の開始時に `paintBBSCallback("start")` を呼びます。開始後は `document.paintbbs` も `Neo` になります。投稿のときは次のように呼びます。
  - `paintBBSCallback("check")`: 「投稿」を押したとき。`false`・`0` を返すと送らず、`true`・`1` を返すと確認を出さずに送ります。
  - `paintBBSCallback("header")`: 送る直前。空でない文字列を返すと、`send_header` の代わりに拡張ヘッダとして送ります。
- `neo:fullscreenchange`: 「窓」で表示を切り替えたときに `document` に届くイベントです。`event.detail.fullscreen` は、画面いっぱいなら `true`、戻したら `false` です。
- `Neo.handleExit`: 関数を入れておくと、投稿できた後にページを移る代わりにこれを呼びます。

## 表示する言語

日本語・英語・簡体字中国語・繁体字中国語・韓国語・スペイン語・ポルトガル語で表示できます。次の順に決めます。

1. 起動パラメータ `neo_language`
2. 起動対象か、その外側でいちばん近い要素の `lang` 属性。普通は `<html lang="en">` のような掲示板の言語です
3. どちらも無ければ日本語

`en-US`・`zh-TW`・`pt-BR` のような地域付きの指定もできます。`zh` は簡体字、`zh-TW`・`zh-HK`・`zh-MO` は繁体字です。対応していない言語では英語で表示します。再生画面も同じです。言語は起動するときに決まります。

## 投稿の受け取り

「投稿」を押すと、表示中の絵（背景色の上に表示中のレイヤーを重ねた画像）をPNGにし、`url_save` にPOSTします。ヘッダ `X-Requested-With: PaintBBS` を付けます。本体はJava版しぃペインターと同じ形式で、次の順に並びます。長さは10進8桁の0埋めです。

1. 識別文字（`header_magic`、既定は `S`）
2. 拡張ヘッダの長さと、拡張ヘッダ
3. PNGの長さ、`\r\n`、PNG
4. `thumbnail_type` が `animation` のときだけ、npchの長さと、npch

`neo_send_with_formdata` が `true` なら、代わりにFormDataで送ります。npchは `pch` に入ります。

たとえば `send_header_timer` と `send_header_count` を両方 `true` にすると、拡張ヘッダは `timer=3391&count=2&…` のようになります。FormDataでも同じ文字列が `header` に入り、HTTPヘッダには入りません。`timer` はミリ秒で、投稿を断る `security_timer` は秒です。ブラウザー内の下書きから復元した場合は保存時までの手数と時間を加えますが、閉じていた時間や、投稿済みの絵を開いて続きを描く場合の前回分は加えません。

応答は次のように扱います。

- どこかの行が `error` だけで、次の行に続く: その後ろの文を表示し、描画画面に残ります。
- `URL:` で始まる: その後ろのURLに移ります。
- それ以外: `url_exit` に移ります。

## レイヤーを保存して続きから描く

1. 起動パラメータに `thumbnail_type` = `animation` を指定します。ファイルの受け取りに対応していない掲示板では指定しないでください。
2. 投稿で届いた npch を、PNGと対にして保存します。中身はバイナリで、先頭の4バイトは `NPCH` です。
3. 続きから描くページで、`pch_file` に npch のURL、`image_canvas` にPNGのURLを指定します。

手順の入ったnpchから再開すると、前回までの操作も「戻る」で取り消せます。

npchには、非表示のレイヤーや、ほかの絵に隠れて見えない部分、途中で消した絵も入ります。公開される場所に置くと、取得した人が見られます。

## 動画を再生する

再生画面では、`s-neo.css` と `s-neo.js` を読み込み、名前が `pch` の起動対象を置きます。描画画面と同じ書き方で、`Neo.params` を使うときは `pch` に指定します。`paintbbs` の起動対象があるページでは使えません。

```html
<div class="neo-applet-pch">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
  <param name="pch_file" value="img/1.npch">
</div>
```

| 名前 | 内容 | 既定値 |
| --- | --- | --- |
| `image_width`・`image_height` | 絵の大きさ。npchと同じでなければ再生できません | `300` |
| `pch_file` | npchのURL | なし |
| `speed` | 最初の速さ。負なら最速、10以上なら遅い、それ以外は普通 | 普通 |
| `image_bkcolor` | 絵の背景色 | `#ffffff` |
| `window_color_bk`・`window_color_text` | 絵の下の操作欄の背景色と文字色 | `#cfcfff`・`#505078` |

画面は絵の幅に合わせ、置いた場所が狭ければ縮みます。

手順が入っているかは、npchの見出しで分かります。5〜8バイト目が見出しの長さ（リトルエンディアン32ビット）、9バイト目からがJSONで、手順があれば `animation` を持ちます。

## まだ対応していないこと

サムネイル・JPEGは送りません。`security_post` にはまだ対応していません。

手数と時間の確認はブラウザーの中だけで行います。悪意のある送信は、受け取る側でも防いでください。
