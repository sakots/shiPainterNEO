import type { Rect } from "./brush";
import { createRectangleSelection } from "./rectangle-selection";

export interface CopyTool {
  start(event: PointerEvent): void;
  cancel(): void;
}

/** 一度目のドラッグで選択し、二度目でコピーの貼り付け位置を決める。 */
export function createCopyTool(
  canvas: HTMLCanvasElement,
  position: (event: PointerEvent) => readonly [number, number],
  capture: (rect: Rect) => ImageData,
  paste: (image: ImageData, x: number, y: number) => void,
): CopyTool {
  const overlay = document.createElement("div");
  overlay.className = "neo-copy-preview";
  overlay.hidden = true;
  const preview = document.createElement("canvas");
  overlay.append(preview);
  canvas.after(overlay);

  let copy: { rect: Rect; image: ImageData } | undefined;
  let drag: { id: number; x: number; y: number } | undefined;
  let selecting: number | undefined;
  const movePreview = (x: number, y: number) => {
    preview.style.transform = `translate(${x}px, ${y}px)`;
  };
  const selection = createRectangleSelection(canvas, position, (rect) => {
    const image = capture(rect);
    copy = { rect, image };
    preview.width = image.width;
    preview.height = image.height;
    preview.getContext("2d")?.putImageData(image, 0, 0);
    overlay.style.left = `${canvas.offsetLeft}px`;
    overlay.style.top = `${canvas.offsetTop}px`;
    overlay.style.width = `${canvas.width}px`;
    overlay.style.height = `${canvas.height}px`;
    movePreview(rect.left, rect.top);
    overlay.hidden = false;
  });
  const cancel = () => {
    selection.cancel();
    selecting = undefined;
    const id = drag?.id;
    drag = undefined;
    if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    if (copy) preview.width = preview.height = 0;
    copy = undefined;
    overlay.hidden = true;
    document.removeEventListener("keydown", escape);
  };
  const escape = (event: KeyboardEvent) => {
    if (!canvas.isConnected || event.key === "Escape") cancel();
  };
  const destination = (event: PointerEvent, rect: Rect, start: { x: number; y: number }) => {
    const [x, y] = position(event);
    return [rect.left + x - start.x, rect.top + y - start.y] as const;
  };
  canvas.addEventListener("pointermove", (event) => {
    if (copy && drag?.id === event.pointerId) movePreview(...destination(event, copy.rect, drag));
  });
  canvas.addEventListener("pointerup", (event) => {
    if (selecting === event.pointerId) {
      selecting = undefined;
      if (!copy) cancel();
    } else if (copy && drag?.id === event.pointerId) {
      const { image, rect } = copy;
      const point = destination(event, rect, drag);
      cancel();
      paste(image, ...point);
    }
  });
  const interrupt = (event: PointerEvent) => {
    if (selecting === event.pointerId || drag?.id === event.pointerId) cancel();
  };
  canvas.addEventListener("pointercancel", interrupt);
  canvas.addEventListener("lostpointercapture", interrupt);

  return {
    start(event) {
      if (event.button === 2) {
        cancel();
        return;
      }
      if (event.button !== 0 || drag || selecting !== undefined) return;
      if (!copy) {
        selecting = event.pointerId;
        selection.start(event);
        document.addEventListener("keydown", escape);
        return;
      }
      const [x, y] = position(event);
      drag = { id: event.pointerId, x, y };
      canvas.setPointerCapture(event.pointerId);
    },
    cancel,
  };
}
