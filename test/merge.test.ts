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
const layer = (n: number) => [...document.querySelectorAll<HTMLElement>(".neo-layer-item")]
  .find((item) => item.querySelector(".neo-layer-name")!.textContent === `レイヤー${n}`)!;
const select = (n: number) => layer(n).querySelector<HTMLElement>(".neo-layer-name")!.click();
const toggle = (n: number) => layer(n).querySelector<HTMLElement>(".neo-layer-visible")!.click();
const alpha = (n: number, value: number) => {
  const bar = layer(n).querySelector(".neo-layer-alpha")!;
  pointer("pointerdown", [value, 5], bar);
  pointer("pointerup", [value, 5], bar);
};
const selectMerge = () => {
  for (let i = 0; i < 5; i++) nextTool(document.querySelector<HTMLElement>("#neo-tool1")!);
};
const line = (n: number, y: number, swatch = 1) => {
  select(n);
  click(`#neo-palette .neo-color-tip:nth-child(${swatch})`);
  drag([0, y], [150, y]);
};
const pixel = (x: number, y: number) => [...shown.data.slice((y * 300 + x) * 4, (y * 300 + x) * 4 + 3)];
const gray = (v: number) => [v, v, v];

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    putImageData(image: ImageData) { shown = image; },
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 20));
  Neo.params = { paintbbs: { layer_count: "4" } };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  canvas().getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
  click("#neo-layer");
});

it("下から上に重ね、逆向きに囲った範囲だけを選択中のレイヤーに移す", () => {
  line(0, 30);
  line(1, 32, 5);
  line(2, 30, 12);
  line(2, 34, 12);
  line(3, 36);
  toggle(3);
  select(1);
  selectMerge();
  // 線四角でも枠内全体をまとめる。
  pointer("pointerdown", [0, 0], document.querySelector("#neo-draw")!);
  const outline = [...document.querySelectorAll(".neo-list > *")].find((item) => item.textContent === "線四角")!;
  pointer("pointerup", [0, 0], outline);
  drag([120, 38], [100, 28]);
  toggle(0);
  toggle(2);
  expect(pixel(100, 30)).toEqual([153, 203, 123]);
  expect(pixel(119, 34)).toEqual([153, 203, 123]);
  expect(pixel(100, 32)).toEqual([250, 150, 150]);
  expect(pixel(99, 30)).toEqual(gray(255));
  expect(pixel(120, 34)).toEqual(gray(255));
  expect(pixel(110, 36)).toEqual(gray(255));
  toggle(1);
  toggle(0);
  toggle(2);
  toggle(3);
  expect(pixel(99, 30)).toEqual([153, 203, 123]);
  expect(pixel(100, 30)).toEqual(gray(255));
  expect(pixel(119, 34)).toEqual(gray(255));
  expect(pixel(120, 34)).toEqual([153, 203, 123]);
  expect(pixel(110, 36)).toEqual(gray(0));
});

it("Java 版と同じ計算で重ね、結合後も不透明度は変えない", () => {
  line(0, 30, 5);
  alpha(0, 73);
  const bar = document.querySelector("#neo-slider-a .neo-slider-bar")!;
  pointer("pointerdown", [49, 5], bar);
  pointer("pointerup", [49, 5], bar);
  line(1, 30);
  alpha(1, 50);
  selectMerge();
  drag([10, 25], [30, 35]);
  expect(pixel(20, 30)).toEqual([224, 196, 196]);
  expect(layer(0).querySelector(".neo-layer-alpha")!.textContent).toBe("72%");
  expect(layer(1).querySelector(".neo-layer-alpha")!.textContent).toBe("49%");
});

it("半透明の色を背景と混ぜずに転写し、キャンバス外で離しても端まで結合する", () => {
  line(0, 30, 5);
  line(2, 30);
  alpha(2, 50);
  toggle(0);
  select(1);
  selectMerge();
  drag([18, 27], [-5, 35]);
  toggle(0);
  toggle(2);
  expect(pixel(0, 30)).toEqual([126, 76, 76]);
  expect(pixel(17, 30)).toEqual([126, 76, 76]);
  expect(pixel(18, 30)).toEqual([250, 150, 150]);
});

it("レイヤーの不透明度と選択を保ち、結合を一操作で取り消し・やり直しする", () => {
  line(1, 30);
  alpha(0, 50);
  selectMerge();
  pointer("pointerdown", [100, 28]);
  pointer("pointermove", [120, 35]);
  expect(pixel(110, 30)).toEqual(gray(0));
  pointer("pointerup", [120, 35]);
  expect(pixel(110, 30)).toEqual(gray(128));
  expect(pixel(120, 30)).toEqual(gray(0));
  select(2);
  click("#neo-topbar button:nth-child(4)");
  expect(pixel(110, 30)).toEqual(gray(0));
  expect(document.querySelector("#neo-layer")!.textContent).toBe("レイヤー2");
  click("#neo-topbar button:nth-child(3)");
  expect(pixel(110, 30)).toEqual(gray(128));
  click("#neo-topbar button:nth-child(4)");
  toggle(1);
  expect(pixel(110, 30)).toEqual(gray(255));
});

it.each(["タップ", "キャンセル", "ツール切り替え", "結合先が非表示", "表示が1枚", "空の範囲"])("%s では画素と履歴を変えない", (reason) => {
  if (reason === "結合先が非表示") toggle(0);
  if (reason === "表示が1枚") for (const n of [1, 2, 3]) toggle(n);
  const source = reason === "表示が1枚" ? 0 : 1;
  line(source, reason === "空の範囲" ? 50 : 30);
  select(0);
  selectMerge();
  pointer("pointerdown", [100, 28]);
  const end: Point = reason === "タップ" ? [100, 28] : [120, 35];
  pointer("pointermove", end);
  if (reason === "ツール切り替え") click("#neo-tool0");
  pointer(reason === "キャンセル" ? "pointercancel" : "pointerup", end);
  const y = reason === "空の範囲" ? 50 : 30;
  expect(pixel(110, y)).toEqual(gray(0));
  click("#neo-topbar button:nth-child(4)");
  expect(pixel(110, y)).toEqual(gray(255));
});
