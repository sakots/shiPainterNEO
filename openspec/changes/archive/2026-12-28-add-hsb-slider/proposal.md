## Why

Java 版では RGBA スライダーを右クリックすると、色を H・S・B（色相・彩度・明度）で調整できる。こちらには R・G・B しかない。

## What Changes

- R・G・B・A のどのスライダーの右クリックでも、上の 3 本を R・G・B と H・S・B で切り替える。
- H・S・B の値の求め方と、H・S・B から現在の色への変換を Java 版と同じにする。

## Capabilities

### Modified Capabilities

- `rgba-slider`: HSB 表示を加える。

## Impact

`src/slider.ts`、`src/toolbar.ts`、新しい `src/hsb.ts`、関連するテストと資料。
