import { afterEach, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

const boot = (css: string, params: Record<string, string> = {}) => {
  document.head.innerHTML = `<style>${css}</style>`;
  Neo.params = { paintbbs: params };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  Neo.init();
  Neo.start();
};
const background = (id: string) => document.getElementById(id)!.style.backgroundColor;

afterEach(() => {
  vi.restoreAllMocks();
  document.head.innerHTML = "";
});

it("起動パラメータ、CSS、既定値の順に使う", () => {
  boot(".NEO .color_bk { color: #999999; } .NEO .tool_color_button { color: rgb(1, 2, 255); }");
  expect(background("neo-container")).toBe("#999999");
  expect(background("neo-tool0")).toBe("#0102ff");
  boot(".NEO .color_bk { color: #999999; }", { color_bk: "#112233" });
  expect(background("neo-container")).toBe("#112233");
  expect(background("neo-draw")).toBe("#f8daaa");
  expect(document.querySelectorAll(".NEO")).toHaveLength(1);
});

it("ウインドウの色は自分のクラスを優先し、無ければ PaintBBS NEO の色で補う", () => {
  boot(".NEO .color_icon { color: #333333; }");
  expect(background("neo-topbar")).toBe("#333333");
  document.getElementById("neo-color")!.click();
  expect(background("neo-color-window")).toBe("#333333");
  expect(document.getElementById("neo-topbar")!.style.color).toBe("#505078");
  boot(".NEO .color_icon { color: #333333; } .NEO .window_color_bk { color: #abcdef; }");
  expect(background("neo-topbar")).toBe("#abcdef");
});

it("一覧が開くボタンは、CSS ではツールボタンと同じ色、起動パラメータではその色にする", () => {
  const css = ".NEO .tool_color_button { color: #777788; } .NEO .tool_color_button2 { color: #444455; }";
  boot(css);
  document.getElementById("neo-draw")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 }));
  const item = document.querySelector<HTMLElement>(".neo-list > .neo-tool-button")!;
  expect([background("neo-draw"), background("neo-mask"), item.style.backgroundColor]).toEqual(Array(3).fill("#777788"));
  boot(css, { tool_color_button2: "#abcdef" });
  expect(background("neo-draw")).toBe("#abcdef");
});
