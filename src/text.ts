import { blendOver, type Rect } from "./brush";
import { messages } from "./i18n";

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

/** 文字をベースライン (x, y) に置き、キャンバス内の字形だけを切り出す。 */
export function rasterizeText(
  ctx: CanvasRenderingContext2D, text: string, size: number, x: number, y: number, width: number, height: number,
) {
  const font = `${Math.round((size * 55) / 28 + 7)}px Arial, sans-serif`;
  ctx.font = font;
  ctx.textAlign = "left";
  const metrics = ctx.measureText(text);
  const rect: Rect = {
    left: Math.max(0, Math.floor(x - metrics.actualBoundingBoxLeft)),
    top: Math.max(0, Math.floor(y - metrics.actualBoundingBoxAscent)),
    right: Math.min(width, Math.ceil(x + metrics.actualBoundingBoxRight)),
    bottom: Math.min(height, Math.ceil(y + metrics.actualBoundingBoxDescent)),
  };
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
  }
  ctx.fillText(text, x - rect.left, y - rect.top);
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
