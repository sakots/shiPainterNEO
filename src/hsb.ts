/**
 * Java 版と同じく、Java 標準の `java.awt.Color.RGBtoHSB`・`HSBtoRGB` の式を単精度で計算し、
 * H・S・B を 0〜255 の整数で扱う。
 */
const f = Math.fround;

/** R・G・B（0〜255）から H・S・B（0〜255、切り捨て）を求める */
export function rgbToHsb(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const brightness = f(max / 255);
  const saturation = max === 0 ? 0 : f((max - min) / max);
  let hue = 0;
  if (saturation !== 0) {
    const span = max - min;
    const redc = f((max - r) / span);
    const greenc = f((max - g) / span);
    const bluec = f((max - b) / span);
    if (r === max) hue = f(bluec - greenc);
    else if (g === max) hue = f(f(2 + redc) - bluec);
    else hue = f(f(4 + greenc) - redc);
    hue = f(hue / 6);
    if (hue < 0) hue = f(hue + 1);
  }
  return [hue, saturation, brightness].map((value) => Math.trunc(f(value * 255))) as [number, number, number];
}

/** H・S・B（0〜255）から R・G・B（0〜255）を求める */
export function hsbToRgb(hue: number, saturation: number, brightness: number): [number, number, number] {
  return hsbFractionToRgb(hue / 255, saturation / 255, brightness / 255);
}

/** H・S・B（0〜1 の実数）から、`Color.HSBtoRGB` と同じく単精度で R・G・B（0〜255）を求める */
export function hsbFractionToRgb(hue: number, saturation: number, brightness: number): [number, number, number] {
  const h = f(hue);
  const s = f(saturation);
  const v = f(brightness);
  const toByte = (value: number) => Math.trunc(f(f(value * 255) + 0.5));
  if (s === 0) {
    const gray = toByte(v);
    return [gray, gray, gray];
  }
  const sector = f(f(h - Math.floor(h)) * 6);
  const fraction = f(sector - Math.floor(sector));
  const p = f(v * f(1 - s));
  const q = f(v * f(1 - f(s * fraction)));
  const t = f(v * f(1 - f(s * f(1 - fraction))));
  const sectors: [number, number, number][] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]];
  return sectors[Math.trunc(sector)]!.map(toByte) as [number, number, number];
}
