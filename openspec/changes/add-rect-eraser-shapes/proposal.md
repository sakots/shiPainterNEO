# Proposal

## Why

四角消は「四角」「線四」でしか消せない。Java 版では楕円・線楕円や手書などでも消せる。

## What Changes

- 四角消で「楕円」「線楕円」「手書」「曲線」「直線」「Bz曲」を使えるようにする。
- 四角消で筆を使う描画方法を選んだら、サイズの上限を 22 にする。
- 「塗潰し」で消すことは含めない。消しでも未対応のため、別に扱う。

## Capabilities

### Modified Capabilities

- `drawing`: 四角消の描画方法。
- `size`: 描画方法による四角消のサイズの上限。

## Impact

`src/painter.ts` と `src/toolbar.ts`。
