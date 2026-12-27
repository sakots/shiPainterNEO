import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

const DEFAULT_COLORS = [
  ["#000000", "#ffffff"],
  ["#b47575", "#888888"],
  ["#fa9696", "#c096c0"],
  ["#ffb6ff", "#8080ff"],
  ["#25c7c9", "#e7e58d"],
  ["#e7962d", "#99cb7b"],
  ["#fcece2", "#f9ddcf"],
].flat();

const boot = (params: Record<string, string> = {}) => {
  Neo.params = { paintbbs: params };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
};

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  boot();
});

const tips = () => [...document.querySelectorAll<HTMLElement>("#neo-palette > .neo-color-tip")];
/** 行・列（0 始まり、列は 0 が左）の色 */
const tip = (row: number, column: number) => tips()[row * 2 + column]!;
const toHex = (color: string) => {
  if (color.startsWith("#")) return color.toLowerCase();
  const rgb = color.match(/\d+/g) ?? [];
  return `#${rgb.slice(0, 3).map((value) => Number(value).toString(16).padStart(2, "0")).join("")}`;
};
const colors = () => tips().map((element) => toHex(element.style.backgroundColor));
const selected = () => tips().flatMap((element, index) => (element.classList.contains("neo-selected") ? [index] : []));

const click = (element: HTMLElement, shiftKey = false) =>
  element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, shiftKey }));
/** 右クリックし、ブラウザのメニューが止められたかを返す */
const rightClick = (element: HTMLElement) =>
  !element.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 }));

describe("パレットの表示", () => {
  it("マスクボタンの下に既定の 14 色を並べ、選択枠は無い", () => {
    expect(document.getElementById("neo-mask")?.nextElementSibling?.id).toBe("neo-palette");
    expect(colors()).toEqual(DEFAULT_COLORS);
    expect(selected()).toEqual([]);
  });

  it("起動直後の現在の色は黒", () => {
    rightClick(tip(0, 1));
    expect(colors()[1]).toBe("#000000");
  });
});

describe("起動パラメータによる初期色", () => {
  it("color_N は奇数なら右、偶数なら左に入り、指定の無い位置は既定のまま", () => {
    boot({ color_1: "#ff0000", color_2: "#00ff00", color_14: "#00ffff" });
    const expected = [...DEFAULT_COLORS];
    expected[1] = "#ff0000";
    expected[0] = "#00ff00";
    expected[12] = "#00ffff";
    expect(colors()).toEqual(expected);
  });
});

describe("色の選択", () => {
  it("クリックした色が現在の色になり、その色にだけ選択枠が付く", () => {
    click(tip(1, 0));
    click(tip(2, 1));
    expect(selected()).toEqual([5]);
    rightClick(tip(0, 0));
    expect(colors()[0]).toBe("#c096c0");
  });
});

describe("色の登録", () => {
  it("右クリックした色を現在の色で置き換え、現在の色と選択枠は変えない", () => {
    click(tip(2, 0));
    expect(rightClick(tip(3, 1))).toBe(true);
    expect(colors()[7]).toBe("#fa9696");
    expect(selected()).toEqual([4]);
  });
});

describe("色の初期化", () => {
  it("Shift+クリックで起動時の色に戻し、現在の色と選択枠は変えない", () => {
    click(tip(2, 0));
    rightClick(tip(3, 1));
    click(tip(3, 1), true);
    expect(colors()[7]).toBe("#8080ff");
    expect(selected()).toEqual([4]);
    rightClick(tip(0, 0));
    expect(colors()[0]).toBe("#fa9696");
  });

  it("起動パラメータで指定した色に戻す", () => {
    boot({ color_8: "#123456" });
    click(tip(0, 1));
    rightClick(tip(3, 0));
    click(tip(3, 0), true);
    expect(colors()[6]).toBe("#123456");
  });
});
