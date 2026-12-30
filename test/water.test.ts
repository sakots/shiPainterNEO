import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";
import { nextTool } from "./next-tool";

/** キャンバスに書き込まれた最後の画像 */
let shown: ImageData | null = null;

const canvas = () => document.getElementById("neo-canvas") as HTMLCanvasElement;
const byId = (id: string) => document.getElementById(id) as HTMLElement;

beforeEach(() => {
  shown = null;
  vi.restoreAllMocks();
  const context = {
    putImageData: (image: ImageData) => {
      shown = image;
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
  // スライダーの地は左端 0・幅 100
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 20));
  Neo.params = { paintbbs: { image_width: "300", image_height: "300" } };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  // spyOn は継承元の HTMLElement.prototype を置き換えてしまうため、要素に直接持たせる
  canvas().getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
});

const pointer = (target: EventTarget, type: string, x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1 }));
const stroke = (...points: [number, number][]) => {
  const [first, ...rest] = points;
  pointer(canvas(), "pointerdown", ...first!);
  for (const point of rest) pointer(canvas(), "pointermove", ...point);
  pointer(canvas(), "pointerup", ...points[points.length - 1]!);
};
const pixel = (x: number, y: number) => {
  const index = (y * 300 + x) * 4;
  return shown ? [...shown.data.slice(index, index + 3)] : [255, 255, 255];
};
const gray = (value: number) => [value, value, value];
/** 選択中のツールの A を value にする（A スライダーの地は幅 100） */
const setAlpha = (value: number) => {
  const bar = document.querySelector<HTMLElement>("#neo-slider-a .neo-slider-bar")!;
  const x = value === 180 ? 70.6 : (value / 255) * 100;
  pointer(bar, "pointerdown", x, 5);
  pointer(bar, "pointerup", x, 5);
};
const palette = (index: number) => document.querySelectorAll<HTMLElement>("#neo-palette > .neo-color-tip")[index]!.click();
/** サイズを 22 にした鉛筆で、y0〜y1 の帯を塗る */
const paintBand = (paletteIndex: number, x0: number, x1: number, y0: number, y1: number) => {
  palette(paletteIndex);
  for (let i = 0; i < 22; i++) document.querySelector<HTMLElement>(".neo-size-down")!.click();
  for (let y = y0; y <= y1; y += 10) stroke([x0, y], [x1, y]);
};
const water = () => {
  nextTool(byId("neo-tool0"));
  palette(0);
};

describe("水彩で描く", () => {
  it("A255 で不透明な白の上を 1 回押すと、中心は Java 版と同じ 174", () => {
    paintBand(1, 0, 299, 20, 80);
    water();
    setAlpha(255);
    stroke([150, 50]);
    expect(pixel(150, 50)).toEqual(gray(174));
  });

  it("何も描いていない所を A180 で 1 回押すと、中心は Java 版と同じ 249", () => {
    water();
    stroke([150, 50]);
    expect(pixel(150, 50)).toEqual(gray(249));
  });

  it("縦横 3 ドット以内の動きは無視する", () => {
    water();
    stroke([150, 50]);
    const single = [...shown!.data];
    // 取り消してから同じ所で動かす
    [...document.querySelectorAll<HTMLElement>("#neo-topbar button")].find((b) => b.textContent === "戻る")!.click();
    stroke([150, 50], [153, 53]);
    expect([...shown!.data]).toEqual(single);
  });

  it.each([
    [180, 184],
    [255, 131],
  ])("A%i で 100 ドットの線を一度に引くと、中ほどは Java 版の %i から 6 段階以内", (alpha, expected) => {
    water();
    setAlpha(alpha);
    stroke([100, 150], [200, 150]);
    expect(Math.abs(pixel(150, 150)[0]! - expected)).toBeLessThanOrEqual(6);
  });

  it("下の色を拾い、赤の上では Java 版の (117, 72, 72) から 6 段階以内", () => {
    paintBand(4, 20, 100, 140, 160);
    water();
    stroke([60, 150], [200, 150]);
    pixel(80, 150).forEach((value, c) => expect(Math.abs(value - [117, 72, 72][c]!)).toBeLessThanOrEqual(6));
  });

  it("線を取り消せる", () => {
    water();
    stroke([50, 100], [150, 100]);
    [...document.querySelectorAll<HTMLElement>("#neo-topbar button")].find((b) => b.textContent === "戻る")!.click();
    expect(pixel(100, 100)).toEqual(gray(255));
  });
});
