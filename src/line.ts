import type { Brush } from "./brush";
import { walkLine } from "./pencil";

/** 押した位置から離した位置までの直線を、離したときに `brush` で描く（途中の位置は通らない）。 */
export function createLine(brush: Brush): Brush {
  let x0 = 0;
  let y0 = 0;
  let x1 = 0;
  let y1 = 0;
  return {
    down(x, y) {
      x0 = x1 = x;
      y0 = y1 = y;
    },
    move(_x0, _y0, x, y) {
      x1 = x;
      y1 = y;
    },
    up(area) {
      if (x1 === x0 && y1 === y0) return;
      brush.down(x0, y0, area);
      brush.move(x0, y0, x1, y1, area);
      brush.up(area);
    },
  };
}

export interface LinePreview {
  /** (x0, y0) から (x, y) の手前までを、色 [r, g, b] の 1 ドットの線で示す */
  show(x0: number, y0: number, x: number, y: number, color: readonly number[]): void;
  hide(): void;
}

/** キャンバスに重ねて、ドラッグ中の直線を示す層。レイヤーの画素は変えない。 */
export function createLinePreview(canvas: HTMLCanvasElement): LinePreview {
  const { width, height } = canvas;
  const overlay = document.createElement("canvas");
  overlay.id = "neo-line-preview";
  overlay.width = width;
  overlay.height = height;
  overlay.hidden = true;
  canvas.after(overlay);
  const context = overlay.getContext("2d");
  const image = new ImageData(width, height);
  const pixels = new Uint32Array(image.data.buffer);
  // 前回描いたドット（消すときに使う）
  let drawn: number[] = [];

  return {
    show(x0, y0, x, y, [r, g, b]) {
      for (const index of drawn) pixels[index] = 0;
      drawn = [];
      // RGBA の並びをリトルエンディアンの 1 語にする
      const value = (0xff << 24) | (b! << 16) | (g! << 8) | r!;
      walkLine(x0, y0, x, y, (px, py) => {
        if (px < 0 || px >= width || py < 0 || py >= height) return;
        const index = py * width + px;
        pixels[index] = value;
        drawn.push(index);
      });
      overlay.style.left = `${canvas.offsetLeft}px`;
      overlay.style.top = `${canvas.offsetTop}px`;
      overlay.hidden = false;
      context?.putImageData(image, 0, 0);
    },
    hide() {
      overlay.hidden = true;
    },
  };
}
