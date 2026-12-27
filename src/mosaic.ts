import type { Brush, StrokeTarget } from "./brush";
import { createPencilStroke } from "./pencil";

/**
 * Java 版のﾓｻﾞｲｸ。鉛筆と同じドットを、そのドットを含むブロックの色に置き換える。
 * ブロックは「A ÷ 10 の切り捨て + 1」ドット四方で、キャンバスの (1, 1) を起点に並ぶ。
 * 色は線の開始時のブロックの R・G・B・不透明度それぞれの平均（切り捨て）。透明なドットも白として数える。
 * Java 版は不透明度を平均せず合計の下位 8 ビットにしていて絵が透けるが、それは再現しない。
 */
export function createMosaic(target: StrokeTarget): Brush {
  const { data, base, width, height } = target;
  const block = Math.floor(target.alpha / 10) + 1;
  // ブロックの左上の位置ごとの平均の色（RGBA）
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
          const index = (y * width + x) * 4;
          for (let c = 0; c < 4; c++) sum[c]! += base[index + c]!;
        }
      }
      const count = (x1 - x0) * (y1 - y0);
      average = sum.map((value) => Math.floor(value / count));
      averages.set(key, average);
    }
    return average;
  };

  return createPencilStroke(target, (position) => {
    const x = position % width;
    const y = (position - x) / width;
    const left = Math.floor((x - 1) / block) * block + 1;
    const top = Math.floor((y - 1) / block) * block + 1;
    data.set(averageOf(left, top), position * 4);
  });
}
