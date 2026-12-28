import { expandRect, type Brush, type Rect, type StrokeTarget } from "./brush";
import { PENCIL_SHAPES } from "./pencil-shapes";

/**
 * (x0, y0) から (x, y) の手前まで、Java 版と同じドットを順に `visit` に渡す。
 * 単精度で 1 ドットずつ足して切り捨てる。
 */
export function walkLine(x0: number, y0: number, x: number, y: number, visit: (x: number, y: number) => void): void {
  const dx = x - x0;
  const dy = y - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  const sx = Math.fround(dx / steps);
  const sy = Math.fround(dy / steps);
  let fx = x0;
  let fy = y0;
  for (let i = 0; i < steps; i++) {
    visit(Math.floor(fx), Math.floor(fy));
    fx = Math.fround(fx + sx);
    fy = Math.fround(fy + sy);
  }
}

/**
 * 鉛筆の形で、Java 版の鉛筆と同じドットを通る線を引き、触れたドットごとに `paint` を呼ぶ。
 * 1 本の線の中では、同じドットに 1 回だけ呼ぶ。`paint` には画素の位置（y × 幅 + x）を渡す。
 * `paint` が false を返した画素は、変更範囲に含めない。
 */
export function createPencilStroke(target: StrokeTarget, paint: (position: number) => void | false): Brush {
  const { width, height } = target;
  const [offsetX, offsetY, spans] = PENCIL_SHAPES[target.size]!;
  // 線が触れたドット。マスクされたドットは触れたことにして飛ばす
  const touched = target.locked?.slice() ?? new Uint8Array(width * height);

  const stamp = (x: number, y: number, area: Rect) => {
    for (let row = 0; row * 2 < spans.length; row++) {
      const py = y + offsetY + row;
      if (py < 0 || py >= height) continue;
      const start = x + offsetX + spans[row * 2]!;
      const end = start + spans[row * 2 + 1]!;
      let left: number | undefined;
      let right = 0;
      for (let px = Math.max(0, start); px < Math.min(width, end); px++) {
        const position = py * width + px;
        if (touched[position]) continue;
        touched[position] = 1;
        if (paint(position) === false) continue;
        left ??= px;
        right = px + 1;
      }
      if (left !== undefined) expandRect(area, left, py, right, py + 1);
    }
  };

  return {
    down: stamp,
    /** 直前の位置から今の位置の手前まで点を打つ */
    move(x0, y0, x, y, area) {
      walkLine(x0, y0, x, y, (px, py) => stamp(px, py, area));
    },
    up() {},
  };
}

/** `base` の画素 `index` に、鉛筆と同じ式で `color` を不透明度 `alpha` で重ねて `data` に書く */
export function pencilBlend(
  data: Uint8ClampedArray, base: Uint8ClampedArray, index: number, color: readonly number[], alpha: number,
): void {
  const a0 = base[index + 3]!;
  const a = a0 + Math.trunc(((255 - a0) * alpha) / 255);
  if (a > 0) {
    // Java 版と同じく、整数の重みで色の差を 0 に近い側へ切り捨てて足す
    const w = Math.trunc((alpha * 255) / a);
    for (let c = 0; c < 3; c++) {
      data[index + c] = base[index + c]! + Math.trunc(((color[c]! - base[index + c]!) * w) / 255);
    }
  }
  data[index + 3] = a;
}

/** Java 版の鉛筆。1 本の線の中では、同じドットに 1 回だけ色を重ねる。 */
export function createPencil(target: StrokeTarget): Brush {
  const { data, base, color, alpha } = target;
  return createPencilStroke(target, (position) => pencilBlend(data, base, position * 4, color, alpha));
}
