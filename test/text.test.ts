import { beforeEach, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";
import { nextTool } from "./next-tool";

let shown: ImageData;
const canvas = () => document.querySelector<HTMLCanvasElement>("#neo-canvas")!;
const editor = () => document.querySelector<HTMLInputElement>("#neo-text-input")!;
const button = (label: string) => [...document.querySelectorAll("#neo-topbar button")]
  .find((button) => button.textContent === label) as HTMLButtonElement;
const key = (value: string, isComposing = false) => editor().dispatchEvent(
  new KeyboardEvent("keydown", { key: value, isComposing, bubbles: true, cancelable: true }),
);
const pointer = (target: EventTarget, type: string, clientX: number, clientY: number) => target.dispatchEvent(
  new PointerEvent(type, { bubbles: true, clientX, clientY, pointerId: 1 }),
);
const point = (x: number, y: number) => {
  pointer(canvas(), "pointerdown", x, y);
  pointer(canvas(), "pointerup", x, y);
};
const rgb = (x: number, y: number) => [...shown.data.slice((y * 300 + x) * 4, (y * 300 + x) * 4 + 3)];

beforeEach(() => {
  vi.restoreAllMocks();
  // happy-dom では字形を描けないので一時キャンバスだけ固定の字形にする。
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    let ink: ImageData;
    const raster = this.id !== "neo-canvas";
    return (raster ? {
      canvas: this,
      measureText: () => ({ actualBoundingBoxLeft: 0, actualBoundingBoxRight: 3, actualBoundingBoxAscent: 1, actualBoundingBoxDescent: 0 }),
      clearRect: () => {},
      fillText: (_text: string, x: number, y: number) => {
        ink = new ImageData(this.width, this.height);
        [255, 96, 95].forEach((coverage, dx) => {
          if (x + dx >= 0 && x + dx < this.width && y >= 1 && y <= this.height) {
            ink.data[((y - 1) * this.width + x + dx) * 4 + 3] = coverage;
          }
        });
      },
      getImageData: () => ink,
    } : {
      putImageData: (image: ImageData) => { shown = image; },
    }) as unknown as CanvasRenderingContext2D;
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 20));
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.params = {};
  Neo.init();
  Neo.start();
  canvas().getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
});

const selectText = () => {
  for (let i = 0; i < 4; i++) nextTool(document.getElementById("neo-tool1")!);
};

it("変換中は描かず、位置を変えてから文字を確定・取り消し・やり直しできる", () => {
  selectText();
  point(30, 40);
  editor().value = "文字";
  key("Enter", true);
  expect(editor().hidden).toBe(false);
  expect(rgb(30, 39)).toEqual([255, 255, 255]);
  point(80, 90);
  expect(editor().value).toBe("文字");
  key("Enter");
  expect(editor().hidden).toBe(true);
  expect(rgb(30, 39)).toEqual([255, 255, 255]);
  expect(rgb(80, 89)).toEqual([0, 0, 0]);
  expect(rgb(81, 89)).toEqual([0, 0, 0]);
  expect(rgb(82, 89)).toEqual([255, 255, 255]);
  button("戻る").click();
  expect(rgb(80, 89)).toEqual([255, 255, 255]);
  button("進む").click();
  expect(rgb(80, 89)).toEqual([0, 0, 0]);
});

it("色とAを反映し、右端からはみ出す字形は切り取る", () => {
  selectText();
  const bar = document.querySelector<HTMLElement>("#neo-slider-a .neo-slider-bar")!;
  pointer(bar, "pointerdown", 49, 5);
  pointer(bar, "pointerup", 49, 5);
  document.querySelectorAll<HTMLElement>("#neo-palette .neo-color-tip")[4]!.click();
  point(299, 30);
  editor().value = "ABC";
  key("Enter");
  expect(rgb(299, 29)).toEqual([253, 204, 204]);
  expect(rgb(0, 30)).toEqual([255, 255, 255]);
});

it.each(["空白", "Esc", "ツール切り替え", "A0", "キャンバス外"])("%s では文字を描かず、履歴を増やさない", (reason) => {
  point(10, 10);
  selectText();
  if (reason === "A0") {
    const bar = document.querySelector<HTMLElement>("#neo-slider-a .neo-slider-bar")!;
    pointer(bar, "pointerdown", 0, 5);
    pointer(bar, "pointerup", 0, 5);
  }
  point(30, reason === "キャンバス外" ? 0 : 40);
  editor().value = reason === "空白" ? "  " : "ABC";
  if (reason === "ツール切り替え") nextTool(document.getElementById("neo-tool1")!);
  else key(reason === "Esc" ? "Escape" : "Enter");
  expect(editor().hidden).toBe(true);
  expect(rgb(30, 39)).toEqual([255, 255, 255]);
  button("戻る").click();
  expect(rgb(10, 10)).toEqual([255, 255, 255]);
});
