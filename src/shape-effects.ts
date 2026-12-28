import type { SpanVisitor } from "./brush";
import { BLUR, BURN, DODGE, MOSAIC } from "./tools";

/** 図形で効果をかけるツール */
export const SHAPE_EFFECT_TOOLS: ReadonlySet<number> = new Set([MOSAIC, DODGE, BURN, BLUR]);

/**
 * Java 版と同じく、図形の画素（`spans` が上の行から順に、各行は左から渡す）に、ツール `tool` の効果を 1 回ずつかける。
 * `alpha` は選択中のツールの不透明度。
 */
export function applyShapeEffect(
  tool: number, data: Uint8ClampedArray, width: number, height: number, alpha: number, spans: SpanVisitor,
): void {
  const scale = 1 + alpha / 255;
  if (tool === DODGE || tool === BURN) {
    const darken = tool === BURN;
    spans((start, end) => {
      for (let i = start * 4; i < end * 4; i += 4) {
        for (let k = i; k < i + 3; k++) {
          data[k] = darken ? 255 - Math.floor((255 - data[k]!) * scale) : Math.floor(data[k]! * scale);
        }
      }
    });
    return;
  }
  if (tool === BLUR) {
    // 今の値（先にぼかした画素も含む）の周囲 3 × 3 の平均へ近づける
    spans((start, end) => {
      for (let position = start; position < end; position++) {
        const x = position % width;
        const y = (position - x) / width;
        const x0 = Math.max(0, x - 1);
        const y0 = Math.max(0, y - 1);
        const x1 = Math.min(width, x + 2);
        const y1 = Math.min(height, y + 2);
        const count = (x1 - x0) * (y1 - y0);
        for (let c = 0; c < 4; c++) {
          let sum = 0;
          for (let py = y0; py < y1; py++) {
            for (let px = x0; px < x1; px++) sum += data[(py * width + px) * 4 + c]!;
          }
          const index = position * 4 + c;
          const value = data[index]!;
          data[index] = value + Math.trunc(((Math.floor(sum / count) - value) * alpha) / 255);
        }
      }
    });
    return;
  }
  // モザイク: キャンバスの (2, 1) を起点に並ぶブロックの、かける前の平均に置き換える
  const block = Math.floor(alpha / 10) + 1;
  const source = data.slice();
  const averages = new Map<number, number[]>();
  const averageOf = (left: number, top: number) => {
    const key = top * width + left;
    let average = averages.get(key);
    if (!average) {
      const sum = [0, 0, 0, 0];
      const x0 = Math.max(0, left);
      const y0 = Math.max(0, top);
      const x1 = Math.min(width, left + block);
      const y1 = Math.min(height, top + block);
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          for (let c = 0; c < 4; c++) sum[c]! += source[(y * width + x) * 4 + c]!;
        }
      }
      const count = (x1 - x0) * (y1 - y0);
      average = sum.map((value) => Math.floor(value / count));
      averages.set(key, average);
    }
    return average;
  };
  spans((start, end) => {
    for (let position = start; position < end; position++) {
      const x = position % width;
      const y = (position - x) / width;
      data.set(averageOf(Math.floor((x - 2) / block) * block + 2, Math.floor((y - 1) / block) * block + 1), position * 4);
    }
  });
}
