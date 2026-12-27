# ShiPainterNEO

![Last commit](https://img.shields.io/github/last-commit/sakots/ShiPainterNEO)
![version](https://img.shields.io/github/v/release/sakots/ShiPainterNEO)
![Downloads](https://img.shields.io/github/downloads/sakots/ShiPainterNEO/total)
![License](https://img.shields.io/github/license/sakots/ShiPainterNEO)

## 概要

PaintBBSクローンとして[neo](https://github.com/funige/neo)があります。

作者のfunigeさんがしぃペインターNEOはつくらないと言っていたのでェ…
Codex、Claude code使用。

## 現状

TypeScriptで実装し、`dist/s-neo.js` と `dist/s-neo.css` として配布します。組み込み方と起動パラメータは[neo](https://github.com/funige/neo)最新版に従います。

開発中のため、いまは手書き、ABCでの文字の書き込み、四角で囲んだ範囲の結合とコピーができます。描いた絵の保存・投稿はまだできません。

## 資料

| 対象 | 資料 | 内容 |
| --- | --- | --- |
| 絵を描く方 | [使い方](docs/usage.md) | 画面の構成、描けるツール、色・サイズ・レイヤー・取り消しの操作 |
| 掲示板に組み込む方 | [掲示板への組み込み](docs/setup.md) | 読み込み方、起動パラメータ、スクリプトから使えるもの |
| Java版を使っていた方 | [Java版との違い](docs/java-differences.md) | わざと変えた所、細かな差、まだ無い機能 |
| 操作や組み込みで困った方 | [困ったときは](docs/troubleshooting.md) | 描けない・起動しないときの確認先 |
| 開発する方 | [しくみ](docs/architecture.md)・[開発](docs/development.md) | 内部構成、Java版に合わせる方法、ビルド・テスト・変更管理 |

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
- Einの手書きでキャンバスに描く機能を追加
- ﾓｻﾞｲｸの手書きでモザイクをかける機能を追加
- 覆焼の手書きで明るくする機能を追加
- 焼込の手書きで暗くする機能を追加
- ぼかしの手書きでぼかす機能を追加し、ツール名「暈し」を「ぼかし」に変更
- ABCでキャンバスに文字を書き込む機能を追加
- 四角で囲んだ範囲を選択中のレイヤーに結合する機能を追加
- コピで四角い範囲を複製する機能を追加
- 左右で四角い範囲を左右反転する機能を追加
- 上下で四角い範囲を上下反転する機能を追加
- 傾けで四角い範囲を90度時計回りに回転する機能を追加
- Java版との違いをまとめた資料を追加
- 使い方・組み込み・開発の資料を追加し、READMEに目的別の案内を追加

### [2026/04/15]

- リポジトリ生やした
