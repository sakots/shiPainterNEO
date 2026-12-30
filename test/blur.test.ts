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
const palette = (index: number) => document.querySelectorAll<HTMLElement>("#neo-palette > .neo-color-tip")[index]!.click();
const undo = () => [...document.querySelectorAll<HTMLElement>("#neo-topbar button")].find((b) => b.textContent === "戻る")!.click();
const sizeUp = (count: number) => {
  const up = document.querySelector<HTMLElement>(".neo-size-up")!;
  for (let i = 0; i < count; i++) up.click();
};
const sizeDown = (count: number) => {
  const down = document.querySelector<HTMLElement>(".neo-size-down")!;
  for (let i = 0; i < count; i++) down.click();
};
const setAlpha255 = () => {
  const bar = document.querySelector<HTMLElement>("#neo-slider-a .neo-slider-bar")!;
  pointer(bar, "pointerdown", 100, 5);
  pointer(bar, "pointerup", 100, 5);
};
/** 鉛筆で全体を白で塗り、黒で x = 0, 4, 8, … の縦線を引く */
const paintStripes = () => {
  palette(1);
  sizeDown(22);
  for (let y = 0; y <= 300; y += 10) stroke([0, y], [300, y]);
  sizeUp(22);
  palette(0);
  for (let x = 0; x < 300; x += 4) stroke([x, 0], [x, 300]);
};
/** ぼかし（A128）を選び、サイズ 10 から size にする */
const blur = (size: number) => {
  for (let i = 0; i < 3; i++) nextTool(document.getElementById("neo-tool1")!);
  if (size < 10) sizeUp(10 - size);
  else sizeDown(size - 10);
};
const gray = (value: number) => [value, value, value];

describe("ぼかしで描く", () => {
  it("ツール名はぼかし", () => {
    blur(10);
    expect(document.getElementById("neo-tool1")!.textContent).toBe("ぼかし");
  });

  it("サイズ 10・A255 で縦線の上を押すと、右へ 163・196・229・173・163 になる", () => {
    paintStripes();
    blur(10);
    setAlpha255();
    stroke([100, 100]);
    expect([100, 101, 102, 103, 104].map((x) => pixel(x, 100)[0])).toEqual([163, 196, 229, 173, 163]);
  });

  it("サイズ 2 で押すと右端と下端を除く", () => {
    paintStripes();
    blur(2);
    setAlpha255();
    stroke([102, 100]);
    expect(pixel(101, 100)).toEqual(gray(170));
    expect(pixel(102, 100)).toEqual(gray(245));
    expect(pixel(103, 100)).toEqual(gray(255));
    expect(pixel(102, 101)).toEqual(gray(255));
  });

  it("A128 の線は 4 ドットごとに繰り返し、Java 版の 150・199・222・193 から 4 段階以内", () => {
    paintStripes();
    blur(10);
    const points: [number, number][] = [];
    for (let x = 20; x <= 280; x++) points.push([x, 150]);
    stroke(...points);
    const java = [150, 199, 222, 193];
    for (let x = 100; x < 140; x++) {
      expect(pixel(x, 150)).toEqual(pixel(x + 4, 150));
      expect(Math.abs(pixel(x, 150)[0]! - java[x % 4]!)).toBeLessThanOrEqual(4);
    }
  });

  it("何も描いていない所は変わらない", () => {
    blur(10);
    stroke([100, 100], [200, 150]);
    expect(pixel(150, 125)).toEqual(gray(255));
  });

  it("線を取り消せる", () => {
    paintStripes();
    const before = snapshot();
    blur(10);
    stroke([50, 100], [150, 100]);
    undo();
    expect(snapshot()).toEqual(before);
  });
});
