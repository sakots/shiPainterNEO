import type { Brush, Rect, StrokeTarget } from "./brush";
import { WATER_KERNELS } from "./water-kernels";

/** 表の重みの最大値（85 が重み 1） */
const FULL_WEIGHT = 85;
/** これより近い動きは無視する（縦横のドット数） */
const MIN_MOVE = 4;

/** 筆の範囲と重み */
export interface Kernel {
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

/** 筆を (x, y) に打つ処理。範囲はキャンバス内に収めてある。画素を変更しなければ false を返せる。 */
export type Paint = (x: number, y: number, kernel: Kernel, x0: number, y0: number, x1: number, y1: number) => void | false;

/**
 * Java 版の水彩・エアブラシに共通の打ち方。押した位置に打ち、直前に処理した位置から縦横 4 ドット以上
 * 離れたら、その間を今の位置の手前まで 1 ドットずつ進み、`spacing` ドットごとに打つ。数は動きをまたいで続ける。
 */
export function createSoftBrush(target: StrokeTarget, spacing: number, paint: Paint): Brush {
  const { data, base, width, height, locked } = target;
  const kernel = kernelOf(target.size);
  // 直前に進んだドットと、直前に処理した位置
  let visited: [number, number] = [0, 0];
  let anchor: [number, number] = [0, 0];
  // 直前に打ってから進んだドット数
  let count = 0;

  const stamp = (x: number, y: number, area: Rect) => {
    const left = x + kernel.left;
    const top = y + kernel.top;
    const x0 = Math.max(0, left);
    const y0 = Math.max(0, top);
    const x1 = Math.min(width, left + kernel.width);
    const y1 = Math.min(height, top + kernel.height);
    if (x0 >= x1 || y0 >= y1) return;
    if (paint(x, y, kernel, x0, y0, x1, y1) === false) return;
    if (locked) {
      // マスクされた画素を戻す。次に打つときに拾う色も変えない
      for (let py = y0; py < y1; py++) {
        for (let position = py * width + x0; position < py * width + x1; position++) {
          if (locked[position]) data.set(base.subarray(position * 4, position * 4 + 4), position * 4);
        }
      }
    }
    area.left = Math.min(area.left, x0);
    area.top = Math.min(area.top, y0);
    area.right = Math.max(area.right, x1);
    area.bottom = Math.max(area.bottom, y1);
  };

  return {
    down(x, y, area) {
      anchor = [x, y];
      visited = [x, y];
      count = 0;
      stamp(x, y, area);
    },
    move(_x0, _y0, x, y, area) {
      const [ax, ay] = anchor;
      const dx = x - ax;
      const dy = y - ay;
      const steps = Math.max(Math.abs(dx), Math.abs(dy));
      if (steps < MIN_MOVE) return;
      // 鉛筆と同じく、単精度で 1 ドットずつ足して切り捨てる
      const sx = Math.fround(dx / steps);
      const sy = Math.fround(dy / steps);
      let fx = ax;
      let fy = ay;
      for (let i = 0; i < steps; i++) {
        const px = Math.floor(fx);
        const py = Math.floor(fy);
        if (px !== visited[0] || py !== visited[1]) {
          visited = [px, py];
          if (++count >= spacing) {
            count = 0;
            stamp(px, py, area);
          }
        }
        fx = Math.fround(fx + sx);
        fy = Math.fround(fy + sy);
      }
      anchor = [x, y];
    },
    up() {},
  };
}
