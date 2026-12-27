import { TRANSPARENT_PIXEL, type Rect } from "./brush";
import type { BlendMode } from "./layer-property";

export interface MergeLayer {
  data: Uint8ClampedArray;
  /** レイヤーの不透明度（0〜1）。 */
  opacity: number;
  /** この範囲で最初に画素が変わる直前のスナップショット。 */
  before?: Uint8ClampedArray;
}

/** 可視レイヤーの結合で重ねるレイヤー */
export interface VisibleLayer {
  data: Uint8ClampedArray;
  /** レイヤーの不透明度（0〜255） */
  alpha: number;
  mode: BlendMode;
}

/**
 * 乗算のレイヤーを、色 `c`・不透明度 `a0` の下地に重ねた色。Java 版を測って求めた近似式で、
 * 下地が不透明なら通常の乗算、透明なら画素の色 `p` になる。`a` は重ねた後の不透明度。
 */
const multiplyOver = (c: number, a0: number, p: number, A: number, a: number) => {
  const under = a0 / 255;
  const cover = A / 255;
  const uncovered = 1 - under;
  const kept = 255 * under * (1 - cover);
  const sum =
    kept * (c * under + 255 * uncovered * cover) +
    ((c * p) / 255) * (255 * cover * under + kept * uncovered) +
    p * uncovered * cover * (255 - kept);
  return Math.trunc(sum / a);
};

/**
 * Java 版の可視レイヤーの結合と同じく、透明から始めて `layers` を下から順に重ねた画素を返す。
 * 背景色は含めない。
 */
export function mergeVisibleLayers(layers: readonly VisibleLayer[], size: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(size * 4);
  new Uint32Array(out.buffer).fill(TRANSPARENT_PIXEL);
  for (let i = 0; i < out.length; i += 4) {
    let a = 0;
    for (const { data, alpha, mode } of layers) {
      const A = Math.trunc((data[i + 3]! * alpha) / 255);
      if (A === 0) continue;
      const next = a + Math.trunc(((255 - a) * A) / 255);
      for (let k = i; k < i + 3; k++) {
        const c = out[k]!;
        const p = data[k]!;
        out[k] =
          mode === "multiply"
            ? multiplyOver(c, a, p, A, next)
            : c + Math.trunc((((mode === "reverse" ? 255 - p : p) - c) * A) / next);
      }
      a = next;
    }
    out[i + 3] = a;
  }
  return out;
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
