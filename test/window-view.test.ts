import { beforeEach, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

const byId = (id: string) => document.getElementById(id)!;
const container = () => byId("neo-container");
const px = (element: HTMLElement, name: "left" | "top" | "width" | "height") => parseFloat(element.style[name]);
const toggle = () => [...document.querySelectorAll("button")].find((button) => button.textContent === "窓")!.click();
let size = [520, 460];

beforeEach(() => {
  vi.restoreAllMocks();
  size = [520, 460];
  document.body.innerHTML = '<main><div class="neo-applet-paintbbs" data-width="520" data-height="460"></div><p>後ろ</p></main>';
  Neo.params = { paintbbs: { image_width: "600", image_height: "600" } };
  Neo.init();
  Neo.start();
  // 広げている間は、ブラウザの大きさになる
  const full = () => container().style.width === "100%";
  vi.spyOn(container(), "clientWidth", "get").mockImplementation(() => (full() ? size[0]! : 520));
  vi.spyOn(container(), "clientHeight", "get").mockImplementation(() => (full() ? size[1]! : 460));
});

it("画面いっぱいに広げ、大きさの変化に合わせ、元の場所と大きさに戻す", () => {
  const states: boolean[] = [];
  const listen = (event: Event) => states.push((event as CustomEvent<{ fullscreen: boolean }>).detail.fullscreen);
  document.addEventListener("neo:fullscreenchange", listen);
  const before = px(byId("neo-viewport"), "width");
  size = [1200, 900];
  toggle();
  expect(byId("NEO").parentElement).toBe(document.body);
  expect(px(byId("neo-viewport"), "width")).toBe(600);
  expect(document.documentElement.style.overflow).toBe("hidden");
  size = [500, 900];
  window.dispatchEvent(new Event("resize"));
  expect(px(byId("neo-viewport"), "width")).toBeLessThan(before);

  toggle();
  expect(byId("NEO").parentElement?.tagName).toBe("MAIN");
  expect(byId("NEO").nextElementSibling?.textContent).toBe("後ろ");
  expect(document.querySelector("main")!.children).toHaveLength(2);
  expect(container().style.width).toBe("520px");
  expect(px(byId("neo-viewport"), "width")).toBe(before);
  expect(document.documentElement.style.overflow).toBe("");
  expect(states).toEqual([true, false]);
  document.removeEventListener("neo:fullscreenchange", listen);
});

/** 描画の計算をしないテスト環境で、`win` の位置と大きさを決める */
const layOut = (win: HTMLElement, width: number, height: () => number) => {
  vi.spyOn(win, "offsetLeft", "get").mockImplementation(() => px(win, "left") || 0);
  vi.spyOn(win, "offsetTop", "get").mockImplementation(() => px(win, "top") || 0);
  vi.spyOn(win, "offsetWidth", "get").mockReturnValue(width);
  vi.spyOn(win, "offsetHeight", "get").mockImplementation(height);
};
const drag = (win: HTMLElement, ...points: [number, number][]) => {
  const title = win.querySelector(".neo-window-title")!;
  const send = (type: string, [clientX, clientY]: [number, number]) =>
    title.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX, clientY, pointerId: 1 }));
  send("pointerdown", points[0]!);
  for (const point of points.slice(1)) send("pointermove", point);
  send("pointerup", points[points.length - 1]!);
};
const at = (win: HTMLElement) => [px(win, "left"), px(win, "top")];

it("描画画面の外と上端のバーの上には動かせない", () => {
  const toolbar = byId("neo-toolbar");
  layOut(toolbar, 64, () => 400);
  toolbar.style.left = "100px";
  toolbar.style.top = "30px";
  drag(toolbar, [110, 35], [900, 900]);
  expect(at(toolbar)).toEqual([520 - 64, 460 - 400]);
  drag(toolbar, [470, 65], [-500, -500]);
  expect(at(toolbar)).toEqual([0, 28]);
  // 押した所に戻れば、元の位置に付いてくる
  drag(toolbar, [10, 35], [-500, -500], [60, 45]);
  expect(at(toolbar)).toEqual([50, 38]);
});

it("描画画面より大きいウインドウは、タイトルが見えるように左上へ合わせる", () => {
  const toolbar = byId("neo-toolbar");
  layOut(toolbar, 600, () => 700);
  drag(toolbar, [10, 35], [300, 300]);
  expect(at(toolbar)).toEqual([0, 28]);
});

it("外に出るウインドウは、小さくしたときも戻したときも全体を中へ入れる", () => {
  size = [1200, 900];
  toggle();
  const toolbar = byId("neo-toolbar");
  layOut(toolbar, 64, () => 400);
  drag(toolbar, [10, 10], [1100, 890]);
  expect(at(toolbar)).toEqual([1090, 500]);
  size = [900, 700];
  window.dispatchEvent(new Event("resize"));
  expect(at(toolbar)).toEqual([900 - 64, 300]);
  toggle();
  expect(at(toolbar)).toEqual([520 - 64, 60]);
});

it("レイヤーを増やしたときと、閉じている間に戻したときも中へ入れる", () => {
  byId("neo-layer").click();
  const win = byId("neo-layer-window");
  const rows = () => win.querySelectorAll(".neo-layer-item").length;
  layOut(win, 180, () => (win.hidden ? 0 : 30 + rows() * 20));
  vi.spyOn(win, "offsetWidth", "get").mockImplementation(() => (win.hidden ? 0 : 180));
  drag(win, [10, 10], [900, 900]);
  expect(at(win)).toEqual([340, 390]);
  win.querySelector<HTMLElement>(".neo-layer-menu")!.click();
  [...win.querySelectorAll<HTMLElement>(".neo-menu-item")].find((item) => item.textContent === "新規レイヤー")!.click();
  expect(at(win)).toEqual([340, 370]);

  size = [1200, 900];
  toggle();
  drag(win, [10, 10], [2000, 2000]);
  win.querySelector<HTMLElement>(".neo-window-close")!.click();
  toggle();
  byId("neo-layer").click();
  expect(at(win)).toEqual([340, 370]);
});
