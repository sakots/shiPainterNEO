import { expandRect, type Brush, type Rect, type StrokeTarget } from "./brush";

/** neo と同じ筆の形。d × d の格子のうち、ドットの中心が直径 d の円に入るもの（d = 3, 5 は一部を除く）。 */
const roundShape = (d: number) => {
  const shape = new Uint8Array(d * d);
  for (let y = 0; y < d; y++) {
    for (let x = 0; x < d; x++) {
      const dx = x + 0.5 - d / 2;
      const dy = y + 0.5 - d / 2;
      shape[y * d + x] = dx * dx + dy * dy <= (d * d) / 4 ? 1 : 0;
    }
  }
  const removed = d === 3 ? [0, 2, 6, 8] : d === 5 ? [1, 3, 5, 9, 15, 19, 21, 23] : [];
  for (const index of removed) shape[index] = 0;
  return shape;
};

/** neo の水彩の不透明度（0〜1）。A が 255 なら 1。 */
const brushAlpha = (alpha: number) => {
  const a = alpha / 255;
  if (a >= 1) return 1;
  return Math.min(1, Math.max(0, -0.00056 * a + 0.0042 / (1 - a) - 0.0042));
};

/** neo の水彩（PaintBBS 方式）。打つたびに色を重ね、1 本の線の中でも重なったところは濃くなる。 */
export function createWater(target: StrokeTarget): Brush {
  const { data, width, height, color, alpha } = target;
  const d = Math.max(1, target.size);
  const shape = roundShape(d);
  const half = Math.floor(d / 2);
  const a1Base = brushAlpha(alpha);
  // 1/255 に満たない不透明度の持ち越し
  let error = 0;
  // 直前の線の両端
  let previous: readonly [number, number, number, number] | null = null;

  const alphaOfStamp = () => {
    if (a1Base >= 1 / 255) return a1Base;
    error += a1Base;
    let a1 = 0;
    while (error > 1 / 255) {
      a1 = 1 / 255;
      error -= 1 / 255;
    }
    return a1;
  };

  const stamp = (x: number, y: number, area: Rect) => {
    const a1 = alphaOfStamp();
    if (a1 === 0) return;
    const left = x - half;
    const top = y - half;
    const a1x = Math.max(a1, 1 / 255);
    for (let row = 0; row < d; row++) {
      const py = top + row;
      if (py < 0 || py >= height) continue;
      for (let column = 0; column < d; column++) {
        const px = left + column;
        if (px < 0 || px >= width || !shape[row * d + column]) continue;
        const index = (py * width + px) * 4;
        const a0 = data[index + 3]! / 255;
        const a = a0 + a1 - a0 * a1;
        for (let c = 0; c < 3; c++) {
          const c0 = data[index + c]!;
          const c1 = color[c]!;
          const mixed = (c1 * a1x + c0 * a0) / (a0 + a1x);
          // 新しい色の側へ丸める
          data[index + c] = c1 > c0 ? Math.ceil(mixed) : Math.floor(mixed);
        }
        data[index + 3] = Math.ceil(a * 255);
      }
    }
    expandRect(area, left, top, left + d, top + d);
  };

  /** (x0, y0) から (x1, y1) まで Bresenham で進み、直前の線の両端と同じドット以外に打つ */
  const line = (x0: number, y0: number, x1: number, y1: number, area: Rect) => {
    error = 0;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = (dx > dy ? dx : -dy) / 2;
    let x = x0;
    let y = y0;
    for (;;) {
      const onPrevious =
        previous !== null &&
        ((previous[0] === x && previous[1] === y) || (previous[2] === x && previous[3] === y));
      if (!onPrevious) stamp(x, y, area);
      if (x === x1 && y === y1) break;
      const e2 = err;
      if (e2 > -dx) {
        err -= dy;
        x += sx;
      }
      if (e2 < dy) {
        err += dx;
        y += sy;
      }
    }
    previous = [x0, y0, x1, y1];
  };

  return {
    down(x, y, area) {
      // neo と同じく、A が 255 のときだけ押した位置に打つ
      if (alpha >= 255) line(x, y, x, y, area);
    },
    move(x0, y0, x, y, area) {
      // neo と同じく、今の位置から直前の位置へ進む
      line(x, y, x0, y0, area);
    },
    up() {
      previous = null;
    },
  };
}
