import { beforeEach, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

type Point = [number, number];
let shown: ImageData;
const canvas = () => document.querySelector<HTMLCanvasElement>("#neo-canvas")!;
const click = (selector: string) => document.querySelector<HTMLElement>(selector)!.click();
const pointer = (type: string, [clientX, clientY]: Point, target: EventTarget = canvas()) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX, clientY }));
const press = (point: Point) => {
  pointer("pointerdown", point);
  pointer("pointerup", point);
};
const drag = (start: Point, end: Point) => {
  pointer("pointerdown", start);
  pointer("pointermove", end);
  pointer("pointerup", end);
};
const chooseDraw = (label: string) => {
  pointer("pointerdown", [0, 0], document.getElementById("neo-draw")!);
  const item = [...document.querySelectorAll(".neo-list > *")].find((element) => element.textContent === label)!;
  pointer("pointerup", [0, 0], item);
};
const swatch = (n: number) => click(`#neo-palette .neo-color-tip:nth-child(${n})`);
/** ツールの A を 125 にする（スライダーの地は幅 100） */
const alpha125 = () => {
  const bar = document.querySelector("#neo-slider-a .neo-slider-bar")!;
  pointer("pointerdown", [49, 5], bar);
  pointer("pointerup", [49, 5], bar);
};
const fillButton = () => click("#neo-topbar button:nth-child(5)");
const undo = () => click("#neo-topbar button:nth-child(4)");
const drawLabel = () => document.getElementById("neo-draw")!.textContent;
const pixel = (x: number, y: number) => [...shown.data.slice((y * 300 + x) * 4, (y * 300 + x) * 4 + 3)];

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
  // 鉛筆の「四角」で黒の四角を塗る
  chooseDraw("四角");
  drag([50, 50], [150, 150]);
});

it("つながる範囲を下の色と混ぜずに現在の色と A に置き換え、1 回で取り消せる（Java 版と同じ）", () => {
  swatch(5);
  alpha125();
  fillButton();
  expect(drawLabel()).toBe("塗潰し");
  press([100, 100]);
  expect(pixel(100, 100)).toEqual([253, 204, 204]);
  expect(pixel(200, 200)).toEqual([255, 255, 255]);
  press([200, 200]);
  expect(pixel(200, 200)).toEqual([253, 204, 204]);
  undo();
  expect(pixel(200, 200)).toEqual([255, 255, 255]);
  expect(pixel(100, 100)).toEqual([253, 204, 204]);
});

it("消しやコピーでも現在の色とそのツールの A で塗る", () => {
  click("#neo-tool3");
  fillButton();
  expect(drawLabel()).toBe("塗潰し");
  press([100, 100]);
  expect(pixel(100, 100)).toEqual([0, 0, 0]);
  swatch(5);
  press([200, 200]);
  expect(pixel(200, 200)).toEqual([250, 150, 150]);
  click("#neo-tool2");
  fillButton();
  swatch(2);
  press([100, 100]);
  expect(pixel(100, 100)).toEqual([255, 255, 255]);
});

it("ツールを切り替えるか描画方法を選ぶと終わり、ツールの描画方法は変えない", () => {
  fillButton();
  click("#neo-tool1");
  click("#neo-tool0");
  expect(drawLabel()).toBe("四角");
  fillButton();
  chooseDraw("手書き");
  expect(drawLabel()).toBe("手書き");
  swatch(5);
  press([200, 200]);
  expect(pixel(200, 200)).toEqual([250, 150, 150]);
  expect(pixel(220, 220)).toEqual([255, 255, 255]);
});
