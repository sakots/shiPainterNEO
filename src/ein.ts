import { blendOver, expandRect, type Brush, type Rect, type StrokeTarget } from "./brush";
import { einTexture } from "./ein-textures";

/** 押した位置から縦横ともこれより近い位置への動きは無視する */
const MIN_MOVE = 4;
/** サイズごとのスタンプの間隔（ドット） */
const SPACING = [35, 21, 35, 18, 18, 35, 18, 35];

/**
 * Java 版の Ein。押した位置と、通ったドットを数えて間隔ごとの位置に、サイズごとの絵柄のスタンプを押す。
 * 各動きは、直前の動きで最後に通ったドットから今の位置の手前まで進む。数は動きをまたいで続ける。
 */
export function createEin(target: StrokeTarget): Brush {
  const { data, width, height, color, locked } = target;
  const texture = einTexture(target.size);
  const spacing = SPACING[target.size]!;
  const strength = target.alpha / 255;
  let pressX = 0;
  let pressY = 0;
  // 最後に通ったドットと、直前に押してから通ったドットの数
  let lastX = 0;
  let lastY = 0;
  let count = 0;

  const stamp = (x: number, y: number, area: Rect) => {
    const left = x + texture.left;
    const top = y + texture.top;
    const x0 = Math.max(0, left);
    const y0 = Math.max(0, top);
    const x1 = Math.min(width, left + texture.width);
    const y1 = Math.min(height, top + texture.height);
    if (x0 >= x1 || y0 >= y1) return;
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const f = texture.alpha[(py - top) * texture.width + (px - left)]! * strength;
        if (f !== 0 && !locked?.[py * width + px]) blendOver(data, (py * width + px) * 4, color, f);
      }
    }
    expandRect(area, x0, y0, x1, y1);
  };

  return {
    down(x, y, area) {
      pressX = lastX = x;
      pressY = lastY = y;
      count = 0;
      stamp(x, y, area);
    },
    move(_x0, _y0, x, y, area) {
      if (Math.max(Math.abs(x - pressX), Math.abs(y - pressY)) < MIN_MOVE) return;
      const dx = x - lastX;
      const dy = y - lastY;
      const steps = Math.max(Math.abs(dx), Math.abs(dy));
      // 鉛筆と同じく、単精度で 1 ドット分ずつ足して切り捨てる
      const sx = Math.fround(dx / steps);
      const sy = Math.fround(dy / steps);
      let fx = lastX;
      let fy = lastY;
      for (let i = 1; i < steps; i++) {
        fx = Math.fround(fx + sx);
        fy = Math.fround(fy + sy);
        const px = Math.floor(fx);
        const py = Math.floor(fy);
        if (px === lastX && py === lastY) continue;
        lastX = px;
        lastY = py;
        if (++count < spacing) continue;
        count = 0;
        stamp(px, py, area);
      }
    },
    up() {},
  };
}
