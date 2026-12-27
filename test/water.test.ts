import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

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
  // 水彩（A180・サイズ 12）
  document.getElementById("neo-tool0")!.click();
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
const setAlpha = (value: 255) => {
  const bar = document.querySelector<HTMLElement>("#neo-slider-a .neo-slider-bar")!;
  pointer(bar, "pointerdown", value === 255 ? 100 : 0, 5);
  pointer(bar, "pointerup", value === 255 ? 100 : 0, 5);
};

describe("水彩の手書きで描く", () => {
  it("A255 で押すと直径 12 の丸を打つ", () => {
    setAlpha(255);
    stroke([50, 50]);
    for (const [x, y] of [
      [44, 50],
      [55, 50],
      [50, 44],
      [50, 55],
    ] as const) {
      expect(pixel(x, y)).toEqual(gray(0));
    }
    for (const [x, y] of [
      [43, 50],
      [56, 50],
      [44, 44],
    ] as const) {
      expect(pixel(x, y)).toEqual(gray(255));
    }
  });

  it("A255 未満で押しただけでは描かない", () => {
    stroke([50, 50]);
    expect(pixel(50, 50)).toEqual(gray(255));
  });

  it("サイズ 1・A180 の線は 1 回ずつ重ねて 252", () => {
    const up = document.querySelector<HTMLElement>(".neo-size-up")!;
    for (let i = 0; i < 11; i++) up.click();
    stroke([10, 20], [30, 20]);
    for (let x = 10; x <= 30; x++) expect(pixel(x, 20)).toEqual(gray(252));
    expect(pixel(10, 19)).toEqual(gray(255));
    expect(pixel(10, 21)).toEqual(gray(255));
  });

  it("重なると濃くなり、往復するとさらに濃くなる", () => {
    stroke([50, 100], [150, 100]);
    const center = pixel(100, 100)[0]!;
    const edge = pixel(100, 95)[0]!;
    expect(center).toBeLessThan(edge);
    expect(edge).toBeLessThan(255);
    stroke([150, 100], [50, 100]);
    expect(pixel(100, 100)[0]).toBeLessThan(center);
  });

  it("線を取り消せる", () => {
    stroke([50, 100], [150, 100]);
    [...document.querySelectorAll<HTMLElement>("#neo-topbar button")].find((b) => b.textContent === "戻る")!.click();
    expect(pixel(100, 100)).toEqual(gray(255));
  });
});
