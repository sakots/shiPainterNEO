import { beforeEach, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  // 選ぶ場所の左上を原点にする
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 121, 100));
  Neo.params = { paintbbs: {} };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
});

const byId = (id: string) => document.getElementById(id);
const win = () => byId("neo-color-window");
const picker = () => win()!.querySelector<HTMLElement>(".neo-color-picker")!;
const box = (name: "new" | "old") => win()!.querySelector<HTMLElement>(`.neo-color-${name}`)!.style.backgroundColor;
const pointer = (type: string, x: number, y: number) =>
  picker().dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1 }));
const press = (x: number, y: number) => {
  pointer("pointerdown", x, y);
  pointer("pointerup", x, y);
};
const labels = () => ["r", "g", "b"].map((name) => byId(`neo-slider-${name}`)!.querySelector(".neo-slider-bar")!.textContent);
const pick = (n: number) => document.querySelector<HTMLElement>(`#neo-palette .neo-color-tip:nth-child(${n})`)!.click();

it("「カラー」ボタンで開き、押し直しても閉じず、× で閉じる", () => {
  const button = byId("neo-color")!;
  expect(button.textContent).toBe("カラー");
  expect(byId("neo-tool3")!.nextElementSibling).toBe(button);
  expect(win()).toBeNull();
  button.click();
  expect(win()).not.toBeNull();
  button.click();
  expect(document.querySelectorAll("#neo-color-window")).toHaveLength(1);
  expect([box("new"), box("old")]).toEqual(["rgb(0, 0, 0)", "rgb(0, 0, 0)"]);
  win()!.querySelector<HTMLElement>(".neo-window-close")!.click();
  expect(win()).toBeNull();
});

it("四角と帯で Java 版と同じ色を選び、選ぶ直前の色を枠に出す", () => {
  pick(5);
  byId("neo-color")!.click();
  press(40, 40);
  expect(labels()).toEqual(["R102", "G42", "B42"]);
  expect([box("new"), box("old")]).toEqual(["rgb(102, 42, 42)", "rgb(250, 150, 150)"]);
  press(10, 90);
  expect(labels()).toEqual(["R230", "G24", "B24"]);
  press(110, 33);
  expect(labels()).toEqual(["R28", "G230", "B24"]);
  // 押したまま動かす
  pointer("pointerdown", 20, 20);
  pointer("pointermove", 80, 70);
  pointer("pointerup", 80, 70);
  expect(labels()).toEqual(["R148", "G179", "B147"]);
});

it("パレットで色を変えても選択は変えず、閉じて開き直しても前のまま", () => {
  byId("neo-color")!.click();
  press(10, 90);
  pick(8);
  expect(labels()).toEqual(["R128", "G128", "B255"]);
  win()!.querySelector<HTMLElement>(".neo-window-close")!.click();
  byId("neo-color")!.click();
  expect(box("new")).toBe("rgb(230, 24, 24)");
  // 色相は 0 のまま、明度は 0.9 のまま
  press(50, 90);
  expect(labels()).toEqual(["R230", "G118", "B118"]);
});
