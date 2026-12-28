import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

const query = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const zoom = () => Number(/scale\(([\d.]+)\)/.exec(query("#neo-stage").style.transform)![1]);
const fire = (target: HTMLElement, type: string, x = 0, pointerType = "touch") =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, pointerId: 1, pointerType }));
/** ブラウザが後から送る click */
const nativeClick = (target: HTMLElement) =>
  target.dispatchEvent(new PointerEvent("click", { bubbles: true, cancelable: true, detail: 1, pointerType: "touch" }));
const tip = (n: number) => query(`#neo-palette .neo-color-tip:nth-child(${n})`);

beforeEach(() => {
  // happy-dom には無い
  vi.stubGlobal("visualViewport", Object.assign(new EventTarget(), { offsetLeft: 0, offsetTop: 0, width: 400, height: 700 }));
  Object.defineProperty(navigator, "maxTouchPoints", { value: 5, configurable: true });
  Neo.params = { paintbbs: {} };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (navigator as { maxTouchPoints?: number }).maxTouchPoints;
});

it("離した時点で反応し、後から click が届いても二重に働かない", () => {
  const button = query("#neo-zoom-in");
  fire(button, "pointerdown");
  expect(zoom()).toBe(1);
  fire(button, "pointerup");
  expect(zoom()).toBe(2);
  nativeClick(button);
  expect(zoom()).toBe(2);
});

it("動かしたとき、中断されたとき、マウスでは反応しない", () => {
  const button = query("#neo-zoom-in");
  fire(button, "pointerdown");
  fire(button, "pointerup", 30);
  fire(button, "pointerdown");
  fire(button, "pointercancel");
  fire(button, "pointerup");
  fire(button, "pointerdown", 0, "mouse");
  fire(button, "pointerup", 0, "mouse");
  expect(zoom()).toBe(1);
  button.click();
  expect(zoom()).toBe(2);
});

it("長押しで右クリックの動作をしたら、選ばない", () => {
  fire(tip(5), "pointerdown");
  fire(tip(5), "pointerup");
  fire(tip(8), "pointerdown");
  tip(8).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
  fire(tip(8), "pointerup");
  expect(tip(8).style.backgroundColor).toBe("#fa9696");
  expect(tip(5).classList.contains("neo-selected")).toBe(true);
});

it("「右」ボタンと組み合わせても 1 回ずつ働く", () => {
  for (const target of [tip(5), query("#neo-right"), tip(8)]) {
    fire(target, "pointerdown");
    fire(target, "pointerup");
    nativeClick(target);
  }
  expect(tip(8).style.backgroundColor).toBe("#fa9696");
  expect(tip(5).classList.contains("neo-selected")).toBe(true);
  expect(query("#neo-right").getAttribute("aria-pressed")).toBe("false");
});

it("入力欄はブラウザに任せる", () => {
  query("#neo-layer").click();
  query(".neo-layer-menu").click();
  const input = query(".neo-menu-item > input") as HTMLInputElement;
  const clicked = vi.fn();
  input.addEventListener("click", clicked);
  fire(input, "pointerdown");
  fire(input, "pointerup");
  expect(clicked).not.toHaveBeenCalled();
  nativeClick(input);
  expect(clicked).toHaveBeenCalledOnce();
});
