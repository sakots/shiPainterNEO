# Proposal

## Why

ABC はツールバーに表示されるが、選んでもキャンバスに文字を書き込めない。描いた絵に署名や短い説明を添えられるようにする。

## What Changes

- ABC でキャンバスを押すと、その位置に一行の入力欄を開く。Enter で確定し、Esc で中止する。
- サイズ・色・A を文字に反映し、選択中のレイヤーに描く。1 回の確定を 1 操作として取り消せるようにする。

## Capabilities

### New Capabilities

なし。

### Modified Capabilities

- `drawing`: ABC による文字入力と描画を追加する。
- `undo`: ABC の確定を取り消し・やり直しの対象にする。

## Impact

描画処理、キャンバス上の入力欄、描画と履歴のテスト、利用者向け資料。
