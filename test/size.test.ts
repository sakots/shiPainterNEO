import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  // 表示部を上端 200px・高さ 22px とする
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 200, 40, 22));
  Neo.params = { paintbbs: {} };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
});

const size = () => document.getElementById("neo-size") as HTMLElement;
const view = () => size().querySelector<HTMLElement>(".neo-size-view")!;
const label = () => view().textContent;
const up = () => size().querySelector<HTMLElement>(".neo-size-up")!;
const down = () => size().querySelector<HTMLElement>(".neo-size-down")!;
/** 黒く塗られた割合（%） */
const filled = () => Number(view().style.background.match(/#000000 ([\d.]+)%/)?.[1]);
const pointer = (target: EventTarget, type: string, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: 10, clientY: y, pointerId: 1 }));
const tool = (group: number) => document.getElementById(`neo-tool${group}`) as HTMLElement;
const toHex = (color: string) => {
  if (color.startsWith("#")) return color.toLowerCase();
  const rgb = color.match(/\d+/g) ?? [];
  return `#${rgb.slice(0, 3).map((value) => Number(value).toString(16).padStart(2, "0")).join("")}`;
};
const arrowColors = () => [up(), down()].map((button) => toHex(button.style.color));

describe("サイズの行の表示", () => {
  it("A スライダーの下にあり、起動直後は 0 で塗りが無く、矢印は黒", () => {
    expect(document.getElementById("neo-slider-a")?.nextElementSibling).toBe(size());
    expect(label()).toBe("0");
    expect(filled()).toBe(0);
    expect(arrowColors()).toEqual(["#000000", "#000000"]);
  });

  it("矢印は現在の色で描く", () => {
    document.querySelectorAll<HTMLElement>("#neo-palette > .neo-color-tip")[4]!.click();
    expect(arrowColors()).toEqual(["#fa9696", "#fa9696"]);
    document.querySelector<HTMLElement>("#neo-slider-g .neo-slider-down")!.click();
    expect(arrowColors()).toEqual(["#fa9596", "#fa9596"]);
  });
});

describe("サイズの操作", () => {
  it("押した高さに比例した値になる", () => {
    pointer(view(), "pointerdown", 211);
    pointer(view(), "pointerup", 211);
    expect(label()).toBe("11");
    expect(filled()).toBe(50);
  });

  it("押したまま表示部の外へ動かしても追従し、範囲に収める", () => {
    pointer(view(), "pointerdown", 200);
    pointer(view(), "pointermove", 400);
    pointer(view(), "pointerup", 400);
    expect(label()).toBe("22");
    pointer(view(), "pointermove", 200);
    expect(label()).toBe("22");
  });

  it("↓ で 1 増やし ↑ で 1 減らし、0 未満にならない", () => {
    down().click();
    down().click();
    up().click();
    up().click();
    up().click();
    expect(label()).toBe("0");
  });
});

describe("ツールごとのサイズ", () => {
  it.each([
    [0, [[0, 22], [12, 17], [12, 17], [1, 31], [0, 7], [0, 22]]],
    [1, [[12, 17], [12, 17], [10, 22], [10, 254], [0, 254]]],
    [2, [[0, 22], [0, 254], [0, 254], [0, 254]]],
    [3, [[13, 22], [13, 17], [0, 254], [0, 22]]],
  ])("系統 %i の初期値と最大値", (group, sizes) => {
    if (group !== 0) tool(group).click();
    const seen = [];
    for (let i = 0; i < sizes.length; i++) {
      const initial = Number(label());
      pointer(view(), "pointerdown", 1000);
      pointer(view(), "pointerup", 1000);
      seen.push([initial, Number(label())]);
      tool(group).click();
    }
    expect(seen).toEqual(sizes);
  });

  it("最大値で止まり、すべて黒く塗る", () => {
    tool(0).click();
    for (let i = 0; i < 10; i++) down().click();
    expect(label()).toBe("17");
    expect(filled()).toBe(100);
  });

  it("サイズはツールごとに記憶する", () => {
    for (let i = 0; i < 5; i++) down().click();
    tool(0).click();
    expect(label()).toBe("12");
    for (let i = 0; i < 5; i++) tool(0).click();
    expect(label()).toBe("5");
  });
});
