import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";
import { nextTool } from "./next-tool";

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  // 地の部分を左端 100px・幅 50px とする
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(100, 0, 50, 16));
  Neo.params = { paintbbs: {} };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
});

const slider = (name: string) => document.getElementById(`neo-slider-${name}`) as HTMLElement;
const bar = (name: string) => slider(name).querySelector<HTMLElement>(".neo-slider-bar")!;
const label = (name: string) => bar(name).textContent;
const labels = () => ["r", "g", "b", "a"].map(label);
const down = (name: string) => slider(name).querySelector<HTMLElement>(".neo-slider-down")!;
const up = (name: string) => slider(name).querySelector<HTMLElement>(".neo-slider-up")!;
const pointer = (target: EventTarget, type: string, x: number) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: 8, pointerId: 1 }));
/** 地の部分の `x` を押して離す */
const pressBar = (name: string, x: number) => {
  pointer(bar(name), "pointerdown", x);
  pointer(bar(name), "pointerup", x);
};

const tips = () => [...document.querySelectorAll<HTMLElement>("#neo-palette > .neo-color-tip")];
const toHex = (color: string) => {
  if (color.startsWith("#")) return color.toLowerCase();
  const rgb = color.match(/\d+/g) ?? [];
  return `#${rgb.slice(0, 3).map((value) => Number(value).toString(16).padStart(2, "0")).join("")}`;
};
const colors = () => tips().map((element) => toHex(element.style.backgroundColor));
const tool = (group: number) => document.getElementById(`neo-tool${group}`) as HTMLElement;

describe("スライダーの表示", () => {
  it("パレットの下に R・G・B・A を並べ、起動直後は R0・G0・B0・A255", () => {
    expect(document.getElementById("neo-palette")?.nextElementSibling).toBe(slider("r"));
    expect(labels()).toEqual(["R0", "G0", "B0", "A255"]);
  });
});

describe("スライダーの操作", () => {
  it("押した位置に比例した値になる", () => {
    pressBar("r", 125);
    expect(label("r")).toBe("R128");
  });

  it("押したままスライダーの外へ動かしても追従し、範囲に収める", () => {
    pointer(bar("g"), "pointerdown", 100);
    pointer(bar("g"), "pointermove", 300);
    pointer(bar("g"), "pointerup", 300);
    expect(label("g")).toBe("G255");
    pointer(bar("g"), "pointermove", 100);
    expect(label("g")).toBe("G255");
  });

  it("端のボタンで 1 ずつ増減し、0 未満にならない", () => {
    up("b").click();
    up("b").click();
    down("b").click();
    down("b").click();
    down("b").click();
    expect(label("b")).toBe("B0");
    up("a").click();
    expect(label("a")).toBe("A255");
  });
});

describe("現在の色との連動", () => {
  it("パレットで選んだ色が R・G・B になる", () => {
    tips()[4]!.click();
    expect(labels().slice(0, 3)).toEqual(["R250", "G150", "B150"]);
  });

  it("R・G・B を変えると選択中のパレットの色も変わる", () => {
    tips()[4]!.click();
    down("b").click();
    expect(colors()[4]).toBe("#fa9695");
  });

  it("パレットの色を選んでいなければ、現在の色だけが変わる", () => {
    const before = colors();
    pressBar("r", 150);
    expect(colors()).toEqual(before);
    tips()[1]!.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    expect(colors()[1]).toBe("#ff0000");
    expect(colors()[0]).toBe("#000000");
  });
});

describe("ツールごとの不透明度", () => {
  it.each([
    [0, [255, 180, 64, 120, 164, 50]],
    [1, [64, 64, 128, 255, 255]],
    [2, [255, 255, 255, 255]],
    [3, [255, 255, 255, 255]],
  ])("系統 %i の初期値", (group, alphas) => {
    if (group !== 0) nextTool(tool(group));
    const seen = [];
    for (let i = 0; i < alphas.length; i++) {
      seen.push(label("a"));
      nextTool(tool(group));
    }
    expect(seen).toEqual(alphas.map((alpha) => `A${alpha}`));
  });

  it("A はツールごとに記憶し、R・G・B はツールに関係ない", () => {
    pressBar("a", 114);
    pressBar("r", 133);
    expect(label("a")).toBe("A71");
    nextTool(tool(0));
    expect([label("a"), label("r")]).toEqual(["A180", "R168"]);
    for (let i = 0; i < 5; i++) nextTool(tool(0));
    expect([label("a"), label("r")]).toEqual(["A71", "R168"]);
  });
});

describe("HSB 表示", () => {
  const pick = (hex: string) => tips().find((tip) => toHex(tip.style.backgroundColor) === hex)!.click();
  const rightClick = (name: string) =>
    slider(name).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
  const fills = () => ["r", "g", "b"].map((name) => bar(name).style.background.match(/^linear-gradient\(to right, (.+?) [\d.]+%/)?.[1]);

  it("右クリックで H・S・B に切り替え、Java 版と同じ値を表示する", () => {
    pick("#fa9696");
    rightClick("r");
    expect(labels()).toEqual(["H0", "S102", "B250", "A255"]);
    expect(fills().map((color) => toHex(color!))).toEqual(["#ff00ff", "#00ffff", "#ffffff"]);
    pick("#8080ff");
    expect(labels().slice(0, 3)).toEqual(["H170", "S127", "B255"]);
    rightClick("g");
    expect(labels().slice(0, 3)).toEqual(["R128", "G128", "B255"]);
  });

  it("H・S・B を変えると Java 版と同じ色になり、ほかの 2 本は変えない", () => {
    pick("#8080ff");
    rightClick("a");
    for (let i = 0; i < 5; i++) up("r").click();
    expect(labels().slice(0, 3)).toEqual(["H175", "S127", "B255"]);
    expect(colors()).toContain("#8f80ff");
    for (let i = 0; i < 10; i++) down("g").click();
    for (let i = 0; i < 7; i++) down("b").click();
    expect(labels().slice(0, 3)).toEqual(["H175", "S117", "B248"]);
    rightClick("a");
    expect(labels().slice(0, 3)).toEqual(["R148", "G134", "B248"]);
  });
});
