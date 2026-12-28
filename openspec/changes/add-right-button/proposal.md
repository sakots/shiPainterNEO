# Proposal

## Why

色を拾う、マスクの色を変える、パレットに登録する、HSB に切り替える、レイヤーの表示を切り替える操作は右クリックが要り、指では使えないか使いにくい。

## What Changes

- 上端のバーの右側に「右」ボタンを置き、次に押した所を 1 回だけ右クリックとして扱う。
- タッチできる端末では自動で表示し、`neo_show_right_button` が `true` なら常に表示する（neo と同じ）。

## Capabilities

### Modified Capabilities

- `toolbar`: 「右」ボタン。

## Impact

`src/right-button.ts`（新規）、`src/topbar.ts`、`src/neo.css`。
