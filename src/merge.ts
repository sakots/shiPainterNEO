import type { Rect } from "./brush";

export interface MergeLayer {
  data: Uint8ClampedArray;
  /** レイヤーの不透明度（0〜1）。 */
  opacity: number;
  /** この範囲で最初に画素が変わる直前のスナップショット。 */
  before?: Uint8ClampedArray;
}

/** 背景なしで下から上へ合成し、結合先以外の対象画素を透明に戻す。 */
export function mergeRectangle(
  rect: Rect,
  width: number,
  layers: readonly MergeLayer[],
  destination: MergeLayer,
  snapshot: (data: Uint8ClampedArray) => Uint8ClampedArray,
): void {
  const target = destination.data;
  for (let y = rect.top; y < rect.bottom; y++) {
    let i = (y * width + rect.left) * 4;
    for (let x = rect.left; x < rect.right; x++, i += 4) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (const layer of layers) {
        const { data, opacity } = layer;
        const alpha = data[i + 3]!;
        const red = data[i]!;
        const green = data[i + 1]!;
        const blue = data[i + 2]!;
        if (alpha !== 0) {
          const k = (alpha / 255) * opacity;
          const rest = 1 - k;
          r = red * k + r * rest;
          g = green * k + g * rest;
          b = blue * k + b * rest;
          a = k + a * rest;
        }
        if (layer === destination || (alpha === 0 && red === 255 && green === 255 && blue === 255)) continue;
        layer.before ??= snapshot(data);
        data[i] = data[i + 1] = data[i + 2] = 255;
        data[i + 3] = 0;
      }
      const alpha = Math.round(a * 255);
      const red = alpha ? Math.round(r / a) : 255;
      const green = alpha ? Math.round(g / a) : 255;
      const blue = alpha ? Math.round(b / a) : 255;
      if (alpha === target[i + 3] && red === target[i] && green === target[i + 1] && blue === target[i + 2]) continue;
      destination.before ??= snapshot(target);
      target[i] = red;
      target[i + 1] = green;
      target[i + 2] = blue;
      target[i + 3] = alpha;
    }
  }
}
