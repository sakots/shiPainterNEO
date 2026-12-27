import { DENSITY } from "./airbrush";
import type { Brush, StrokeTarget } from "./brush";
import { createSoftBrush } from "./soft-brush";

/** サイズごとの打つ間隔（Java 版の線と比べて求めた値。覆焼と焼込で同じ） */
const SPACING = [1, 1, 1, 1, 1, 2, 2, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16];

/**
 * エアブラシと同じ筆で、打つたびに範囲の画素の R・G・B（`darken` なら「255 − 値」）を
 * 「1 + 重み × 0.74 ÷ 3 × A ÷ 255」倍して切り捨てる（255 まで）。現在の色と不透明度は使わない。
 */
const createScaleBrush = (target: StrokeTarget, darken: boolean): Brush => {
  const { data, width } = target;
  const strength = DENSITY * (target.alpha / 255);

  return createSoftBrush(target, SPACING[target.size]!, (x, y, kernel, x0, y0, x1, y1) => {
    const left = x + kernel.left;
    const top = y + kernel.top;
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const scale = 1 + kernel.weights[(py - top) * kernel.width + (px - left)]! * strength;
        const index = (py * width + px) * 4;
        for (let c = 0; c < 3; c++) {
          const value = data[index + c]!;
          data[index + c] = darken ? 255 - Math.floor((255 - value) * scale) : Math.floor(value * scale);
        }
      }
    }
  });
};

/** Java 版の覆焼。画素を明るくする。 */
export const createDodge = (target: StrokeTarget): Brush => createScaleBrush(target, false);

/** Java 版の焼込。覆焼を明暗を反転して行い、画素を暗くする。 */
export const createBurn = (target: StrokeTarget): Brush => createScaleBrush(target, true);
