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
const RED = [250, 150, 150];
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
/** 鉛筆で (0, 0)〜(150, 110) あたりを (250, 150, 150) で塗り、黒で x = 30 の縦線を引く */
const paintRedWithBlackLine = () => {
  palette(4);
  sizeDown(22);
  for (let y = 0; y <= 110; y += 10) stroke([0, y], [150, y]);
  const up = document.querySelector<HTMLElement>(".neo-size-up")!;
  for (let i = 0; i < 22; i++) up.click();
  palette(0);
  stroke([30, 0], [30, 120]);
};
/** モザイクを選び、サイズを size にする */
const mosaic = (size: number) => {
  const button = document.getElementById("neo-tool0")!;
  for (let i = 0; i < 5; i++) nextTool(button);
  sizeDown(size);
};

describe("モザイクで描く", () => {
  it("ツールはモザイク", () => {
    mosaic(0);
    expect(document.getElementById("neo-tool0")!.textContent).toBe("モザイク");
  });

  it("A50 のブロックは 6 ドット四方で、x 25〜30 が 1 色になる", () => {
    paintRedWithBlackLine();
    expect(pixel(30, 50)).toEqual([0, 0, 0]);
    mosaic(22);
    stroke([30, 50]);
    for (let x = 25; x <= 30; x++) expect(pixel(x, 50)).toEqual([208, 125, 125]);
    expect(pixel(24, 50)).toEqual(RED);
    expect(pixel(31, 50)).toEqual(RED);
  });

  it("A255 のブロックは 26 ドット四方", () => {
    paintRedWithBlackLine();
    mosaic(22);
    setAlpha255();
    stroke([40, 40]);
    for (let x = 27; x <= 52; x++) expect(pixel(x, 40)).toEqual([240, 144, 144]);
    expect(pixel(26, 40)).toEqual(RED);
  });

  it("鉛筆と同じ形の所だけを置き換える", () => {
    paintRedWithBlackLine();
    mosaic(0);
    setAlpha255();
    stroke([40, 50]);
    expect(pixel(40, 50)).toEqual([240, 144, 144]);
    expect(pixel(41, 50)).toEqual(RED);
    expect(pixel(40, 51)).toEqual(RED);
  });

  it("線の途中でも、線の開始時のブロックの平均を使う", () => {
    paintRedWithBlackLine();
    mosaic(5);
    stroke([20, 50], [60, 50]);
    for (let x = 25; x <= 30; x++) expect(pixel(x, 50)).toEqual([208, 125, 125]);
  });

  it("何も描いていない所は変わらない", () => {
    mosaic(22);
    stroke([150, 150], [200, 200]);
    expect(pixel(150, 150)).toEqual([255, 255, 255]);
    expect(pixel(175, 175)).toEqual([255, 255, 255]);
  });

  it("線を取り消せる", () => {
    paintRedWithBlackLine();
    const before = snapshot();
    mosaic(22);
    stroke([30, 50], [90, 50]);
    expect(pixel(27, 50)).not.toEqual(RED);
    undo();
    expect(snapshot()).toEqual(before);
  });
});
