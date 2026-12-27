import { expandRect, type Brush, type Rect, type StrokeTarget } from "./brush";
import { PENCIL_SHAPES } from "./pencil-shapes";

/**
 * 鉛筆の形で、Java 版の鉛筆と同じドットを通る線を引き、触れたドットごとに `paint` を呼ぶ。
 * 1 本の線の中では、同じドットに 1 回だけ呼ぶ。`paint` には画素の位置（y × 幅 + x）を渡す。
 */
export function createPencilStroke(target: StrokeTarget, paint: (position: number) => void): Brush {
  const { width, height } = target;
  const [offsetX, offsetY, spans] = PENCIL_SHAPES[target.size]!;
  // 線が触れたドット
  const touched = new Uint8Array(width * height);

  const stamp = (x: number, y: number, area: Rect) => {
    for (let row = 0; row * 2 < spans.length; row++) {
      const py = y + offsetY + row;
      if (py < 0 || py >= height) continue;
      const start = x + offsetX + spans[row * 2]!;
      const end = start + spans[row * 2 + 1]!;
      for (let px = Math.max(0, start); px < Math.min(width, end); px++) {
        const position = py * width + px;
        if (touched[position]) continue;
        touched[position] = 1;
        paint(position);
      }
      expandRect(area, start, py, end, py + 1);
    }
  };

  return {
    down: stamp,
    /**
     * 直前の位置から今の位置の手前まで点を打つ。
     * Java 版と同じドットになるよう、単精度で 1 ドットずつ足して切り捨てる。
     */
    move(x0, y0, x, y, area) {
      const dx = x - x0;
      const dy = y - y0;
      const steps = Math.max(Math.abs(dx), Math.abs(dy));
      const sx = Math.fround(dx / steps);
      const sy = Math.fround(dy / steps);
      let fx = x0;
      let fy = y0;
      for (let i = 0; i < steps; i++) {
        stamp(Math.floor(fx), Math.floor(fy), area);
        fx = Math.fround(fx + sx);
        fy = Math.fround(fy + sy);
      }
    },
    up() {},
  };
}

/** Java 版の鉛筆。1 本の線の中では、同じドットに 1 回だけ色を重ねる。 */
export function createPencil(target: StrokeTarget): Brush {
  const { data, base, color, alpha } = target;
  return createPencilStroke(target, (position) => {
    const index = position * 4;
    const a0 = base[index + 3]!;
    const a = a0 + Math.trunc(((255 - a0) * alpha) / 255);
    for (let c = 0; c < 3; c++) {
      // 元の色と新しい色を、それぞれの寄与で按分する
      data[index + c] = a === 0 ? base[index + c]! : Math.round((color[c]! * alpha + base[index + c]! * (a - alpha)) / a);
    }
    data[index + 3] = a;
  });
}
