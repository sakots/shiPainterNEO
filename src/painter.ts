import type { History } from "./history";
import type { Layer } from "./layer";
import { PENCIL_SHAPES } from "./pencil-shapes";
import { FREEHAND, type Toolbar } from "./toolbar";

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** 0 から遠い側に丸める */
const roundAway = (value: number) => (value < 0 ? -Math.ceil(-value - 1e-9) : Math.ceil(value - 1e-9));

/** キャンバスへのポインタ操作で選択中のレイヤーに描き、レイヤーを重ねて表示する。 */
export function createPainter(
  canvas: HTMLCanvasElement,
  config: Record<string, string>,
  toolbar: Toolbar,
  history: History,
): void {
  const { width, height } = canvas;
  const ctx = canvas.getContext("2d");
  const display = new ImageData(width, height);
  const background = config["image_bkcolor"] ?? "#ffffff";
  const bg = [1, 3, 5].map((index) => parseInt(background.slice(index, index + 2), 16));
  const pixels = new WeakMap<Layer, Uint8ClampedArray>();
  const pixelsOf = (layer: Layer) => {
    let data = pixels.get(layer);
    if (!data) {
      data = new Uint8ClampedArray(width * height * 4);
      pixels.set(layer, data);
    }
    return data;
  };

  /** `rect` の範囲を、背景色の上に表示中のレイヤーを下から重ねて表示し直す */
  const show = (rect: Rect) => {
    const left = Math.max(0, rect.left);
    const top = Math.max(0, rect.top);
    const right = Math.min(width, rect.right);
    const bottom = Math.min(height, rect.bottom);
    if (left >= right || top >= bottom) return;
    const out = display.data;
    const visible = toolbar.layers.list.filter((layer) => layer.alpha > 0);
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const index = (y * width + x) * 4;
        let r = bg[0]!;
        let g = bg[1]!;
        let b = bg[2]!;
        for (const layer of visible) {
          const data = pixelsOf(layer);
          const a = data[index + 3]!;
          if (a === 0) continue;
          const k = (a / 255) * (layer.alpha / 100);
          r += roundAway((data[index]! - r) * k);
          g += roundAway((data[index + 1]! - g) * k);
          b += roundAway((data[index + 2]! - b) * k);
        }
        out[index] = r;
        out[index + 1] = g;
        out[index + 2] = b;
        out[index + 3] = 255;
      }
    }
    ctx?.putImageData(display, 0, 0, left, top, right - left, bottom - top);
  };
  const showAll = () => show({ left: 0, top: 0, right: width, bottom: height });
  toolbar.layers.onChange = showAll;

  /** `rect` の範囲の画素を切り出す */
  const cut = (data: Uint8ClampedArray, rect: Rect) => {
    const rowLength = (rect.right - rect.left) * 4;
    const part = new Uint8ClampedArray(rowLength * (rect.bottom - rect.top));
    for (let y = rect.top; y < rect.bottom; y++) {
      const start = (y * width + rect.left) * 4;
      part.set(data.subarray(start, start + rowLength), (y - rect.top) * rowLength);
    }
    return part;
  };
  /** 切り出した画素を `rect` の範囲に書き戻す */
  const paste = (data: Uint8ClampedArray, part: Uint8ClampedArray, rect: Rect) => {
    const rowLength = (rect.right - rect.left) * 4;
    for (let y = rect.top; y < rect.bottom; y++) {
      data.set(part.subarray((y - rect.top) * rowLength, (y - rect.top + 1) * rowLength), (y * width + rect.left) * 4);
    }
    show(rect);
  };

  // 1 本の線の状態
  let stroke: {
    layer: Layer;
    data: Uint8ClampedArray;
    /** 線の開始時の画素 */
    base: Uint8ClampedArray;
    /** 線が触れたドット */
    touched: Uint8Array;
    shape: (typeof PENCIL_SHAPES)[number];
    color: number[];
    alpha: number;
    x: number;
    y: number;
    /** 線が変えた範囲 */
    rect: Rect;
  } | null = null;

  /** 点の形を (x, y) に打ち、変わった範囲を返す */
  const stamp = (x: number, y: number, rect: Rect) => {
    if (!stroke) return;
    const { data, base, touched, color, alpha } = stroke;
    const [offsetX, offsetY, spans] = stroke.shape;
    for (let row = 0; row * 2 < spans.length; row++) {
      const py = y + offsetY + row;
      if (py < 0 || py >= height) continue;
      const start = x + offsetX + spans[row * 2]!;
      const end = start + spans[row * 2 + 1]!;
      for (let px = Math.max(0, start); px < Math.min(width, end); px++) {
        const position = py * width + px;
        if (touched[position]) continue;
        touched[position] = 1;
        const index = position * 4;
        const a0 = base[index + 3]!;
        const a = a0 + Math.trunc(((255 - a0) * alpha) / 255);
        for (let c = 0; c < 3; c++) {
          // 元の色と新しい色を、それぞれの寄与で按分する
          data[index + c] = a === 0 ? 0 : Math.round((color[c]! * alpha + base[index + c]! * (a - alpha)) / a);
        }
        data[index + 3] = a;
      }
      rect.left = Math.min(rect.left, x + offsetX);
      rect.top = Math.min(rect.top, y + offsetY);
      rect.right = Math.max(rect.right, end);
      rect.bottom = Math.max(rect.bottom, py + 1);
    }
  };

  /**
   * 直前の位置から (x, y) の手前まで点を打ちながら進む。同じ位置ならその位置に打つ。
   * Java 版と同じドットになるよう、単精度で 1 ドットずつ足して切り捨てる。
   */
  const lineTo = (x: number, y: number) => {
    if (!stroke) return;
    const rect = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    const dx = x - stroke.x;
    const dy = y - stroke.y;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    if (steps === 0) {
      stamp(x, y, rect);
    } else {
      const sx = Math.fround(dx / steps);
      const sy = Math.fround(dy / steps);
      let fx = stroke.x;
      let fy = stroke.y;
      for (let i = 0; i < steps; i++) {
        stamp(Math.floor(fx), Math.floor(fy), rect);
        fx = Math.fround(fx + sx);
        fy = Math.fround(fy + sy);
      }
    }
    stroke.x = x;
    stroke.y = y;
    stroke.rect = {
      left: Math.max(0, Math.min(stroke.rect.left, rect.left)),
      top: Math.max(0, Math.min(stroke.rect.top, rect.top)),
      right: Math.min(width, Math.max(stroke.rect.right, rect.right)),
      bottom: Math.min(height, Math.max(stroke.rect.bottom, rect.bottom)),
    };
    show(rect);
  };

  /** 線の前後の画素を、変えた範囲だけ記録する */
  const record = () => {
    if (!stroke) return;
    const { layer, data, base, rect } = stroke;
    if (rect.left >= rect.right || rect.top >= rect.bottom) return;
    const before = cut(base, rect);
    const after = cut(data, rect);
    history.push({
      undo: () => paste(pixelsOf(layer), before, rect),
      redo: () => paste(pixelsOf(layer), after, rect),
    });
  };

  const position = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return [Math.floor(event.clientX - rect.left), Math.floor(event.clientY - rect.top)] as const;
  };
  const move = (event: PointerEvent) => lineTo(...position(event));
  canvas.addEventListener("pointerdown", (event) => {
    const tool = toolbar.tool();
    if (tool.name !== "鉛筆" || tool.draw !== FREEHAND) return;
    canvas.setPointerCapture(event.pointerId);
    const layer = toolbar.layers.current();
    const data = pixelsOf(layer);
    const color = toolbar.color();
    const [x, y] = position(event);
    stroke = {
      layer,
      data,
      base: data.slice(),
      touched: new Uint8Array(width * height),
      shape: PENCIL_SHAPES[tool.size]!,
      color: [1, 3, 5].map((index) => parseInt(color.slice(index, index + 2), 16)),
      alpha: tool.alpha,
      x,
      y,
      rect: { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity },
    };
    lineTo(x, y);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener(
      "pointerup",
      () => {
        canvas.removeEventListener("pointermove", move);
        record();
        stroke = null;
      },
      { once: true },
    );
  });

  showAll();
}
