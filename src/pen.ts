import { emptyRect, expandRect, type Brush, type Rect, type StrokeTarget } from "./brush";
import { PEN_MASKS } from "./pen-masks";

/** 押した位置から縦横ともこれより近い位置への動きは無視する */
const MIN_MOVE = 4;
/** 1 ドットを何回に分けて進むか */
const SUBSTEPS = 4;

/** 筆の範囲と重み */
interface Mask {
  left: number;
  top: number;
  width: number;
  height: number;
  /** 重み（0〜1） */
  weights: Float32Array;
}

const masks = new Map<number, Mask>();
const maskOf = (size: number): Mask => {
  let mask = masks.get(size);
  if (!mask) {
    const [left, top, width, encoded] = PEN_MASKS[size]!;
    const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
    mask = { left, top, width, height: bytes.length / width, weights: Float32Array.from(bytes, (v) => v / 255) };
    masks.set(size, mask);
  }
  return mask;
};

/** サイズ 15 以上で、位置の整数部分が何回変わるごとに打つか。0 は 1/4 ドット進むたびに打つ。 */
const spacingOf = (size: number) => (size <= 14 ? 0 : size <= 22 ? 1 : size <= 30 ? 2 : 3);

/**
 * Java 版のペン。押した位置から縦か横に 4 ドット以上離れた位置への動きだけを、直前に処理した位置から
 * 1/4 ドットずつ進んで描く。打つ位置の端数は周りの 4 ドットに分け、現在の色を「重み × (A − 2) ÷ 510」の
 * 不透明度で重ねる。下の色は拾わない。
 */
export function createPen(target: StrokeTarget): Brush {
  const { data, base, width, height, color, locked } = target;
  const mask = maskOf(target.size);
  const spacing = spacingOf(target.size);
  const strength = Math.max(0, target.alpha - 2) / 510;
  // 線の中で打った分の「残り」（1 − 不透明度の積）。線の開始時の画素にまとめて重ねる。
  const rest = new Float32Array(width * height).fill(1);
  let pressX = 0;
  let pressY = 0;
  let anchorX = 0;
  let anchorY = 0;

  /** (px, py) に打ち、重みを掛けた範囲を `dirty` に広げる */
  const stamp = (px: number, py: number, dirty: Rect) => {
    const ix = Math.floor(px);
    const iy = Math.floor(py);
    const fx = px - ix;
    const fy = py - iy;
    for (const [dx, wx] of [[0, 1 - fx], [1, fx]] as const) {
      for (const [dy, wy] of [[0, 1 - fy], [1, fy]] as const) {
        const share = wx * wy * strength;
        if (share === 0) continue;
        const left = ix + dx + mask.left;
        const top = iy + dy + mask.top;
        const x0 = Math.max(0, left);
        const y0 = Math.max(0, top);
        const x1 = Math.min(width, left + mask.width);
        const y1 = Math.min(height, top + mask.height);
        if (x0 >= x1 || y0 >= y1) continue;
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const weight = mask.weights[(y - top) * mask.width + (x - left)]!;
            if (weight !== 0) rest[y * width + x]! *= 1 - share * weight;
          }
        }
        expandRect(dirty, x0, y0, x1, y1);
      }
    }
  };

  /** `dirty` の画素を、線の開始時の画素に現在の色を 1 − 残りの不透明度で重ねた値にする */
  const compose = (dirty: Rect) => {
    for (let y = dirty.top; y < dirty.bottom; y++) {
      for (let x = dirty.left; x < dirty.right; x++) {
        const f = 1 - rest[y * width + x]!;
        if (f === 0 || locked?.[y * width + x]) continue;
        const index = (y * width + x) * 4;
        const a0 = base[index + 3]!;
        const a = a0 + (255 - a0) * f;
        for (let c = 0; c < 3; c++) {
          data[index + c] = Math.round((color[c]! * 255 * f + base[index + c]! * a0 * (1 - f)) / a);
        }
        data[index + 3] = Math.round(a);
      }
    }
  };

  return {
    down(x, y) {
      pressX = anchorX = x;
      pressY = anchorY = y;
    },
    move(_x0, _y0, x, y, area) {
      if (Math.max(Math.abs(x - pressX), Math.abs(y - pressY)) < MIN_MOVE) return;
      const dx = x - anchorX;
      const dy = y - anchorY;
      const total = Math.max(Math.abs(dx), Math.abs(dy)) * SUBSTEPS;
      // Java 版と同じく、単精度で 1/4 ドット分ずつ足す（斜めの線で縦横の整数部分が変わる時がずれる）
      const sx = Math.fround(dx / total);
      const sy = Math.fround(dy / total);
      const dirty = emptyRect();
      let px = anchorX;
      let py = anchorY;
      // 直前に進んだ位置の整数部分と、変わった回数
      let cellX = Math.floor(px);
      let cellY = Math.floor(py);
      let count = 0;
      for (let i = 0; i < total; i++, px = Math.fround(px + sx), py = Math.fround(py + sy)) {
        if (spacing === 0 || i === 0) {
          stamp(px, py, dirty);
          continue;
        }
        const nextX = Math.floor(px);
        const nextY = Math.floor(py);
        if (nextX === cellX && nextY === cellY) continue;
        cellX = nextX;
        cellY = nextY;
        if (++count < spacing) continue;
        count = 0;
        stamp(px, py, dirty);
      }
      anchorX = x;
      anchorY = y;
      if (dirty.left >= dirty.right) return;
      compose(dirty);
      expandRect(area, dirty.left, dirty.top, dirty.right, dirty.bottom);
    },
    up() {},
  };
}
