export const TEXTURE_TONES = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95] as const;
export const TEXTURE_PERIOD = 20;

// 4×4 の各順位を、さらに斜めにずらした 5×5 の順位に分ける。
// 20×20 の中で 0–399 が一度ずつ現れ、各濃度の画素数がちょうど合う。
const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function toneRank(x: number, y: number): number {
  const a = x >> 2;
  const b = y >> 2;
  return ORDER[(y & 3) * 4 + (x & 3)]! * 25 + ((a + 2 * b) % 5) * 5 + ((2 * a + b) % 5);
}

const patterns = [
  (x: number, y: number) => (x + y) % 5 === 0,
  (x: number, y: number) => (x + y) % 5 === 0 || (x - y) % 5 === 0,
  (x: number, y: number) => Math.abs((x % 5) - 2) + Math.abs((y % 5) - 2) <= 1,
  (x: number) => x % 4 < 2,
  (_x: number, y: number) => y % 4 < 2,
];

function repeat(mask: Uint8Array, start: number, filled: number, length: number): void {
  for (; filled < length; filled *= 2) {
    mask.copyWithin(start + filled, start, start + Math.min(filled, length - filled));
  }
}

/** テクスチャの番号の最大（0 はなし） */
export const TEXTURE_COUNT = TEXTURE_TONES.length + patterns.length;

/** キャンバスを原点とするテクスチャのマスク。1 は描かず、0 は描ける。 */
export function createTextureStencil(width: number, height: number): (id: number) => Uint8Array | undefined {
  let lastId = 0;
  let lastMask: Uint8Array | undefined;
  return (id) => {
    if (id === 0) return undefined;
    if (id === lastId) return lastMask;
    const tone = TEXTURE_TONES[id - 1];
    const pattern = patterns[id - TEXTURE_TONES.length - 1];
    if (tone === undefined && pattern === undefined) return undefined;
    const limit = (tone ?? 0) * 4;
    const draws = pattern ?? ((x: number, y: number) => toneRank(x, y) < limit);
    const mask = new Uint8Array(width * height);
    const columns = Math.min(width, TEXTURE_PERIOD);
    const rows = Math.min(height, TEXTURE_PERIOD);
    for (let y = 0; y < rows; y++) {
      const start = y * width;
      for (let x = 0; x < columns; x++) mask[start + x] = draws(x, y) ? 0 : 1;
      repeat(mask, start, columns, width);
    }
    repeat(mask, 0, rows * width, mask.length);
    lastId = id;
    lastMask = mask;
    return mask;
  };
}
