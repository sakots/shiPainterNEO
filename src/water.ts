import { expandRect, type Brush, type Rect, type StrokeTarget } from "./brush";
import { WATER_KERNELS } from "./water-kernels";

/** 重みの最大値（表の 85 が重み 1） */
const FULL_WEIGHT = 85;
/** これより近い動きは無視する（縦横のドット数） */
const MIN_MOVE = 4;

interface Kernel {
  left: number;
  top: number;
  width: number;
  height: number;
  /** 重み（0〜1）。0 は筆の外。 */
  weights: Float32Array;
}

const kernels = new Map<number, Kernel>();
const kernelOf = (size: number): Kernel => {
  let kernel = kernels.get(size);
  if (!kernel) {
    const [left, top, width, encoded] = WATER_KERNELS[size]!;
    const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
    kernel = { left, top, width, height: bytes.length / width, weights: Float32Array.from(bytes, (v) => v / FULL_WEIGHT) };
    kernels.set(size, kernel);
  }
  return kernel;
};

/**
 * Java 版の水彩。打つたびに筆の範囲の平均の色（不透明度を含む）を拾って現在の色へ寄せ、
 * 範囲の画素を重みに応じてその色へ近づける。
 */
export function createWater(target: StrokeTarget): Brush {
  const { data, width, height, color } = target;
  const kernel = kernelOf(target.size);
  const a = target.alpha / 255;
  // 拾った色を現在の色へ寄せる割合と、画素を近づける割合
  const mix = a / 3;
  const strength = Math.pow(a, 1.1);
  // 現在の色（不透明）
  const pen = [color[0]!, color[1]!, color[2]!, 255];
  // 直前に打った位置と、直前に処理した位置
  let stamped: [number, number] | null = null;
  let anchor: [number, number] = [0, 0];

  const stamp = (x: number, y: number, area: Rect) => {
    stamped = [x, y];
    const left = x + kernel.left;
    const top = y + kernel.top;
    const x0 = Math.max(0, left);
    const y0 = Math.max(0, top);
    const x1 = Math.min(width, left + kernel.width);
    const y1 = Math.min(height, top + kernel.height);
    if (x0 >= x1 || y0 >= y1) return;
    // 筆の範囲の平均（r, g, b, a）
    const sum = [0, 0, 0, 0];
    let count = 0;
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        if (kernel.weights[(py - top) * kernel.width + (px - left)] === 0) continue;
        const index = (py * width + px) * 4;
        for (let c = 0; c < 4; c++) sum[c]! += data[index + c]!;
        count++;
      }
    }
    if (count === 0) return;
    const goal = sum.map((value, c) => value / count + (pen[c]! - value / count) * mix);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const weight = kernel.weights[(py - top) * kernel.width + (px - left)]!;
        if (weight === 0) continue;
        const index = (py * width + px) * 4;
        const k = weight * strength;
        for (let c = 0; c < 4; c++) {
          const value = data[index + c]!;
          data[index + c] = Math.round(value + (goal[c]! - value) * k);
        }
      }
    }
    expandRect(area, x0, y0, x1, y1);
  };

  return {
    down(x, y, area) {
      anchor = [x, y];
      stamp(x, y, area);
    },
    /** 直前に処理した位置から縦横 4 ドット以上離れたら、その間を今の位置の手前まで打つ */
    move(_x0, _y0, x, y, area) {
      const [ax, ay] = anchor;
      const dx = x - ax;
      const dy = y - ay;
      const steps = Math.max(Math.abs(dx), Math.abs(dy));
      if (steps < MIN_MOVE) return;
      const sx = Math.fround(dx / steps);
      const sy = Math.fround(dy / steps);
      let fx = ax;
      let fy = ay;
      for (let i = 0; i < steps; i++) {
        const px = Math.floor(fx);
        const py = Math.floor(fy);
        if (!stamped || stamped[0] !== px || stamped[1] !== py) stamp(px, py, area);
        fx = Math.fround(fx + sx);
        fy = Math.fround(fy + sy);
      }
      anchor = [x, y];
    },
    up() {},
  };
}
