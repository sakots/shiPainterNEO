import { createAirbrush } from "./airbrush";
import { createBlur } from "./blur";
import type { Brush, StrokeTarget } from "./brush";
import { createCurve } from "./curve";
import { createBurn, createDodge } from "./dodge";
import { createEin } from "./ein";
import { createEraser } from "./eraser";
import { createLine } from "./line";
import { createMosaic } from "./mosaic";
import { createPen } from "./pen";
import { createPencil } from "./pencil";
import { createSoftEraser } from "./soft-eraser";
import { rgb } from "./surface";
import { CURVE, LINE } from "./toolbar";
import {
  AIRBRUSH, BLUR, BURN, DODGE, EIN, ERASER, MOSAIC, PEN, PENCIL, RECT_ERASER, SOFT_ERASER, WATER,
} from "./tools";
import { createWater } from "./water";

/** 手書きで描けるツールの番号 → 筆 */
export const BRUSHES: Record<number, (target: StrokeTarget) => Brush> = {
  [PENCIL]: createPencil,
  [WATER]: createWater,
  [AIRBRUSH]: createAirbrush,
  [PEN]: createPen,
  [EIN]: createEin,
  [MOSAIC]: createMosaic,
  [DODGE]: createDodge,
  [BURN]: createBurn,
  [BLUR]: createBlur,
  [ERASER]: createEraser,
  [SOFT_ERASER]: createSoftEraser,
  [RECT_ERASER]: createEraser,
};

/** マスクの色（`#rrggbb`）と、逆マスクかどうか */
export interface Mask {
  color: string;
  reverse: boolean;
}

/** 1 本の線の描き方 */
export interface StrokeStyle {
  /** `src/tools.ts` の番号 */
  tool: number;
  /** 描画方法（`FREEHAND`・`CURVE`・`LINE`） */
  draw: number;
  /** `#rrggbb` */
  color: string;
  /** 0〜255 */
  alpha: number;
  size: number;
  mask: Mask | null;
}

/** マスクかテクスチャで変えてはいけない画素に 1 を入れた表。色マスクでは透明な画素を白とみなす。 */
export function lockedPixels(data: Uint8ClampedArray, mask: Mask | null, texture?: Uint8Array): Uint8Array | undefined {
  if (!mask) return texture;
  const [red, green, blue] = rgb(mask.color);
  const white = red === 255 && green === 255 && blue === 255;
  const locked = new Uint8Array(data.length / 4);
  for (let position = 0, index = 0; position < locked.length; position++, index += 4) {
    const matches = data[index + 3] === 0
      ? white
      : data[index] === red && data[index + 1] === green && data[index + 2] === blue;
    if (matches !== mask.reverse || texture?.[position]) locked[position] = 1;
  }
  return locked;
}

/** 幅 `width` のレイヤーの画素 `data` に、`style` で 1 本の線を描く準備をする。 */
export function beginStroke(style: StrokeStyle, data: Uint8ClampedArray, width: number, texture?: Uint8Array): { brush: Brush; target: StrokeTarget } {
  const { tool, draw, color, alpha, size, mask } = style;
  const height = data.length / 4 / width;
  const target = { data, base: data.slice(), width, height, color: rgb(color), alpha, size, locked: lockedPixels(data, mask, texture) };
  const base = BRUSHES[tool]!(target);
  return { target, brush: draw === CURVE ? createCurve(base) : draw === LINE ? createLine(base) : base };
}
