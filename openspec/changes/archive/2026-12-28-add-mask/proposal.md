# Proposal

## Why

ツールバーでマスクを選べるが、描いても何も変わらない。

## What Changes

- 「ﾏｽｸ」で指定した色の画素を保護し、「逆ﾏｽｸ」でその色の画素だけを変える。
- マスクボタンに対象の色を示し、右クリックで現在の色に変える。

## Capabilities

### Modified Capabilities

- `toolbar`: マスクの色の表示と変更。
- `drawing`: マスクを使った描画。

## Impact

`src/toolbar.ts`、`src/painter.ts`、各ブラシ、`src/text.ts`。
