/** 幅 `width` の絵 `data` から、`rect` の範囲の画素を切り出す */
export function cutPixels(data: Uint8ClampedArray, width: number, rect: Rect): Uint8ClampedArray<ArrayBuffer> {
  const rowLength = (rect.right - rect.left) * 4;
  const part = new Uint8ClampedArray(rowLength * (rect.bottom - rect.top));
  for (let y = rect.top; y < rect.bottom; y++) {
    const start = (y * width + rect.left) * 4;
    part.set(data.subarray(start, start + rowLength), (y - rect.top) * rowLength);
  }
  return part;
}

/**
 * 範囲の画素を行ごとの区間 [start, end)（画素の位置 y × 幅 + x）で渡す。
 * border が 0 なら範囲全体、正なら外周から内側へ border ドットの枠だけ（枠が覆えば全体）。
 */
export function forEachRectangleSpan(
  rect: Rect, width: number, border: number, visit: (start: number, end: number) => void,
): void {
  const { left, top, right, bottom } = rect;
  const innerLeft = left + border;
  const innerRight = right - border;
  const innerTop = top + border;
  const innerBottom = bottom - border;
  const hasInterior = border > 0 && innerLeft < innerRight && innerTop < innerBottom;
  for (let y = top; y < bottom; y++) {
    const row = y * width;
    if (hasInterior && y >= innerTop && y < innerBottom) {
      visit(row + left, row + innerLeft);
      visit(row + innerRight, row + right);
    } else visit(row + left, row + right);
  }
}

/** 画素位置 start〜end（end は含まない）の横の並びを順に渡す。 */
export type SpanVisitor = (visit: (start: number, end: number) => void) => void;

/** `spans` から、`locked` が 1 の画素を除く。 */
export const unlockedSpans = (spans: SpanVisitor, locked: Uint8Array): SpanVisitor => (visit) =>
  spans((start, end) => {
    for (let position = start; position < end; position++) {
      if (locked[position]) continue;
      const first = position;
      while (position < end && !locked[position]) position++;
      visit(first, position);
    }
  });

/** Java 版の楕円に合わせて、半径に足す量。14 個の楕円を測って最も合う値。 */
const OVAL_RADIUS_MARGIN = 0.65;

/** 半径 rx・ry の楕円の各行（上から dy = −ry..ry）の、中心から端までのドット数。 */
function ellipseHalfWidths(rx: number, ry: number): Int32Array {
  const a = rx + OVAL_RADIUS_MARGIN;
  const b = ry + OVAL_RADIUS_MARGIN;
  const halves = new Int32Array(2 * ry + 1);
  for (let dy = -ry; dy <= ry; dy++) halves[dy + ry] = Math.min(rx, Math.floor(a * Math.sqrt(1 - (dy / b) ** 2)));
  return halves;
}

/**
 * 範囲に収まる楕円の行を上から順に渡す。偶数の幅・高さは 1 ドット狭くし、半径 0 なら何も渡さない。
 * `inset` を渡すと輪郭だけを渡す。穴は半径を `inset` 減らした楕円から、
 * 8 方向の隣のどれかが外になるドットを除いた形で、その半径が 0 なら穴を空けない。
 */
export function forEachEllipseSpan(
  rect: Rect, width: number, visit: (start: number, end: number) => void, inset?: number,
): void {
  const rx = Math.floor((rect.right - rect.left - 1) / 2);
  const ry = Math.floor((rect.bottom - rect.top - 1) / 2);
  if (rx < 1 || ry < 1) return;
  const cx = rect.left + rx;
  const cy = rect.top + ry;
  const outer = ellipseHalfWidths(rx, ry);
  const holeRy = inset === undefined ? 0 : ry - inset;
  const hole = inset !== undefined && rx - inset >= 1 && holeRy >= 1 ? ellipseHalfWidths(rx - inset, holeRy) : null;
  // 穴の行 dy の幅。8 方向の隣が穴に入るには、上下の行も同じ幅以上でなければならない
  const holeHalf = (dy: number) => {
    if (!hole || dy - 1 < -holeRy || dy + 1 > holeRy) return -1;
    return Math.min(hole[dy - 1 + holeRy]!, hole[dy + holeRy]!, hole[dy + 1 + holeRy]!) - 1;
  };
  for (let dy = -ry; dy <= ry; dy++) {
    const half = outer[dy + ry]!;
    const inner = holeHalf(dy);
    const row = (cy + dy) * width + cx;
    if (inner < 0) visit(row - half, row + half + 1);
    else {
      visit(row - half, row - inner);
      visit(row + inner + 1, row + half + 1);
    }
  }
}

/** Uint32Array で扱う透明な白の画素。 */
export const TRANSPARENT_PIXEL = 0x00ffffff;

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export const emptyRect = (): Rect => ({ left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });

/** `rect` を (left, top)〜(right, bottom) を含むよう広げる */
export const expandRect = (rect: Rect, left: number, top: number, right: number, bottom: number) => {
  rect.left = Math.min(rect.left, left);
  rect.top = Math.min(rect.top, top);
  rect.right = Math.max(rect.right, right);
  rect.bottom = Math.max(rect.bottom, bottom);
};

/** `data` の `index` の画素の上に、`color`（[r, g, b]）を不透明度 `f`（0〜1）で重ねる。下の色は拾わない。 */
export const blendOver = (data: Uint8ClampedArray, index: number, color: readonly number[], f: number) => {
  const a0 = data[index + 3]!;
  const a = a0 + (255 - a0) * f;
  for (let c = 0; c < 3; c++) {
    data[index + c] = Math.round((color[c]! * 255 * f + data[index + c]! * a0 * (1 - f)) / a);
  }
  data[index + 3] = Math.round(a);
};

/** 1 本の線で描く先と、描く色・不透明度・サイズ */
export interface StrokeTarget {
  /** 描く先のレイヤーの画素（RGBA） */
  data: Uint8ClampedArray;
  /** 線の開始時の画素 */
  base: Uint8ClampedArray;
  width: number;
  height: number;
  /** [r, g, b] */
  color: readonly number[];
  /** 0〜255 */
  alpha: number;
  size: number;
  /** 画素の位置ごとに、マスクで変えてはいけなければ 1。マスクが無ければ省く */
  locked?: Uint8Array | undefined;
}

/** ツールごとの描き方。打った範囲を `area` に広げる。 */
export interface Brush {
  /** 押した位置 (x, y) */
  down(x: number, y: number, area: Rect): void;
  /** 直前の位置 (x0, y0) から今の位置 (x, y) へ動かした */
  move(x0: number, y0: number, x: number, y: number, area: Rect): void;
  /** 離した */
  up(area: Rect): void;
}
