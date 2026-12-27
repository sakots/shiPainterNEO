import { TRANSPARENT_PIXEL, type Brush, type StrokeTarget } from "./brush";
import { createSoftBrush } from "./soft-brush";

/** Java 版を測って求めた、重みと A に掛ける係数。 */
const DENSITY = 0.248;

/** 筆を重ねるたびに、現在の不透明度を重みに応じて減らす。 */
export function createSoftEraser(target: StrokeTarget): Brush {
  const { data, width } = target;
  const pixels = new Uint32Array(data.buffer);
  const strength = DENSITY * target.alpha;
  return createSoftBrush(target, target.size < 15 ? 1 : 2, (x, y, kernel, x0, y0, x1, y1) => {
    const left = x + kernel.left;
    const top = y + kernel.top;
    let changed = false;
    for (let py = y0; py < y1; py++) {
      let pos = py * width + x0;
      let weight = (py - top) * kernel.width + x0 - left;
      for (let px = x0; px < x1; px++, pos++, weight++) {
        const index = pos * 4 + 3;
        const alpha = data[index]!;
        if (alpha === 0) continue;
        const density = kernel.weights[weight]! * strength;
        if (density < 1) continue;
        const next = alpha - Math.max(1, Math.floor((alpha * density) / 255));
        if (next === 0) pixels[pos] = TRANSPARENT_PIXEL;
        else data[index] = next;
        changed = true;
      }
    }
    if (!changed) return false;
  });
}
