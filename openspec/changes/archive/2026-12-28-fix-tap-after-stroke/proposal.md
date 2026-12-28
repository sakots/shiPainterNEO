# Proposal

## Why

指で線を引いてから 0.3 秒以内に「戻る」などをタップしても反応しない。ブラウザが `click` を送らないため。

## What Changes

- 描画画面の部品は、タップした指を離した時点で反応する。

## Capabilities

### Modified Capabilities

- `toolbar`: タップへの反応。

## Impact

`src/tap.ts`（新規）と `src/neo.ts`。
