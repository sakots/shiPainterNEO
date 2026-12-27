## Why

Java 版のレイヤーウインドウでは、名前にポインタを乗せるとレイヤーの縮小表示が出て、メニューの「Use preview」で切り替えられる。こちらには無い。

## What Changes

- レイヤーの名前にポインタを乗せている間、そのレイヤーの縮小表示を出す。
- レイヤーのメニューの最後に区切り線とチェック付きの「プレビュー表示」を加え、使うかどうかを切り替える。
- 資料の「レイヤーのメニューの先頭にある空の項目」を消す。CheerpJ がメニューの見出しを描いたもので、Java 版の機能ではなかった。

## Capabilities

### Modified Capabilities

- `layer-menu`: メニューに区切り線と「プレビュー表示」を加える。
- `layer-window`: プレビューを加える。

## Impact

`src/layer.ts`、`src/painter.ts`、`src/neo.css`、関連するテストと資料。
