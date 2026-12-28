# Proposal

## Why

描画方法とマスクの一覧は押している間しか開かず、タップすると一瞬で閉じて何も選べない。クリックで切り替わるツールボタンとも見分けがつかない。

## What Changes

- 描画方法ボタンとマスクボタンは、タップで一覧を開いたままにし、項目をタップして選べるようにする。押したまま選んで離す操作も残す。
- 一覧が開くボタンに「▼」を付ける。

## Capabilities

### Modified Capabilities

- `toolbar`: 一覧の開き方と閉じ方、「▼」の表示。

## Impact

`src/toolbar.ts`、`src/neo.css`、使い方と Java 版との違いの資料。
