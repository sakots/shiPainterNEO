import { beforeEach, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

const SIZE = 300;
let shown: ImageData | undefined;
const byId = (id: string) => document.getElementById(id)!;
const canvas = () => byId("neo-canvas") as HTMLCanvasElement;
/** 倍率と、枠の左上に見えているキャンバスの位置 */
const view = () => {
  const [, x, y, scale] = /translate\((-?[\d.]+)px, (-?[\d.]+)px\) scale\(([\d.]+)\)/.exec(byId("neo-stage").style.transform)!.map(Number);
  return { scale: scale!, x: (0 - x!) / scale!, y: (0 - y!) / scale! };
};
const pointer = (type: string, pointerId: number, x: number, y: number, init: PointerEventInit = {}) =>
  canvas().dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, pointerId, pointerType: "touch", clientX: x, clientY: y, ...init,
  }));
const painted = () => {
  const dots: string[] = [];
  if (shown) for (let i = 0; i < SIZE * SIZE; i++) if (shown.data[i * 4] !== 255) dots.push(`${i % SIZE},${Math.floor(i / SIZE)}`);
  return dots;
};
const pinch = (from: [number, number, number, number], to: [number, number, number, number]) => {
  pointer("pointerdown", 1, from[0], from[1]);
  pointer("pointerdown", 2, from[2], from[3]);
  pointer("pointermove", 1, to[0], to[1]);
  pointer("pointermove", 2, to[2], to[3]);
};
const release = (...ids: number[]) => ids.forEach((id) => pointer("pointerup", id, 0, 0));

beforeEach(() => {
  shown = undefined;
  vi.restoreAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    return {
      putImageData: (image: ImageData) => {
        if (this.id === "neo-canvas") shown = image;
      },
    } as unknown as CanvasRenderingContext2D;
  });
  Neo.params = { paintbbs: { image_width: `${SIZE}`, image_height: `${SIZE}` } };
  document.body.innerHTML = '<div class="neo-applet-paintbbs" data-width="520" data-height="460"></div>';
  Neo.init();
  Neo.start();
  // 枠の左上を画面の (0, 0) とする
  byId("neo-viewport").getBoundingClientRect = () => new DOMRect(0, 0, SIZE, SIZE);
  canvas().getBoundingClientRect = () => {
    const { scale, x, y } = view();
    return new DOMRect(-x * scale, -y * scale, SIZE * scale, SIZE * scale);
  };
});

it("広げると、指の中間の位置を保って拡大し、狭めると縮小する", () => {
  pinch([90, 100, 130, 100], [70, 100, 150, 100]);
  expect(view()).toEqual({ scale: 2, x: 55, y: 50 });
  pointer("pointermove", 1, 105, 100);
  pointer("pointermove", 2, 115, 100);
  expect(view().scale).toBe(0.5);
  release(1, 2);
  expect(painted()).toEqual([]);
});

it("そろえて動かすと見る場所が動き、端で止まる", () => {
  byId("neo-zoom-in").click();
  pinch([100, 100, 150, 100], [80, 70, 130, 70]);
  expect(view()).toEqual({ scale: 2, x: 10, y: 15 });
  pointer("pointermove", 1, 500, 500);
  pointer("pointermove", 2, 550, 500);
  expect(view()).toEqual({ scale: 2, x: 0, y: 0 });
});

it("倍率の境目では、少し動いても行き来しない", () => {
  pinch([100, 100, 200, 100], [100, 100, 249, 100]);
  expect(view().scale).toBe(2);
  pointer("pointermove", 2, 240, 100);
  expect(view().scale).toBe(2);
  pointer("pointermove", 2, 230, 100);
  expect(view().scale).toBe(1);
});

it("1 本を離したら、残りの指では描かず、表示も動かない。すべて離せばまた描ける", () => {
  pinch([90, 100, 130, 100], [70, 100, 150, 100]);
  release(2);
  const before = view();
  pointer("pointermove", 1, 200, 200);
  pointer("pointerdown", 3, 20, 20);
  expect(view()).toEqual(before);
  release(1, 3);
  expect(painted()).toEqual([]);
  pointer("pointerdown", 4, 20, 20);
  pointer("pointerup", 4, 20, 20);
  expect(painted()).toEqual(["65,60"]);
});

it("塗潰しでも、2 本の指なら塗らず、1 本で押して離せば塗る", () => {
  [...document.querySelectorAll<HTMLButtonElement>("#neo-topbar button")].find((b) => b.textContent === "塗潰し")!.click();
  pinch([90, 100, 130, 100], [80, 100, 140, 100]);
  release(1, 2);
  expect(painted()).toEqual([]);
  pointer("pointerdown", 1, 20, 20);
  expect(painted()).toEqual([]);
  pointer("pointerup", 1, 20, 20);
  expect(painted()).toHaveLength(SIZE * SIZE);
});

it("1 本の指の線は、ゆっくりでも速くても、押した所から描く", () => {
  const now = vi.spyOn(performance, "now").mockReturnValue(1000);
  pointer("pointerdown", 1, 10, 10);
  pointer("pointermove", 1, 15, 10);
  expect(painted()).toEqual([]);
  now.mockReturnValue(1300);
  pointer("pointermove", 1, 16, 10);
  expect(painted()).toContain("10,10");
  expect(painted()).toContain("15,10");
  // 描き始めた後の別の指では拡大しない
  pointer("pointerdown", 2, 100, 100);
  pointer("pointermove", 2, 200, 200);
  pointer("pointermove", 1, 30, 10);
  release(2);
  pointer("pointerup", 1, 30, 10);
  expect(view().scale).toBe(1);
  expect(painted()).toContain("28,10");
  expect(painted().every((dot) => dot.endsWith(",10"))).toBe(true);

  pointer("pointerdown", 3, 10, 50);
  pointer("pointermove", 3, 60, 50);
  expect(painted()).toContain("10,50");
  pointer("pointerup", 3, 60, 50);
});

it("ペンが触れている間は、指が 2 本触れても拡大しない", () => {
  pointer("pointerdown", 9, 10, 10, { pointerType: "pen" });
  pointer("pointermove", 9, 20, 10, { pointerType: "pen" });
  expect(painted()).toContain("10,10");
  pinch([90, 100, 130, 100], [70, 100, 150, 100]);
  release(1, 2);
  pointer("pointerup", 9, 20, 10, { pointerType: "pen" });
  expect(view().scale).toBe(1);
  pinch([90, 100, 130, 100], [70, 100, 150, 100]);
  expect(view().scale).toBe(2);
});

it("中断されたら描かず、次の操作に影響しない", () => {
  pointer("pointerdown", 1, 10, 10);
  pointer("pointercancel", 1, 0, 0);
  expect(painted()).toEqual([]);
  pinch([90, 100, 130, 100], [70, 100, 150, 100]);
  expect(view().scale).toBe(2);
});

it("四角で囲むツールで、1 本目が背景に触れても、2 本なら囲まずに拡大する", () => {
  document.getElementById("neo-draw")!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 9 }));
  [...document.querySelectorAll(".neo-list > *")].find((item) => item.textContent === "四角")!
    .dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 9 }));
  const press = (pointerId: number, clientX: number) => byId("neo-container").dispatchEvent(new PointerEvent("pointerdown", {
    bubbles: true, cancelable: true, pointerId, pointerType: "touch", clientX, clientY: 100,
  }));
  press(1, -20);
  press(2, 20);
  pointer("pointermove", 1, -40, 100);
  pointer("pointermove", 2, 40, 100);
  release(1, 2);
  expect(view().scale).toBe(2);
  expect(painted()).toEqual([]);
});
