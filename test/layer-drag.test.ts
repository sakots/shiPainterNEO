import { beforeEach, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

type Point = [number, number];
let shown: ImageData;
const canvas = () => document.querySelector<HTMLCanvasElement>("#neo-canvas")!;
const click = (selector: string) => document.querySelector<HTMLElement>(selector)!.click();
const pointer = (type: string, [clientX, clientY]: Point, target: EventTarget = canvas()) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX, clientY }));
const items = () => [...document.querySelectorAll<HTMLElement>(".neo-layer-item")];
const item = (n: number) => items().find((element) => element.querySelector(".neo-layer-name")!.textContent === `レイヤー${n}`)!;
const names = () => items().map((element) => element.querySelector(".neo-layer-name")!.textContent);
const selected = () => document.querySelector(".neo-layer-item.neo-selected .neo-layer-name")!.textContent;
const alphaText = (n: number) => item(n).querySelector(".neo-layer-alpha")!.textContent;
/** 一覧の上から `index` 番目の行の中ほどの高さ（各行は高さ 20） */
const rowY = (index: number) => 110 + index * 20;
/** レイヤー `from` の名前を、上から `to` 番目の行までドラッグして離す */
const dragName = (from: number, to: number) => {
  const name = item(from).querySelector(".neo-layer-name")!;
  const start = rowY(items().indexOf(item(from)));
  pointer("pointerdown", [20, start], name);
  pointer("pointermove", [20, (start + rowY(to)) / 2], name);
  pointer("pointermove", [20, rowY(to)], name);
  pointer("pointerup", [20, rowY(to)], name);
};
const choices = () => [...document.querySelectorAll("#neo-layer-window .neo-layer-drop > *")].map((element) => element.textContent);
const choose = (label: string) =>
  [...document.querySelectorAll<HTMLElement>("#neo-layer-window .neo-layer-drop > *")].find((element) => element.textContent === label)!.click();
const undo = () => click("#neo-topbar button:nth-child(4)");
const pixel = (x: number, y: number) => [...shown.data.slice((y * 300 + x) * 4, (y * 300 + x) * 4 + 3)];
/** レイヤー `n` に、パレットの `swatch` 番目の色で x0〜x1 の帯を鉛筆の「四角」で塗る */
const band = (n: number, swatch: number, x0: number, x1: number) => {
  item(n).querySelector<HTMLElement>(".neo-layer-name")!.click();
  click(`#neo-palette .neo-color-tip:nth-child(${swatch})`);
  pointer("pointerdown", [x0, 60]);
  pointer("pointermove", [x1, 300]);
  pointer("pointerup", [x1, 300]);
};
const setAlpha = (n: number, x: number) => {
  const bar = item(n).querySelector(".neo-layer-alpha")!;
  pointer("pointerdown", [x, 5], bar);
  pointer("pointerup", [x, 5], bar);
};

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    putImageData(image: ImageData) { shown = image; },
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const index = items().indexOf(this);
    return index < 0 ? new DOMRect(0, 0, 100, 20) : new DOMRect(0, 100 + index * 20, 186, 20);
  });
  Neo.params = { paintbbs: { layer_count: "3" } };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  canvas().getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
  click("#neo-layer");
  // 鉛筆の描画方法を「四角」にする
  pointer("pointerdown", [0, 0], document.getElementById("neo-draw")!);
  pointer("pointerup", [0, 0], [...document.querySelectorAll(".neo-list > *")].find((element) => element.textContent === "四角")!);
});

it("別の行で離すと「移動」「結合」を選べ、「移動」でその位置へ並びを変え、1 回で取り消せる", () => {
  setAlpha(2, 50);
  expect(names()).toEqual(["レイヤー2", "レイヤー1", "レイヤー0"]);
  dragName(2, 2);
  expect(choices()).toEqual(["移動", "結合"]);
  choose("移動");
  expect(names()).toEqual(["レイヤー1", "レイヤー0", "レイヤー2"]);
  expect(selected()).toBe("レイヤー2");
  expect(alphaText(2)).toBe("49%");
  expect(choices()).toEqual([]);
  undo();
  expect(names()).toEqual(["レイヤー2", "レイヤー1", "レイヤー0"]);
});

it("「結合」で 2 枚を離した行のレイヤーにまとめ、Java 版と同じ色になり、1 回で取り消せる", () => {
  band(1, 8, 100, 200);
  band(2, 12, 200, 300);
  // 幅 100 の 73 は 72%、50 は 49%
  setAlpha(1, 73);
  setAlpha(2, 50);
  expect([pixel(150, 150), pixel(250, 150)]).toEqual([[163, 163, 255], [205, 230, 190]]);
  dragName(2, 1);
  choose("結合");
  expect([pixel(150, 150), pixel(250, 150)]).toEqual([[188, 188, 255], [218, 237, 208]]);
  expect([alphaText(1), alphaText(2)]).toEqual(["72%", "49%"]);
  expect(selected()).toBe("レイヤー1");
  item(1).querySelector<HTMLElement>(".neo-layer-visible")!.click();
  expect(pixel(250, 150)).toEqual([255, 255, 255]);
  undo();
  undo();
  expect([pixel(150, 150), pixel(250, 150)]).toEqual([[163, 163, 255], [205, 230, 190]]);
});

it("自分の行で離したときと、一覧の外を押したときは何もしない", () => {
  dragName(1, 1);
  expect(choices()).toEqual([]);
  dragName(1, 0);
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  expect(choices()).toEqual([]);
  expect(names()).toEqual(["レイヤー2", "レイヤー1", "レイヤー0"]);
});
