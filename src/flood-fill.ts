import type { Rect } from "./brush";

/** 塗る範囲。`spans` は画素位置の [始め, 終わり（含まない）] の組を並べたもの。 */
export interface FloodRegion {
  spans: number[];
  rect: Rect;
}

/**
 * (x, y) の画素と RGBA が同じ画素が上下左右につながる範囲を探す。
 * 不透明度 0 の画素は、色にかかわらず同じとみなす。
 */
export function findFloodRegion(pixels: Uint32Array, width: number, height: number, x: number, y: number): FloodRegion {
  const target = pixels[y * width + x]!;
  const transparent = target >>> 24 === 0;
  const same = (position: number) => {
    const pixel = pixels[position]!;
    return transparent ? pixel >>> 24 === 0 : pixel === target;
  };
  const visited = new Uint8Array(width * height);
  const spans: number[] = [];
  const rect: Rect = { left: x, top: y, right: x + 1, bottom: y + 1 };
  const seeds = [y * width + x];
  while (seeds.length > 0) {
    const seed = seeds.pop()!;
    if (visited[seed]) continue;
    const row = Math.floor(seed / width);
    const rowStart = row * width;
    let start = seed;
    let end = seed + 1;
    while (start > rowStart && !visited[start - 1] && same(start - 1)) start--;
    while (end < rowStart + width && !visited[end] && same(end)) end++;
    visited.fill(1, start, end);
    spans.push(start, end);
    rect.left = Math.min(rect.left, start - rowStart);
    rect.right = Math.max(rect.right, end - rowStart);
    rect.top = Math.min(rect.top, row);
    rect.bottom = Math.max(rect.bottom, row + 1);
    // 上下の行で、この範囲に接する並びの始めを 1 つずつ種にする
    for (const next of [row - 1, row + 1]) {
      if (next < 0 || next >= height) continue;
      const offset = (next - row) * width;
      let inRun = false;
      for (let position = start + offset; position < end + offset; position++) {
        const fillable = !visited[position] && same(position);
        if (fillable && !inRun) seeds.push(position);
        inRun = fillable;
      }
    }
  }
  return { spans, rect };
}
