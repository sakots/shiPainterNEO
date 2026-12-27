# ShiPainterNEO

![Last commit](https://img.shields.io/github/last-commit/sakots/ShiPainterNEO)
![version](https://img.shields.io/github/v/release/sakots/ShiPainterNEO)
![Downloads](https://img.shields.io/github/downloads/sakots/ShiPainterNEO/total)
![License](https://img.shields.io/github/license/sakots/ShiPainterNEO)

## 概要

PaintBBSクローンとして[neo](https://github.com/funige/neo)があります。

作者のfunigeさんがしぃペインターNEOはつくらないと言っていたのでェ…
Codex、Claude code使用。

## 技術とか

TypeScriptで実装し、pnpmでビルドしたjavascript（`dist/s-neo.js`、`dist/s-neo.css`）として配布します。
APIや起動パラメータは[neo](https://github.com/funige/neo)最新版に従います。

```bash
pnpm install
pnpm build      # dist/s-neo.js と dist/s-neo.css を生成
pnpm test       # テスト
pnpm typecheck  # 型検査
```

## 使い方

neoと同じく、`s-neo.js`と`s-neo.css`を読み込み、`applet-dummy`タグか`neo-applet-paintbbs`クラスの要素を置きます。

```html
<link rel="stylesheet" href="s-neo.css">
<script src="s-neo.js"></script>

<applet-dummy name="paintbbs" width="520" height="460">
  <param name="image_width" value="300">
  <param name="image_height" value="300">
</applet-dummy>
```

```html
<div class="neo-applet-paintbbs" data-width="520" data-height="460"></div>
<script>
  Neo.params = {
    paintbbs: { image_width: 300, image_height: 300 },
  };
</script>
```

現在は起動してキャンバスとツールバー（ツール・描画方法・マスクの選択、パレット・RGBAスライダーによる色の調整、サイズの調整、レイヤーの切り替え）とレイヤーウインドウを表示し、鉛筆・水彩・エアブラシ・ペンの手書きでキャンバスに描けるところまでです。
上端のバーの「戻る」・Ctrl+Z（Ctrl+U）で線やレイヤーの不透明度・表示の変更を取り消し、「進む」・Ctrl+Y（Ctrl+Alt+Z）でやり直します。取り消せる回数は起動パラメータ`undo`（既定90）と`undo_in_mg`（既定15）で決まります。
パレットは、クリックで色を選び、右クリックで現在の色を登録し、Shift+クリックで起動時の色に戻します。初期色は起動パラメータ`color_1`〜`color_14`で変えられます。
RGBAスライダーは、押した位置やドラッグで値を決め、両端のボタンで1ずつ増減します。Aはツールごとに記憶します。
サイズの行は、押した高さやドラッグで値を決め、↑・↓のボタンで1ずつ増減します。サイズはツールごとに記憶します。
レイヤーの行は、初めてのクリックでレイヤーウインドウを開き、以後のクリックで次のレイヤーに切り替え、右クリックで表示・非表示を切り替えます。
レイヤーウインドウでは、名前のクリックでレイヤーを選び、バーで不透明度を決め、丸で表示・非表示を切り替えます。「メニュー」からは新規レイヤー・削除・プロパティ（名前と合成方法）を実行できます。レイヤーの数は起動パラメータ`layer_count`（既定2）で変えられます。

## 更新履歴

### [2026/12/27] v0.1.0

- 起動時に描画画面とキャンバスを表示する機能を追加
- ツール・描画方法・マスクを選ぶツールバーを追加
- ツールバーのボタンに画像を追加
- 色を選んで登録できるパレットを追加
- 色と不透明度を調整するRGBAスライダーを追加
- ペンの太さを調整するサイズの行を追加
- レイヤーを切り替えるレイヤーの行を追加
- レイヤーの選択・不透明度・表示を操作するレイヤーウインドウを追加
- レイヤーの追加・削除・プロパティを実行するメニューを追加
- 鉛筆の手書きでキャンバスに描く機能を追加
- 操作を取り消す・やり直す機能を追加
- 水彩の手書きでキャンバスに描く機能を追加
- エアブラシの手書きでキャンバスに描く機能を追加
- ペンの手書きでキャンバスに描く機能を追加

### 2026/04/15

- リポジトリ生やした
