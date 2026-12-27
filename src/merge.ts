import type { Rect } from "./brush";
import type { BlendMode } from "./layer-property";

/** 結合で重ねるレイヤー */
export interface MergeLayer {
  data: Uint8ClampedArray;
  /** レイヤーの不透明度（0〜255） */
  alpha: number;
  mode: BlendMode;
  /** 範囲の結合で、最初に画素が変わる直前のスナップショット。 */
  before?: Uint8ClampedArray;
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
 * Java 版の結合と同じく、透明から始めて `layers` の画素 `i` を下から順に重ね、`out` の `o` に書く。
 * 背景色は含めない。`useMode` が偽なら合成方法を使わず、すべてノーマルとして重ねる。
 */
const mergePixel = (layers: readonly MergeLayer[], i: number, out: Uint8ClampedArray, o: number, useMode: boolean) => {
  out[o] = out[o + 1] = out[o + 2] = 255;
  let a = 0;
  for (const { data, alpha, mode } of layers) {
    const A = Math.trunc((data[i + 3]! * alpha) / 255);
    if (A === 0) continue;
    const next = a + Math.trunc(((255 - a) * A) / 255);
    const blend = useMode ? mode : "normal";
    for (let k = 0; k < 3; k++) {
      const c = out[o + k]!;
      const p = data[i + k]!;
      out[o + k] =
        blend === "multiply"
          ? multiplyOver(c, a, p, A, next)
          : c + Math.trunc((((blend === "reverse" ? 255 - p : p) - c) * A) / next);
    }
    a = next;
  }
  out[o + 3] = a;
};

/** 可視レイヤーの結合で、`layers` を合成方法に従って重ねた画素を返す。 */
export function mergeVisibleLayers(layers: readonly MergeLayer[], size: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(size * 4);
  for (let i = 0; i < out.length; i += 4) mergePixel(layers, i, out, i, true);
  return out;
}

/** 範囲の結合で、`rect` の中を合成方法を使わずに重ねて結合先に置き、結合先以外の対象画素を透明に戻す。 */
export function mergeRectangle(
  rect: Rect,
  width: number,
  layers: readonly MergeLayer[],
  destination: MergeLayer,
  snapshot: (data: Uint8ClampedArray) => Uint8ClampedArray,
): void {
  const target = destination.data;
  const merged = new Uint8ClampedArray(4);
  for (let y = rect.top; y < rect.bottom; y++) {
    let i = (y * width + rect.left) * 4;
    for (let x = rect.left; x < rect.right; x++, i += 4) {
      mergePixel(layers, i, merged, 0, false);
      for (const layer of layers) {
        const { data } = layer;
        if (layer === destination || (data[i + 3] === 0 && data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255)) continue;
        layer.before ??= snapshot(data);
        data[i] = data[i + 1] = data[i + 2] = 255;
        data[i + 3] = 0;
      }
      if (merged[0] === target[i] && merged[1] === target[i + 1] && merged[2] === target[i + 2] && merged[3] === target[i + 3]) continue;
      destination.before ??= snapshot(target);
      target.set(merged, i);
    }
  }
}
