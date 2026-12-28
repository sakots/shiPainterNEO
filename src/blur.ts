import { expandRect, type Brush, type Rect, type StrokeTarget } from "./brush";
import { PENCIL_SHAPES } from "./pencil-shapes";

/** サイズごとのぼかす間隔（Java 版の線と比べて求めた値。サイズ 0 は測れないので 1） */
const SPACING = [1, 1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6, 6, 7, 8, 9, 9, 10, 11, 13, 14, 16];
/** 押したときに、形の右端の列と下端の行を除くサイズ */
const TRIMMED_ON_PRESS = new Set([0, 2, 4]);

/**
 * Java 版の暈し（ぼかし）。鉛筆と同じ形の範囲を上の行から順に、各行は左から順に、
 * 各ドットの R・G・B・不透明度を 3 × 3 ドットの今の値の平均へ A ÷ 255 の割合で近づけて切り捨てる。
 * 押した位置で 1 回、動かしたら今の位置の手前まで 1 ドットずつ進んで数え、サイズごとの間隔で 1 回ぼかす。
 */
export function createBlur(target: StrokeTarget): Brush {
  const { data, width, height, locked } = target;
  const strength = target.alpha / 255;
  const [offsetX, offsetY, spans] = PENCIL_SHAPES[target.size]!;
  const rows = spans.length / 2;
  // 形の右端（押した位置からの相対位置、この列を含まない）
  let right = -Infinity;
  for (let row = 0; row < rows; row++) right = Math.max(right, offsetX + spans[row * 2]! + spans[row * 2 + 1]!);
  const spacing = SPACING[target.size]!;
  // 直前に数えたドットと、直前にぼかしてから数えたドットの数
  let lastX = 0;
  let lastY = 0;
  let count = 0;

  const smoothPixel = (x: number, y: number) => {
    if (locked?.[y * width + x]) return;
    const x0 = Math.max(0, x - 1);
    const y0 = Math.max(0, y - 1);
    const x1 = Math.min(width, x + 2);
    const y1 = Math.min(height, y + 2);
    const n = (x1 - x0) * (y1 - y0);
    const index = (y * width + x) * 4;
    for (let c = 0; c < 4; c++) {
      let sum = 0;
      for (let py = y0; py < y1; py++) {
        for (let px = x0; px < x1; px++) sum += data[(py * width + px) * 4 + c]!;
      }
      const value = data[index + c]!;
      data[index + c] = Math.floor(value + (sum / n - value) * strength);
    }
  };

  /** (x, y) を中心に 1 回ぼかす。`trim` なら形の右端の列と下端の行を除く。 */
  const smooth = (x: number, y: number, trim: boolean, area: Rect) => {
    const lastRow = trim ? rows - 1 : rows;
    const limit = trim ? x + right - 1 : Infinity;
    for (let row = 0; row < lastRow; row++) {
      const py = y + offsetY + row;
      if (py < 0 || py >= height) continue;
      const start = x + offsetX + spans[row * 2]!;
      const end = Math.min(start + spans[row * 2 + 1]!, limit, width);
      for (let px = Math.max(0, start); px < end; px++) smoothPixel(px, py);
      expandRect(area, start, py, end, py + 1);
    }
  };

  return {
    down(x, y, area) {
      lastX = x;
      lastY = y;
      count = 0;
      smooth(x, y, TRIMMED_ON_PRESS.has(target.size), area);
    },
    /** 直前の位置から今の位置の手前まで、鉛筆と同じく単精度で 1 ドットずつ足して切り捨てて進む */
    move(x0, y0, x, y, area) {
      const dx = x - x0;
      const dy = y - y0;
      const steps = Math.max(Math.abs(dx), Math.abs(dy));
      const sx = Math.fround(dx / steps);
      const sy = Math.fround(dy / steps);
      let fx = x0;
      let fy = y0;
      for (let i = 0; i < steps; i++) {
        const px = Math.floor(fx);
        const py = Math.floor(fy);
        fx = Math.fround(fx + sx);
        fy = Math.fround(fy + sy);
        if (px === lastX && py === lastY) continue;
        lastX = px;
        lastY = py;
        if (++count < spacing) continue;
        count = 0;
        smooth(px, py, false, area);
      }
    },
    up() {},
  };
}
