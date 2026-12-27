import type { Rect } from "./brush";

export interface RectangleSelection {
  start(event: PointerEvent): void;
  cancel(): void;
}

/** キャンバスの上にドラッグ中の枠を表示し、離したときだけ範囲を確定する。 */
export function createRectangleSelection(
  canvas: HTMLCanvasElement,
  position: (event: PointerEvent) => readonly [number, number],
  commit: (rect: Rect) => void,
): RectangleSelection {
  const outline = document.createElement("div");
  outline.className = "neo-rectangle-selection";
  outline.hidden = true;
  canvas.after(outline);

  let drag: { pointerId: number; x: number; y: number } | undefined;
  const range = (x0: number, y0: number, event: PointerEvent): Rect => {
    const [x, y] = position(event);
    return {
      left: Math.max(0, Math.min(x0, x)),
      top: Math.max(0, Math.min(y0, y)),
      right: Math.min(canvas.width, Math.max(x0, x)),
      bottom: Math.min(canvas.height, Math.max(y0, y)),
    };
  };
  const cancel = () => {
    if (!drag) return;
    const { pointerId } = drag;
    drag = undefined;
    outline.hidden = true;
    if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
  };
  canvas.addEventListener("pointermove", (event) => {
    if (drag?.pointerId !== event.pointerId) return;
    const { left, top, right, bottom } = range(drag.x, drag.y, event);
    outline.hidden = left >= right || top >= bottom;
    if (outline.hidden) return;
    outline.style.left = `${canvas.offsetLeft + left}px`;
    outline.style.top = `${canvas.offsetTop + top}px`;
    outline.style.width = `${right - left}px`;
    outline.style.height = `${bottom - top}px`;
  });
  canvas.addEventListener("pointerup", (event) => {
    if (drag?.pointerId !== event.pointerId) return;
    const rect = range(drag.x, drag.y, event);
    cancel();
    if (rect.left < rect.right && rect.top < rect.bottom) commit(rect);
  });
  const interrupt = (event: PointerEvent) => {
    if (drag?.pointerId === event.pointerId) cancel();
  };
  canvas.addEventListener("pointercancel", interrupt);
  canvas.addEventListener("lostpointercapture", interrupt);

  return {
    start(event) {
      if (event.button !== 0 || drag) return;
      const [x, y] = position(event);
      drag = { pointerId: event.pointerId, x, y };
      canvas.setPointerCapture(event.pointerId);
    },
    cancel,
  };
}
