import type { Brush, StrokeTarget } from "./brush";
import { createSoftBrush } from "./soft-brush";

/** 重みに掛ける係数（Java 版で 1 回押した変化量が、水彩の A255 の変化量 = 重み ÷ 3 の約 0.74 倍） */
const DENSITY = 0.74 / 3;
/** サイズごとの打つ間隔（Java 版で線の濃さが繰り返すドット数） */
const SPACING = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 3, 3, 4, 5, 6, 7];

/** Java 版のエアブラシ。下の色は拾わず、現在の色を重みに応じた不透明度で重ねる。 */
export function createAirbrush(target: StrokeTarget): Brush {
  const { data, width, color } = target;
  const strength = DENSITY * (target.alpha / 255);

  return createSoftBrush(target, SPACING[target.size]!, (x, y, kernel, x0, y0, x1, y1) => {
    const left = x + kernel.left;
    const top = y + kernel.top;
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const f = kernel.weights[(py - top) * kernel.width + (px - left)]! * strength;
        if (f === 0) continue;
        const index = (py * width + px) * 4;
        const a0 = data[index + 3]!;
        const a = a0 + (255 - a0) * f;
        for (let c = 0; c < 3; c++) {
          data[index + c] = Math.round((color[c]! * 255 * f + data[index + c]! * a0 * (1 - f)) / a);
        }
        data[index + 3] = Math.round(a);
      }
    }
  });
}
