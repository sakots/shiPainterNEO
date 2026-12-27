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
