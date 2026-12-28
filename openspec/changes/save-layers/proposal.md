# Proposal

## Why

続きから描くと絵が1枚のレイヤーにまとまり、レイヤーを分けて描いた人が元の状態に戻れない。

## What Changes

- neo の動画ファイルと同じ条件・同じ場所（`thumbnail_type` が `animation`、FormData の `pch`）で、レイヤーの構成をファイル（npch）として PNG と一緒に送る。
- `pch_file` に npch を指定すると、レイヤーの絵・名前・不透明度・合成方法・並び順と、選択中のレイヤーを復元して起動する。
- 描いた手順の再生と、取り消し履歴の復元は含めない。

## Capabilities

### Modified Capabilities

- `upload`: レイヤーのファイルの送信。
- `applet-boot`: レイヤーのファイルからの再開。

## Impact

投稿、起動、レイヤーの初期化、掲示板への組み込み資料。掲示板側はファイルの受け取り・保存・再開時の指定が必要になる。
