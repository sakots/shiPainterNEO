import type { Brush, Rect } from "./brush";

/** Java 版を測って求めた、曲線の 1 区間の分割数 */
const DIVISIONS = 4;

/** 一様な Catmull-Rom 曲線で、b から c へ向かう区間の t の位置（単精度） */
const catmullRom = (a: number, b: number, c: number, d: number, t: number) =>
  Math.fround(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t));

/**
 * なぞった点を通る曲線を `brush` で描く。
 * 3 点目を受け取ったら 1 つ前の区間を描き、離したら最後の区間を 4 分の 3 まで描く（Java 版と同じ）。
 */
export function createCurve(brush: Brush): Brush {
  const xs: number[] = [];
  const ys: number[] = [];
  let started = false;
  let lastX = 0;
  let lastY = 0;

  /** i 番目の点から次の点までの区間を、`end` 番目の分割点まで描く */
  const segment = (i: number, end: number, area: Rect) => {
    const a = Math.max(0, i - 1);
    const d = Math.min(xs.length - 1, i + 2);
    if (!started) {
      started = true;
      lastX = xs[i]!;
      lastY = ys[i]!;
      brush.down(lastX, lastY, area);
    }
    for (let k = 1; k <= end; k++) {
      const t = k / DIVISIONS;
      const x = catmullRom(xs[a]!, xs[i]!, xs[i + 1]!, xs[d]!, t);
      const y = catmullRom(ys[a]!, ys[i]!, ys[i + 1]!, ys[d]!, t);
      if (x === lastX && y === lastY) continue;
      brush.move(lastX, lastY, x, y, area);
      lastX = x;
      lastY = y;
    }
  };

  return {
    down(x, y) {
      xs.push(x);
      ys.push(y);
    },
    move(_x0, _y0, x, y, area) {
      xs.push(x);
      ys.push(y);
      if (xs.length >= 3) segment(xs.length - 3, DIVISIONS, area);
    },
    up(area) {
      if (xs.length >= 2) segment(xs.length - 2, DIVISIONS - 1, area);
      if (started) brush.up(area);
    },
  };
}
