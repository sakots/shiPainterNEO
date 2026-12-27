# 掲示板への組み込み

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
| `tool_color_button` | ツールボタンの背景色 | `#e8dfae` |
| `tool_color_button2` | 描画方法・マスクのボタンの背景色 | `#f8daaa` |
| `tool_color_text` | ツールバーの文字色 | `#773333` |
| `tool_color_frame` | ツールバーの枠の色 | `#000000` |
| `tool_color_bar` | スライダー・レイヤーの行の地の色 | `#ddddff` |
| `window_color_bar` | ウインドウのタイトル部分の背景色 | `#6666ff` |
| `window_color_bar_text` | ウインドウのタイトルの文字色 | `#ffffff` |
| `window_color_bk` | ウインドウと上端のバーの背景色 | `#cfcfff` |
| `window_color_text` | ウインドウと上端のバーの文字色 | `#505078` |
| `window_color_frame` | ウインドウの枠の色 | `#000000` |

ここに無いパラメータは読み込みますが、まだ使いません。

## スクリプトから使えるもの

- `Neo`（`window.Neo`、`document.neo`）: `version`、`config`（読み込んだ起動パラメータ）、`params`、`init()`、`start()` を持ちます。`init()` は起動対象が見つかれば `true` を返し、`start()` で描画画面に置き換えます。ページの読み込み時に自動で呼ばれるので、通常は呼ぶ必要はありません。
- `paintBBSCallback`: ページにこの名前の関数があれば、描画画面の開始時に `paintBBSCallback("start")` を呼びます。開始後は `document.paintbbs` も `Neo` になります。

## まだ対応していないこと

描いた絵の保存・投稿、続きから描く機能、動画の記録はまだありません。掲示板で公開する場合は、利用者が投稿できないことを案内してください。
