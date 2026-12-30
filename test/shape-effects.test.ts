import { beforeEach, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";
import { nextTool } from "./next-tool";

type Point = [number, number];
let shown: ImageData;
const canvas = () => document.querySelector<HTMLCanvasElement>("#neo-canvas")!;
const click = (selector: string) => document.querySelector<HTMLElement>(selector)!.click();
const pointer = (type: string, [clientX, clientY]: Point, target: EventTarget = canvas()) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX, clientY }));
const drag = (start: Point, end: Point) => {
  pointer("pointerdown", start);
  pointer("pointermove", end);
  pointer("pointerup", end);
};
const chooseDraw = (label: string) => {
  pointer("pointerdown", [0, 0], document.getElementById("neo-draw")!);
  pointer("pointerup", [0, 0], [...document.querySelectorAll(".neo-list > *")].find((element) => element.textContent === label)!);
};
/** ツールボタン `group` を選び、同じ系統の `times - 1` 個先のツールまで進める */
const tool = (group: number, times = 1) => {
  for (let i = 0; i < times; i++) nextTool(document.querySelector<HTMLElement>(`#neo-tool${group}`)!);
};
const swatch = (n: number) => click(`#neo-palette .neo-color-tip:nth-child(${n})`);
const undo = () => click("#neo-topbar button:nth-child(4)");
const pixel = (x: number, y: number) => [...shown.data.slice((y * 300 + x) * 4, (y * 300 + x) * 4 + 3)];
const gray = (v: number) => [v, v, v];
/** 選択中の鉛筆の「四角」で塗る */
const fill = (n: number, start: Point, end: Point) => {
  chooseDraw("四角");
  swatch(n);
  drag(start, end);
};

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    putImageData(image: ImageData) { shown = image; },
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 20));
  Neo.params = { paintbbs: {} };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  canvas().getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
});

it("覆い焼き・焼き込みの四角は Java 版と同じ割合で明るく・暗くし、1 回で取り消せる", () => {
  fill(3, [0, 0], [300, 300]);
  tool(1);
  chooseDraw("四角");
  drag([10, 10], [50, 50]);
  expect(pixel(20, 20)).toEqual([225, 146, 146]);
  expect(pixel(60, 20)).toEqual([180, 117, 117]);
  tool(1);
  chooseDraw("四角");
  drag([60, 10], [100, 50]);
  expect(pixel(70, 20)).toEqual([162, 83, 83]);
  undo();
  expect(pixel(70, 20)).toEqual([180, 117, 117]);
  expect(pixel(20, 20)).toEqual([225, 146, 146]);
});

it("ぼかしの四角は上の行から順に周囲 3 × 3 の平均へ近づける（Java 版と同じ）", () => {
  fill(1, [0, 0], [150, 300]);
  fill(2, [150, 0], [300, 300]);
  tool(1, 3);
  chooseDraw("四角");
  drag([100, 50], [200, 100]);
  expect([146, 147, 148, 149, 150, 151, 152, 153].map((x) => pixel(x, 75)[0])).toEqual([0, 0, 2, 42, 215, 250, 254, 255]);
});

it("モザイクの四角は (2, 1) を起点に並ぶブロックの平均に置き換える", () => {
  fill(1, [0, 0], [5, 300]);
  fill(2, [5, 0], [300, 300]);
  tool(0, 5);
  chooseDraw("四角");
  drag([0, 10], [20, 20]);
  expect([1, 2, 7, 8].map((x) => pixel(x, 15))).toEqual([gray(0), gray(127), gray(127), gray(255)]);
});

it("モザイク・覆い焼きの線楕円は輪郭だけに、水彩の四角は何もしない", () => {
  fill(3, [0, 0], [300, 300]);
  tool(1);
  chooseDraw("線楕円");
  drag([10, 10], [110, 110]);
  expect(pixel(10, 60)).toEqual([225, 146, 146]);
  expect(pixel(60, 60)).toEqual([180, 117, 117]);
  tool(0, 2);
  chooseDraw("四角");
  drag([150, 150], [200, 200]);
  expect(pixel(170, 170)).toEqual([180, 117, 117]);
});
