/// <reference lib="es2022.intl" />

import { blendOver, type Rect } from "./brush";
import { messages } from "./i18n";

export interface FontStyle {
  family: string;
  bold: boolean;
  italic: boolean;
  vertical: boolean;
}

export const DEFAULT_FONT: Readonly<FontStyle> = {
  family: "Arial, sans-serif", bold: false, italic: false, vertical: false,
};

export interface TextInput {
  open(x: number, y: number): void;
  cancel(): void;
}

/** 確定前の入力欄はキャンバスの画素と分けて扱う。 */
export function createTextInput(canvas: HTMLCanvasElement, commit: (text: string, x: number, y: number) => void): TextInput {
  const container = canvas.closest<HTMLElement>("#neo-container")!;
  const input = document.createElement("input");
  input.id = "neo-text-input";
  input.type = "text";
  input.setAttribute("aria-label", messages().textInput);
  input.enterKeyHint = "done";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.hidden = true;
  container.append(input);

  let x = 0;
  let y = 0;
  const cancel = () => {
    input.hidden = true;
    input.value = "";
    input.blur();
  };
  input.addEventListener("keydown", (event) => {
    // 一部のブラウザーは IME の変換確定で isComposing を先に解除する。
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    const text = input.value;
    cancel();
    if (event.key === "Enter" && text.trim()) commit(text, x, y);
  });

  return {
    open(px: number, py: number) {
      x = px;
      y = py;
      input.hidden = false;
      // 入力欄は拡大しないので、キャンバスの外に置いて画面上の位置に合わせる
      const shown = canvas.getBoundingClientRect();
      const area = container.getBoundingClientRect();
      const scale = shown.width / canvas.width || 1;
      const left = Math.min(shown.left - area.left + x * scale, container.clientWidth - input.offsetWidth);
      const top = Math.min(
        shown.top - area.top + y * scale - input.offsetHeight, container.clientHeight - input.offsetHeight,
      );
      input.style.left = `${Math.max(0, left)}px`;
      input.style.top = `${Math.max(0, top)}px`;
      input.focus({ preventScroll: true });
    },
    cancel,
  };
}

let segmenter: Intl.Segmenter | undefined;

/** 横書き全体または縦書きの一文字について、画面内に見える字形の範囲を足す。 */
function includeInk(rect: Rect, metrics: TextMetrics, x: number, y: number, width: number, height: number): boolean {
  const { actualBoundingBoxLeft: l, actualBoundingBoxRight: r, actualBoundingBoxAscent: a, actualBoundingBoxDescent: d } = metrics;
  if (l + r <= 0 || a + d <= 0) return false;
  const left = Math.max(0, Math.floor(x - l));
  const top = Math.max(0, Math.floor(y - a));
  const right = Math.min(width, Math.ceil(x + r));
  const bottom = Math.min(height, Math.ceil(y + d));
  if (left >= right || top >= bottom) return false;
  rect.left = Math.min(rect.left, left);
  rect.top = Math.min(rect.top, top);
  rect.right = Math.max(rect.right, right);
  rect.bottom = Math.max(rect.bottom, bottom);
  return true;
}

/** 最初の文字をベースライン (x, y) に置き、キャンバス内の字形だけを切り出す。 */
export function rasterizeText(
  ctx: CanvasRenderingContext2D, text: string, size: number, x: number, y: number, width: number, height: number,
  style: FontStyle = DEFAULT_FONT,
) {
  const fontSize = Math.round((size * 55) / 28 + 7);
  const family = style.family.trim() || DEFAULT_FONT.family;
  const cssFamily = family === DEFAULT_FONT.family || /^(sans-serif|serif|monospace)$/i.test(family)
    ? family
    : `"${family.replace(/["\\\n\r\f]/g, (char) => `\\${char.charCodeAt(0).toString(16)} `)}", sans-serif`;
  const font = `${style.italic ? "italic " : ""}${style.bold ? "bold " : ""}${fontSize}px ${cssFamily}`;
  ctx.font = font;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  const rect: Rect = { left: width, top: height, right: 0, bottom: 0 };
  let glyphs: { text: string; y: number }[] | undefined;
  if (style.vertical) {
    glyphs = [];
    if (typeof Intl.Segmenter === "function") segmenter ??= new Intl.Segmenter();
    let baseline = y;
    for (const part of segmenter?.segment(text) ?? text) {
      const glyph = typeof part === "string" ? part : part.segment;
      const metrics = ctx.measureText(glyph);
      if (includeInk(rect, metrics, x, baseline, width, height)) glyphs.push({ text: glyph, y: baseline });
      baseline += Math.max(fontSize, metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent || 0);
    }
  } else {
    includeInk(rect, ctx.measureText(text), x, y, width, height);
  }

  const w = rect.right - rect.left;
  const h = rect.bottom - rect.top;
  if (w <= 0 || h <= 0) return null;
  const { canvas } = ctx;
  if (canvas.width === w && canvas.height === h) {
    ctx.clearRect(0, 0, w, h);
  } else {
    canvas.width = w;
    canvas.height = h;
    ctx.font = font;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }
  if (glyphs) {
    for (const glyph of glyphs) ctx.fillText(glyph.text, x - rect.left, glyph.y - rect.top);
  } else {
    ctx.fillText(text, x - rect.left, y - rect.top);
  }
  return { rect, mask: ctx.getImageData(0, 0, w, h) };
}

/** neo と同じしきい値で字形を二値化し、文字色を選択中のレイヤーに重ねる。 */
export function paintText(
  data: Uint8ClampedArray, width: number, color: readonly number[], alpha: number, rect: Rect, mask: ImageData,
  locked?: Uint8Array,
): boolean {
  const opacity = alpha / 255;
  let offset = 3;
  let painted = false;
  for (let y = rect.top; y < rect.bottom; y++) {
    for (let x = rect.left; x < rect.right; x++, offset += 4) {
      if (mask.data[offset]! < 96 || locked?.[y * width + x]) continue;
      blendOver(data, (y * width + x) * 4, color, opacity);
      painted = true;
    }
  }
  return painted;
}
