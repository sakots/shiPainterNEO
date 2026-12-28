## Context

Java 版を CheerpJ で動かし、`url_save` に受けたサーバーで送信内容を記録して確かめた（`send_advance` を `false` にしないと CheerpJ では送れない）。

- 「Upload」を押すと「絵を送信しますか」にあたる確認が出て、「No」なら何もしない。
- 本体は `S`、拡張ヘッダ長（10 進 8 桁、0 埋め）、拡張ヘッダ（`send_header`）、画像長（8 桁）、`\r\n`、PNG。`Content-Type` は `application/octet-stream`。
- PNG は 300×300 の RGB で、背景色の上に表示中の絵を重ねたもの。
- 応答が `error\n…` なら `…` を表示して描画画面に残る。`URL:…` なら `…` へ、それ以外は `url_exit` へ移る。`url_exit` が無いときは `finish.cgi` へ移った。

## Decisions

- 先頭の識別文字は Java 版しぃペインターの `S` とし、`header_magic` で変えられるようにする（neo の PaintBBS は `P`）。
- 確認は `window.confirm` で「絵を投稿しますか？」と出す。`paintBBSCallback("check")` が `true`・`1` なら確認を出さず、`false`・`0` なら送らない（Java 版の説明書のとおり）。
- PNG はキャンバスの表示をそのまま `toBlob` で作る。表示は背景色の上に表示中のレイヤーを重ねた画像なので、Java 版と同じ絵になる（不透明度 255 の RGBA）。
- FormData・`X-Requested-With: PaintBBS`・`same-origin`・応答の扱い・`Neo.handleExit` は neo の API に合わせる。`url_save`・`url_exit` はページの URL を基準に解決する。
- 送信中はボタンを押せないようにし、失敗したら戻す。HTTP のエラーと通信の失敗は「投稿に失敗しました」と表示する。

## Non-goals

サムネイル・JPEG・動画（`thumbnail_type`・`image_jpeg` など）、`send_header_count`・`send_header_timer`、セキュリティ関連の機能、ふたば向けの特別扱い、続きから描く機能、`neo_confirm_layer_info_notsaved`。
