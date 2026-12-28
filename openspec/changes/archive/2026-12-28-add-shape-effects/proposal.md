## Why

水彩・ﾓｻﾞｲｸ・覆焼・焼込・ぼかしで「四角」「線四」「楕円」「線楕円」を選んでも、何も起きない。Java 版ではﾓｻﾞｲｸ・覆焼・焼込・ぼかしは図形の範囲に効果がかかる。

## What Changes

- ﾓｻﾞｲｸ・覆焼・焼込・ぼかしの「四角」「線四」「楕円」「線楕円」で、図形の範囲に Java 版と同じ効果をかける。
- 水彩は Java 版と同じく図形では何もしない。

## Capabilities

### Modified Capabilities

- `drawing`: 図形で効果をかける要件を加え、四角の要件を直す。

## Impact

`src/painter.ts`、新しい `src/shape-effects.ts`、関連するテストと資料。
