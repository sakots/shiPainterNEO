import { forEachRectangleSpan, TRANSPARENT_PIXEL, type Brush, type Rect, type StrokeTarget } from "./brush";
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
  const pixels = new Uint32Array(data.buffer);
  let changed = false;
  forEachRectangleSpan(rect, width, border, (start, end) => {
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
  });
}
