## Why

描いた絵を掲示板に投稿する手段が無く、掲示板で公開できない。Java 版の「Upload」ボタンと、neo と同じ送信の API・起動パラメータで投稿できるようにする。

## What Changes

- 上端のバーの左端に「投稿」ボタンを置く（Java 版の「Upload」）。
- 押したら確認してから、表示中の絵を PNG にして `url_save` に POST し、応答に従って `url_exit` などへ移る。
- 送信の形式は Java 版しぃペインターと同じ（先頭の識別文字は `S`）。`neo_send_with_formdata` が `true` なら neo と同じ FormData で送る。
- `send_header`、`send_header_image_type`、`header_magic`、`neo_validate_exact_ok_text_in_response`、`paintBBSCallback` の `check`・`header`、`Neo.handleExit` に対応する。

## Capabilities

### New Capabilities

- `upload`: 絵の投稿。

### Modified Capabilities

- `undo`: 上端のバーのボタンの並び。

## Impact

`src/topbar.ts`、新しい `src/upload.ts`、上端のバーを順番で押すテスト、`docs/setup.md` などの資料。
