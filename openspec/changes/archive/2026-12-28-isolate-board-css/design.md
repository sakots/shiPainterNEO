## Context

描画画面は掲示板のページに直接置かれ、要素名だけのセレクターや引き継がれる書式の影響を受ける。noReita のテーマは `button`・`input`・`select` の色を `!important` で指定する。

## Decisions

- 引き継がれる書式は `#neo-container` で決め直す。
- 掲示板が `!important` を使うボタン・入力欄の色だけ、IDを含むセレクターの `!important` で指定する。
- Shadow DOM には移さない。`#neo-canvas` などを外から参照できる今の構造を保つ。

## Risks / Trade-offs

- 掲示板が ID と `!important` を組み合わせて指定した場合は防げない。
