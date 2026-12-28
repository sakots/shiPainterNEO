/** ツールの番号。動画（npch）にも記録するので、割り当てた番号は変えず、新しいツールは末尾に足す。 */
export const PENCIL = 0;
export const WATER = 1;
export const AIRBRUSH = 2;
export const PEN = 3;
export const EIN = 4;
export const MOSAIC = 5;
export const DODGE = 6;
export const BURN = 7;
export const BLUR = 8;
export const TEXT = 9;
export const MERGE = 10;
export const COPY = 11;
export const FLIP_HORIZONTAL = 12;
export const FLIP_VERTICAL = 13;
export const ROTATE = 14;
export const ERASER = 15;
export const SOFT_ERASER = 16;
export const RECT_ERASER = 17;
export const CLEAR = 18;

/** 番号順の、画面に出す名前 */
export const TOOL_LABELS: readonly string[] = [
  "鉛筆", "水彩", "エアブラシ", "ペン", "Ein", "モザイク",
  "覆い焼き", "焼き込み", "ぼかし", "ABC", "結合",
  "コピー", "左右反転", "上下反転", "傾け",
  "消しゴム", "薄消し", "四角消し", "全消し",
];
