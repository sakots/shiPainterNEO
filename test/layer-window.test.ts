import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  // 不透明度のバーを左端 100px・幅 100px とする
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(100, 0, 100, 20));
  Neo.params = { paintbbs: {} };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
});

const row = () => document.getElementById("neo-layer") as HTMLElement;
const win = () => document.getElementById("neo-layer-window");
const items = () => [...(win()?.querySelectorAll<HTMLElement>(".neo-layer-item") ?? [])];
/** 番号 `layer` の行 */
const item = (layer: number) => items().find((element) => element.querySelector(".neo-layer-name")?.textContent === `レイヤー${layer}`)!;
const name = (layer: number) => item(layer).querySelector<HTMLElement>(".neo-layer-name")!;
const bar = (layer: number) => item(layer).querySelector<HTMLElement>(".neo-layer-alpha")!;
const eye = (layer: number) => item(layer).querySelector<HTMLElement>(".neo-layer-visible")!;
const alpha = (layer: number) => bar(layer).textContent;
const isHidden = (layer: number) => item(layer).classList.contains("neo-hidden");
const selected = () =>
  items()
    .filter((element) => element.classList.contains("neo-selected"))
    .map((element) => element.querySelector(".neo-layer-name")?.textContent);
const pointer = (target: EventTarget, type: string, x: number, y = 10) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1 }));
const filled = (layer: number) => Number(bar(layer).style.background.match(/#000000 ([\d.]+)%/)?.[1]);

describe("ウインドウを開く", () => {
  it("起動直後は無く、初めてのクリックで開いて切り替えない", () => {
    expect(win()).toBeNull();
    row().click();
    expect(win()?.hidden).toBe(false);
    expect(win()?.querySelector(".neo-window-title")?.textContent).toContain("レイヤー");
    expect(row().textContent).toBe("レイヤー0");
  });
});

describe("レイヤーの一覧", () => {
  beforeEach(() => row().click());

  it("番号の大きい順に並び、すべて 100% で レイヤー0 に赤枠", () => {
    expect(items().map((element) => element.querySelector(".neo-layer-name")?.textContent)).toEqual(["レイヤー1", "レイヤー0"]);
    expect([alpha(1), alpha(0)]).toEqual(["100%", "100%"]);
    expect(filled(0)).toBe(100);
    expect(selected()).toEqual(["レイヤー0"]);
  });

  it("レイヤーの行での切り替えが一覧に出る", () => {
    row().click();
    expect(row().textContent).toBe("レイヤー1");
    expect(selected()).toEqual(["レイヤー1"]);
  });
});

describe("名前で選ぶ", () => {
  it("名前のクリックで選択し、レイヤーの行にも出る", () => {
    row().click();
    name(1).click();
    expect(selected()).toEqual(["レイヤー1"]);
    expect(row().textContent).toBe("レイヤー1");
  });
});

describe("不透明度", () => {
  beforeEach(() => row().click());

  it("バーを押すと選択し、押した位置の不透明度になる", () => {
    pointer(bar(1), "pointerdown", 150);
    pointer(bar(1), "pointerup", 150);
    expect(selected()).toEqual(["レイヤー1"]);
    // 255 段階の 127 は、切り捨てて 49%
    expect(alpha(1)).toBe("49%");
    expect(filled(1)).toBeCloseTo((127 / 255) * 100, 3);
  });

  it("バーの外まで動かすと追従し、0% で非表示になる", () => {
    pointer(bar(0), "pointerdown", 150);
    pointer(bar(0), "pointermove", 0);
    pointer(bar(0), "pointerup", 0);
    expect(alpha(0)).toBe("0%");
    expect(isHidden(0)).toBe(true);
    expect(row().classList.contains("neo-hidden")).toBe(true);
  });
});

describe("表示・非表示", () => {
  beforeEach(() => row().click());

  it("丸で 0% と 100% を切り替え、選択は変えない", () => {
    pointer(bar(1), "pointerdown", 150);
    pointer(bar(1), "pointerup", 150);
    name(0).click();
    eye(1).click();
    expect([alpha(1), isHidden(1)]).toEqual(["0%", true]);
    eye(1).click();
    expect([alpha(1), isHidden(1)]).toEqual(["100%", false]);
    expect(selected()).toEqual(["レイヤー0"]);
  });

  it("レイヤーの行の右クリックもウインドウに出る", () => {
    row().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    expect([alpha(0), isHidden(0)]).toEqual(["0%", true]);
  });
});

describe("ウインドウの移動と開閉", () => {
  it("動かして × で閉じ、レイヤーの行のクリックで切り替えて同じ位置に開く", () => {
    const container = document.getElementById("neo-container")!;
    vi.spyOn(container, "clientWidth", "get").mockReturnValue(500);
    vi.spyOn(container, "clientHeight", "get").mockReturnValue(500);
    row().click();
    const title = win()!.querySelector<HTMLElement>(".neo-window-title")!;
    vi.spyOn(win()!, "offsetLeft", "get").mockImplementation(() => parseFloat(win()!.style.left) || 0);
    vi.spyOn(win()!, "offsetTop", "get").mockImplementation(() => parseFloat(win()!.style.top) || 0);
    const left = win()!.offsetLeft;
    const top = win()!.offsetTop;
    pointer(title, "pointerdown", 10, 10);
    pointer(title, "pointermove", 40, 60);
    pointer(title, "pointerup", 40, 60);
    win()!.querySelector<HTMLElement>(".neo-window-close")!.click();
    expect(win()?.hidden).toBe(true);
    row().click();
    expect(win()?.hidden).toBe(false);
    expect(row().textContent).toBe("レイヤー1");
    expect([win()!.style.left, win()!.style.top]).toEqual([`${left + 30}px`, `${top + 50}px`]);
  });
});
