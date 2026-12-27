import { TRANSPARENT_PIXEL, type Brush, type Rect, type StrokeTarget } from "./brush";
import { createPencilStroke } from "./pencil";

const erasedAlpha = (previous: number, alpha: number) => Math.floor((previous * alpha) / 255);

/** 鉛筆と同じ形で、不透明度だけを 1 ストロークにつき一度減らす。 */
export function createEraser(target: StrokeTarget): Brush {
  const { data, alpha } = target;
  const pixels = new Uint32Array(data.buffer);
  return createPencilStroke(target, (position) => {
    const index = position * 4 + 3;
    const previous = data[index]!;
    const amount = erasedAlpha(previous, alpha);
    if (amount === 0) return false;
    if (amount === previous) pixels[position] = TRANSPARENT_PIXEL;
    else data[index] = previous - amount;
  });
}

/** 囲んだ範囲を一度だけ消す。border が 0 なら中も消し、正なら内側に枠線を引く。 */
export function eraseRectangle(
  data: Uint8ClampedArray, width: number, rect: Rect, alpha: number, border: number, beforeErase: () => void,
): void {
  if (alpha === 0) return;
  const { left, top, right, bottom } = rect;
  const innerLeft = left + border;
  const innerRight = right - border;
  const innerTop = top + border;
  const innerBottom = bottom - border;
  const hasInterior = border > 0 && innerLeft < innerRight && innerTop < innerBottom;
  const pixels = new Uint32Array(data.buffer);
  let changed = false;
  const eraseSpan = (start: number, end: number) => {
    for (let position = start; position < end; position++) {
      const index = position * 4 + 3;
      const previous = data[index]!;
      const amount = erasedAlpha(previous, alpha);
      if (amount === 0) continue;
      if (!changed) {
        beforeErase();
        changed = true;
      }
      if (amount === previous) pixels[position] = TRANSPARENT_PIXEL;
      else data[index] = previous - amount;
    }
  };
  for (let y = top; y < bottom; y++) {
    const row = y * width;
    if (hasInterior && y >= innerTop && y < innerBottom) {
      eraseSpan(row + left, row + innerLeft);
      eraseSpan(row + innerRight, row + right);
    } else eraseSpan(row + left, row + right);
  }
}
