import { hsbFractionToRgb } from "./hsb";
import { createWindow } from "./window";

/** 彩度・明度の四角の大きさ（ドット） */
const SQUARE = 100;
/** Java 版と同じく、x がこれ未満なら四角、以上なら色相の帯として扱う */
const HUE_FROM = 97;
const HUE_LEFT = 101;
const HUE_WIDTH = 20;

export interface ColorWindow {
  open(): void;
}

type Rgb = readonly [number, number, number];
const css = ([r, g, b]: Rgb) => `rgb(${r}, ${g}, ${b})`;

/**
 * Java 版の「Color」と同じく、色相の帯と彩度・明度の四角で現在の色を選ぶウインドウ。
 * 選択（色相・彩度・明度）と枠の色は閉じても保ち、今の色には合わせない。
 */
export function createColorWindow(
  container: HTMLElement,
  config: Record<string, string>,
  currentColor: () => Rgb,
  setColor: (color: Rgb) => void,
): ColorWindow {
  let hue = 0;
  let saturation = 0;
  let brightness = 0;
  let picked: Rgb = [0, 0, 0];
  let before: Rgb = [0, 0, 0];
  let win: HTMLElement | null = null;
  let canvas: HTMLCanvasElement;
  let newBox: HTMLElement;
  let oldBox: HTMLElement;

  const draw = () => {
    newBox.style.backgroundColor = css(picked);
    oldBox.style.backgroundColor = css(before);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const image = ctx.createImageData(canvas.width, canvas.height);
    const { data } = image;
    for (let y = 0; y < SQUARE; y++) {
      for (let x = 0; x < SQUARE; x++) {
        data.set([...hsbFractionToRgb(hue, 1 - x / (SQUARE - 1), y / (SQUARE - 1)), 255], (y * canvas.width + x) * 4);
      }
      const band = hsbFractionToRgb(y / SQUARE, 1, 1);
      for (let x = HUE_LEFT; x < HUE_LEFT + HUE_WIDTH; x++) data.set([...band, 255], (y * canvas.width + x) * 4);
    }
    ctx.putImageData(image, 0, 0);
    // 今の選択位置に丸を描く
    ctx.lineWidth = 1;
    const ring = (x: number, y: number) => {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.strokeStyle = brightness > 0.5 ? "#000000" : "#ffffff";
      ctx.stroke();
    };
    ring((1 - saturation) * HUE_FROM, brightness * SQUARE);
    ring(HUE_LEFT + HUE_WIDTH / 2, hue * SQUARE);
  };

  const pick = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const x = Math.trunc(event.clientX - rect.left);
    const y = Math.min(SQUARE - 1, Math.max(0, Math.trunc(event.clientY - rect.top)));
    if (x < HUE_FROM) {
      saturation = 1 - Math.max(0, x) / HUE_FROM;
      brightness = y / SQUARE;
    } else {
      hue = y / SQUARE;
    }
    before = currentColor();
    picked = hsbFractionToRgb(hue, saturation, brightness);
    setColor(picked);
    draw();
  };

  const create = () => {
    const element = createWindow("neo-color-window", "", config, () => {
      element.remove();
      win = null;
    });
    canvas = document.createElement("canvas");
    canvas.className = "neo-color-picker";
    canvas.width = HUE_LEFT + HUE_WIDTH;
    canvas.height = SQUARE;
    canvas.addEventListener("pointerdown", (down) => {
      if (down.button !== 0) return;
      canvas.setPointerCapture(down.pointerId);
      pick(down);
      canvas.addEventListener("pointermove", pick);
      canvas.addEventListener("pointerup", () => canvas.removeEventListener("pointermove", pick), { once: true });
    });
    const boxes = document.createElement("div");
    boxes.className = "neo-color-boxes";
    newBox = document.createElement("div");
    newBox.className = "neo-color-new";
    oldBox = document.createElement("div");
    oldBox.className = "neo-color-old";
    boxes.append(newBox, oldBox);
    element.append(canvas, boxes);
    return element;
  };

  return {
    open() {
      if (win) return;
      win = create();
      container.append(win);
      draw();
    },
  };
}
