import type { FontStyle } from "./text";
import { TEXTURE_COUNT } from "./texture";
import { baseTool, maxSizeFor, type Tool } from "./toolbar";

/** 保管ペンに登録した設定。消しゴム系は `rgb` を、初めから入っているペンは `extras` を持たず、呼び出しても変えない。 */
export interface StoredPen {
  tool: Tool;
  rgb?: readonly [number, number, number];
  extras?: { mask: number; maskColor: string; filling: boolean; texture: number; font: FontStyle };
}

/** 保存する値の形を変えたら、番号を上げる */
const KEY = "shi-painter-neo-pens-1";

const integer = (value: unknown, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

/** 保存した値が今の版で使えるか */
function isPen(value: unknown): value is StoredPen {
  const { tool, rgb, extras } = (value ?? {}) as Partial<StoredPen>;
  const base = tool && baseTool(tool.id);
  if (!base || !integer(tool.alpha, 255) || !integer(tool.size, tool.maxSize)) return false;
  if (base.draw === null ? tool.draw !== null : !integer(tool.draw, 8)) return false;
  if (tool.maxSize !== base.maxSize && tool.maxSize !== maxSizeFor(base, tool.draw)) return false;
  if (rgb && !(Array.isArray(rgb) && rgb.length === 3 && rgb.every((channel) => integer(channel, 255)))) return false;
  if (!extras) return true;
  const { mask, maskColor, texture, font } = extras;
  return integer(mask, 2) && /^#[0-9a-f]{6}$/.test(maskColor) && integer(texture, TEXTURE_COUNT) && typeof font?.family === "string";
}

const read = (): unknown[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    // 保存を禁じたブラウザか、壊れた値
    return [];
  }
};

/** 枠の順に並んだ保存。使えない所は `undefined`。 */
export const loadPens = (): (StoredPen | undefined)[] => read().map((pen) => (isPen(pen) ? pen : undefined));

/** `index` 番目の枠を保存する。`undefined` なら消す。ほかのタブで保存した枠は残す。 */
export function savePen(index: number, pen: StoredPen | undefined): void {
  const pens = read();
  while (pens.length < index) pens.push(null);
  pens[index] = pen ?? null;
  try {
    localStorage.setItem(KEY, JSON.stringify(pens));
  } catch {
    // 保存できなくても、開いている間は使える
  }
}
