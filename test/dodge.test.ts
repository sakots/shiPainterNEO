import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";
import { nextTool } from "./next-tool";

/** キャンバスに書き込まれた最後の画像 */
let shown: ImageData | null = null;

const canvas = () => document.getElementById("neo-canvas") as HTMLCanvasElement;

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

const pointer = (target: EventTarget, type: string, x = 0, y = 0) =>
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
const snapshot = () => (shown ? shown.data.slice() : null);
/** 鉛筆で (0, 0)〜(300, 160) あたりを palette(index) の色で塗る */
const paint = (index: number) => {
  palette(index);
  sizeDown(22);
  for (let y = 0; y <= 160; y += 10) stroke([0, y], [300, y]);
};
const palette = (index: number) => document.querySelectorAll<HTMLElement>("#neo-palette > .neo-color-tip")[index]!.click();
const undo = () => [...document.querySelectorAll<HTMLElement>("#neo-topbar button")].find((b) => b.textContent === "戻る")!.click();
const sizeDown = (count: number) => {
  const down = document.querySelector<HTMLElement>(".neo-size-down")!;
  for (let i = 0; i < count; i++) down.click();
};
const setAlpha255 = () => {
  const bar = document.querySelector<HTMLElement>("#neo-slider-a .neo-slider-bar")!;
  pointer(bar, "pointerdown", 100, 5);
  pointer(bar, "pointerup", 100, 5);
};
/** 覆い焼き（サイズ 12・A64）を選ぶ */
const dodge = () => nextTool(document.getElementById("neo-tool1")!);
/** (30, y) から (230, y) まで 1 ドットずつ動かして引く */
const line = (y: number) => {
  const points: [number, number][] = [];
  for (let x = 30; x <= 230; x++) points.push([x, y]);
  stroke(...points);
};
const gray = (value: number) => [value, value, value];

describe("覆い焼きで描く", () => {
  it("ツールは覆い焼き", () => {
    dodge();
    expect(document.getElementById("neo-tool1")!.textContent).toBe("覆い焼き");
  });

  it("A255 で 1 回押すと 136 が Java 版の 168 から 1 段階以内になる", () => {
    paint(3);
    expect(pixel(100, 80)).toEqual(gray(136));
    dodge();
    setAlpha255();
    stroke([100, 80]);
    expect(Math.abs(pixel(100, 80)[0]! - 168)).toBeLessThanOrEqual(1);
  });

  it("A64 で 1 回押すと 136 が Java 版の 143 から 1 段階以内になる", () => {
    paint(3);
    dodge();
    stroke([100, 80]);
    expect(Math.abs(pixel(100, 80)[0]! - 143)).toBeLessThanOrEqual(1);
  });

  it("黒と何も描いていない所は変わらない", () => {
    paint(0);
    dodge();
    setAlpha255();
    stroke([100, 80]);
    stroke([100, 250]);
    expect(pixel(100, 80)).toEqual(gray(0));
    expect(pixel(100, 250)).toEqual(gray(255));
  });

  it("A64 の線の中ほどは Java 版の 153〜154 から 3 段階以内", () => {
    paint(3);
    dodge();
    line(80);
    for (let x = 100; x < 140; x++) {
      expect(pixel(x, 80)[0]).toBeGreaterThanOrEqual(150);
      expect(pixel(x, 80)[0]).toBeLessThanOrEqual(157);
    }
  });

  it("A255 の線の中ほどは 7 ドットごとに繰り返し、Java 版の 228〜236 から 3 段階以内", () => {
    paint(3);
    dodge();
    setAlpha255();
    line(80);
    for (let x = 100; x < 140; x++) {
      expect(pixel(x, 80)).toEqual(pixel(x + 7, 80));
      expect(pixel(x, 80)[0]).toBeGreaterThanOrEqual(225);
      expect(pixel(x, 80)[0]).toBeLessThanOrEqual(239);
    }
  });

  it("線を取り消せる", () => {
    paint(3);
    const before = snapshot();
    dodge();
    line(80);
    undo();
    expect(snapshot()).toEqual(before);
  });
});
