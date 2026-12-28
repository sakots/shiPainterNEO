import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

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
  .find((item) => item.querySelector(".neo-layer-name")!.textContent === `ﾚｲﾔｰ${n}`)!;
const select = (n: number) => layer(n).querySelector<HTMLElement>(".neo-layer-name")!.click();
const toggle = (n: number) => layer(n).querySelector<HTMLElement>(".neo-layer-visible")!.click();
const alphaText = (n: number) => layer(n).querySelector(".neo-layer-alpha")!.textContent;
/** レイヤーの不透明度のバー（幅 100）の `x` を押す */
const alpha = (n: number, x: number) => {
  const bar = layer(n).querySelector(".neo-layer-alpha")!;
  pointer("pointerdown", [x, 5], bar);
  pointer("pointerup", [x, 5], bar);
};
/** ツールの A を 125 にする（スライダーの地は幅 100） */
const toolAlpha125 = () => {
  const bar = document.querySelector("#neo-slider-a .neo-slider-bar")!;
  pointer("pointerdown", [49, 5], bar);
  pointer("pointerup", [49, 5], bar);
};
const line = (n: number, from: Point, to: Point, swatch = 1) => {
  select(n);
  click(`#neo-palette .neo-color-tip:nth-child(${swatch})`);
  drag(from, to);
};
/** レイヤーのメニューの `label` を実行する */
const run = (label: string) => {
  click("#neo-layer-window .neo-layer-menu");
  [...document.querySelectorAll("#neo-layer-window .neo-list > *")]
    .find((item) => item.textContent === label)!
    .dispatchEvent(new MouseEvent("click", { bubbles: true }));
};
/** 確認に `ok` で答えて可視レイヤーの結合を実行する */
const mergeVisible = (ok = true) => {
  const confirm = vi.fn(() => ok);
  vi.stubGlobal("confirm", confirm);
  run("可視レイヤーの結合");
  return confirm;
};
const undo = () => click("#neo-topbar button:nth-child(3)");
const redo = () => click("#neo-topbar button:nth-child(2)");
const pixel = (x: number, y: number) => [...shown.data.slice((y * 300 + x) * 4, (y * 300 + x) * 4 + 3)];
const gray = (v: number) => [v, v, v];

beforeEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    putImageData(image: ImageData) { shown = image; },
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 20));
  Neo.params = { paintbbs: {} };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  canvas().getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
  click("#neo-layer");
});

it("確認してから表示中のレイヤーを選択中のレイヤーにまとめ、不透明度を 100% にする（Java 版と同じ色）", () => {
  line(0, [0, 30], [150, 30], 5);
  select(1);
  toolAlpha125();
  line(1, [20, 0], [20, 60]);
  alpha(1, 50);
  const confirm = mergeVisible();
  expect(confirm).toHaveBeenCalledWith("可視レイヤーを結合しますか？");
  expect(pixel(20, 30)).toEqual([190, 114, 114]);
  expect([alphaText(0), alphaText(1)]).toEqual(["100%", "100%"]);
  toggle(1);
  expect(pixel(20, 30)).toEqual(gray(255));
  expect(pixel(5, 30)).toEqual(gray(255));
});

it("非表示のレイヤーは変えない", () => {
  line(0, [0, 30], [150, 30]);
  line(1, [0, 40], [150, 40]);
  toggle(1);
  select(0);
  mergeVisible();
  expect(alphaText(1)).toBe("0%");
  toggle(1);
  expect(pixel(5, 40)).toEqual(gray(0));
  expect(pixel(5, 30)).toEqual(gray(0));
});

it("非表示のレイヤーを選択していれば、その画素を置き換えて非表示のままにする", () => {
  line(0, [0, 30], [150, 30]);
  line(1, [0, 40], [150, 40]);
  toggle(1);
  mergeVisible();
  expect(alphaText(1)).toBe("0%");
  expect(pixel(5, 30)).toEqual(gray(255));
  toggle(1);
  expect(pixel(5, 30)).toEqual(gray(0));
  expect(pixel(5, 40)).toEqual(gray(255));
});

it("反転のレイヤーは色を反転してまとめ、結合先の合成方法はノーマルにする", () => {
  line(0, [0, 30], [150, 30], 2);
  line(1, [0, 30], [150, 30], 2);
  run("プロパティ");
  document.querySelector<HTMLSelectElement>("#neo-layer-property select")!.value = "reverse";
  click("#neo-layer-property .neo-dialog-ok");
  alpha(1, 50);
  mergeVisible();
  expect(pixel(20, 30)).toEqual(gray(128));
  toggle(0);
  expect(pixel(20, 30)).toEqual(gray(128));
  run("プロパティ");
  expect(document.querySelector<HTMLSelectElement>("#neo-layer-property select")!.value).toBe("normal");
});

describe("取り消し", () => {
  beforeEach(() => {
    line(0, [0, 30], [150, 30]);
    // 幅 100 の 73 は 255 段階の 186（72%）
    alpha(0, 73);
  });

  it("確認を取り消せば何も変えない", () => {
    mergeVisible(false);
    expect(alphaText(0)).toBe("72%");
    alpha(0, 50);
    expect(pixel(5, 30)).toEqual(gray(128));
  });

  it("1 回の「戻る」で画素と不透明度を戻す", () => {
    mergeVisible();
    expect(alphaText(0)).toBe("100%");
    expect(pixel(5, 30)).toEqual(gray(69));
    undo();
    expect(alphaText(0)).toBe("72%");
    expect(pixel(5, 30)).toEqual(gray(69));
    // 不透明な黒のままなら、不透明度 49% で 128 になる
    alpha(0, 50);
    expect(pixel(5, 30)).toEqual(gray(128));
  });

  it("「進む」で結合し直す", () => {
    mergeVisible();
    undo();
    redo();
    expect(alphaText(0)).toBe("100%");
    // 結合で不透明度 186 の黒になっている
    alpha(0, 50);
    expect(pixel(5, 30)).toEqual(gray(163));
  });
});
