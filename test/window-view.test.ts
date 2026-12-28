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

it("外に出るウインドウは、小さくしたときも戻したときも描画画面の中へ入れる", () => {
  size = [1200, 900];
  toggle();
  const toolbar = byId("neo-toolbar");
  vi.spyOn(toolbar, "offsetLeft", "get").mockImplementation(() => px(toolbar, "left") || 0);
  vi.spyOn(toolbar, "offsetTop", "get").mockImplementation(() => px(toolbar, "top") || 0);
  vi.spyOn(toolbar, "offsetWidth", "get").mockReturnValue(64);
  toolbar.style.left = "1000px";
  toolbar.style.top = "800px";
  size = [900, 700];
  window.dispatchEvent(new Event("resize"));
  expect(px(toolbar, "left")).toBe(900 - 64);
  expect(px(toolbar, "top")).toBeLessThan(700);
  toggle();
  expect(px(toolbar, "left")).toBeLessThanOrEqual(520 - 64);
  expect(px(toolbar, "top")).toBeLessThanOrEqual(460 - 12);
});
