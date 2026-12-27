import { TRANSPARENT_PIXEL, type Brush, type StrokeTarget } from "./brush";
import { createPencilStroke } from "./pencil";

/** 鉛筆と同じ形で、不透明度だけを 1 ストロークにつき一度減らす。 */
export function createEraser(target: StrokeTarget): Brush {
  const { data, alpha } = target;
  const pixels = new Uint32Array(data.buffer);
  return createPencilStroke(target, (position) => {
    const index = position * 4 + 3;
    const previous = data[index]!;
    const amount = Math.floor((previous * alpha) / 255);
    if (amount === 0) return false;
    if (amount === previous) pixels[position] = TRANSPARENT_PIXEL;
    else data[index] = previous - amount;
  });
}
