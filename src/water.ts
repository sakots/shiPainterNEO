import type { Brush, StrokeTarget } from "./brush";
import { createSoftBrush } from "./soft-brush";

/**
 * Java 版の水彩。打つたびに筆の範囲の平均の色（不透明度を含む）を拾って現在の色へ寄せ、
 * 範囲の画素を重みに応じてその色へ近づける。1 ドットごとに打つ。
 */
export function createWater(target: StrokeTarget): Brush {
  const { data, width, color, locked } = target;
  const a = target.alpha / 255;
  // 拾った色を現在の色へ寄せる割合と、画素を近づける割合
  const mix = a / 3;
  const strength = Math.pow(a, 1.05);
  // 現在の色（不透明）
  const pen = [color[0]!, color[1]!, color[2]!, 255];

  return createSoftBrush(target, 1, (x, y, kernel, x0, y0, x1, y1) => {
    const left = x + kernel.left;
    const top = y + kernel.top;
    // 筆の範囲の平均（r, g, b, a）
    const sum = [0, 0, 0, 0];
    let count = 0;
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        if (kernel.weights[(py - top) * kernel.width + (px - left)] === 0) continue;
        // Java 版と同じく、マスクされた画素の色は拾わない
        if (locked?.[py * width + px]) continue;
        const index = (py * width + px) * 4;
        for (let c = 0; c < 4; c++) sum[c]! += data[index + c]!;
        count++;
      }
    }
    if (count === 0) return;
    const goal = sum.map((value, c) => value / count + (pen[c]! - value / count) * mix);
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const weight = kernel.weights[(py - top) * kernel.width + (px - left)]!;
        if (weight === 0) continue;
        const index = (py * width + px) * 4;
        const k = weight * strength;
        for (let c = 0; c < 4; c++) {
          const value = data[index + c]!;
          data[index + c] = Math.round(value + (goal[c]! - value) * k);
        }
      }
    }
  });
}
