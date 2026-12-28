import { beforeEach, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

/** キャンバスごとに最後に書き込まれた画像 */
const images = new Map<HTMLCanvasElement, ImageData>();

beforeEach(() => {
  vi.restoreAllMocks();
  images.clear();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    return { putImageData: (image: ImageData) => images.set(this, image) } as unknown as CanvasRenderingContext2D;
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 20));
  Neo.params = { paintbbs: {} };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  document.querySelector<HTMLCanvasElement>("#neo-canvas")!.getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
  document.getElementById("neo-layer")!.click();
});

const name = (layer: string) =>
  [...document.querySelectorAll<HTMLElement>(".neo-layer-name")].find((element) => element.textContent === layer)!;
const preview = () => document.querySelector<HTMLCanvasElement>(".neo-layer-preview")!;
const shown = () => !!preview() && !preview().hidden;
const pixel = (x: number, y: number) => {
  const { data, width } = images.get(preview())!;
  return [...data.slice((y * width + x) * 4, (y * width + x) * 4 + 3)];
};
const runMenu = (label: string) => {
  document.querySelector<HTMLElement>("#neo-layer-window .neo-layer-menu")!.click();
  [...document.querySelectorAll("#neo-layer-window .neo-list > *")]
    .find((item) => item.textContent === label)!
    .dispatchEvent(new MouseEvent("click", { bubbles: true }));
};
/** レイヤー0 の左半分を鉛筆の「四角」で黒く塗る */
const paintLeftHalf = () => {
  const draw = document.getElementById("neo-draw")!;
  draw.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 }));
  const item = [...document.querySelectorAll(".neo-list > *")].find((element) => element.textContent === "四角")!;
  item.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1 }));
  const canvas = document.querySelector("#neo-canvas")!;
  for (const [type, x, y] of [["pointerdown", 0, 0], ["pointermove", 150, 300], ["pointerup", 150, 300]] as const) {
    canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: x, clientY: y }));
  }
};

it("名前に乗せている間だけ、白地に縮小したレイヤーの絵を表示する", () => {
  paintLeftHalf();
  expect(shown()).toBe(false);
  name("レイヤー0").dispatchEvent(new PointerEvent("pointerenter"));
  expect(shown()).toBe(true);
  expect([preview().width, preview().height]).toEqual([56, 56]);
  expect(pixel(10, 28)).toEqual([0, 0, 0]);
  expect(pixel(45, 28)).toEqual([255, 255, 255]);
  name("レイヤー0").dispatchEvent(new PointerEvent("pointerleave"));
  expect(shown()).toBe(false);
  name("レイヤー1").dispatchEvent(new PointerEvent("pointerenter"));
  expect(pixel(10, 28)).toEqual([255, 255, 255]);
  name("レイヤー1").click();
  expect(shown()).toBe(false);
});

it("メニューの「プレビュー表示」で使うかどうかを切り替える", () => {
  const checked = () =>
    [...document.querySelectorAll<HTMLInputElement>("#neo-layer-window .neo-list input[type=checkbox]")].map((box) => box.checked);
  document.querySelector<HTMLElement>("#neo-layer-window .neo-layer-menu")!.click();
  expect(checked()).toEqual([true]);
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  runMenu("プレビュー表示");
  name("レイヤー0").dispatchEvent(new PointerEvent("pointerenter"));
  expect(shown()).toBe(false);
  document.querySelector<HTMLElement>("#neo-layer-window .neo-layer-menu")!.click();
  expect(checked()).toEqual([false]);
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  runMenu("プレビュー表示");
  name("レイヤー0").dispatchEvent(new PointerEvent("pointerenter"));
  expect(shown()).toBe(true);
});
