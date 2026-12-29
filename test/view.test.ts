import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

let shown: ImageData | undefined;
const pointer = (target: EventTarget, type: string, x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1 }));
const byId = (id: string) => document.getElementById(id)!;
const canvas = () => byId("neo-canvas") as HTMLCanvasElement;
const stage = () => byId("neo-stage").style.transform;
const press = (id: string, times = 1) => {
  for (let i = 0; i < times; i++) byId(id).click();
};
const px = (element: HTMLElement, name: "left" | "top" | "width" | "height") => parseFloat(element.style[name]);

const boot = (size: number, width = 520, height = 460) => {
  Neo.params = { paintbbs: { image_width: `${size}`, image_height: `${size}` } };
  document.body.innerHTML = `<div class="neo-applet-paintbbs" data-width="${width}" data-height="${height}"></div>`;
  Neo.init();
  Neo.start();
};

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
  boot(300);
});

describe("拡大と縮小", () => {
  it("1 段階ずつ変わり、1/2 と 12 倍で止まる", () => {
    const scale = () => Number(/scale\(([\d.]+)\)/.exec(stage())![1]);
    expect(scale()).toBe(1);
    const seen: number[] = [];
    for (const id of ["neo-zoom-in", "neo-zoom-in", "neo-zoom-out", "neo-zoom-out", "neo-zoom-out"]) {
      press(id);
      seen.push(scale());
    }
    expect(seen).toEqual([2, 3, 2, 1, 0.5]);
    press("neo-zoom-in", 20);
    expect(scale()).toBe(12);
    press("neo-zoom-out", 20);
    expect(scale()).toBe(0.5);
  });
});

describe("枠の置き方", () => {
  it("収まるキャンバスは中央に置き、ツールバーに重なる分だけ左へずらす", () => {
    const left = () => px(byId("neo-view"), "left") + 1;
    expect(left()).toBe(110);
    expect(px(byId("neo-view"), "top") + 1 + 16).toBe(80);
    boot(400, 551, 572);
    expect(left()).toBeLessThan(75);
    expect(left() + 400 + 18 + 1).toBeLessThanOrEqual(551 - 72);
  });

  it("収まらないキャンバスの枠は、上端のバーとツールバーの間に収まる", () => {
    boot(600);
    const view = byId("neo-view");
    expect(px(view, "left")).toBeGreaterThanOrEqual(0);
    expect(px(view, "top")).toBeGreaterThanOrEqual(28);
    const viewport = byId("neo-viewport");
    expect(px(view, "left") + px(viewport, "width") + 20).toBeLessThanOrEqual(520 - 72);
    expect(px(view, "top") + px(viewport, "height") + 36).toBeLessThanOrEqual(460);
  });
});

describe("枠の移動", () => {
  const position = () => [px(byId("neo-view"), "left"), px(byId("neo-view"), "top")];
  const move = (dx: number, dy: number) => {
    pointer(byId("neo-view-title"), "pointerdown", 0, 0);
    pointer(byId("neo-view-title"), "pointermove", dx, dy);
    pointer(byId("neo-view-title"), "pointerup", dx, dy);
  };

  it("ドラッグした分だけ動き、見えている範囲は変わらない", () => {
    const [left, top] = position();
    const before = stage();
    move(40, 20);
    expect(position()).toEqual([left! + 40, top! + 20]);
    move(-15, 5);
    expect(position()).toEqual([left! + 25, top! + 25]);
    expect(stage()).toBe(before);
  });

  it("描画画面の端と上端のバーで止まり、行き過ぎた分は残らない", () => {
    move(-9999, -9999);
    expect(position()).toEqual([0, 28]);
    move(10, 10);
    expect(position()).toEqual([10, 38]);
    move(9999, 9999);
    expect(position()).toEqual([520 - 320, 460 - 336]);
  });

  it("拡大中も描画画面に収まり、等倍に戻すと動かした位置に戻る", () => {
    move(9999, 9999);
    const moved = position();
    press("neo-zoom-in", 3);
    const [left, top] = position();
    const viewport = byId("neo-viewport");
    expect(left! + px(viewport, "width") + 20).toBeLessThanOrEqual(520);
    expect(top! + px(viewport, "height") + 36).toBeLessThanOrEqual(460);
    press("neo-zoom-out", 3);
    expect(position()).toEqual(moved);
  });

  it("ツールバーに重ねていなければ、拡大しても重ならない", () => {
    move(15, 0);
    const moved = position();
    press("neo-zoom-in", 3);
    expect(position()[0]! + px(byId("neo-viewport"), "width") + 20).toBeLessThanOrEqual(520 - 72);
    press("neo-zoom-out", 3);
    expect(position()).toEqual(moved);
  });
});

describe("表示位置の移動", () => {
  const drag = (id: string, dx: number, dy: number) => {
    pointer(byId(id), "pointerdown", 0, 0);
    pointer(byId(id), "pointermove", dx, dy);
    pointer(byId(id), "pointerup", dx, dy);
  };

  it("端で止まり、倍率を変えても左上の位置を保つ", () => {
    press("neo-zoom-in");
    drag("neo-scroll-x", 9999, 0);
    drag("neo-scroll-y", 0, 9999);
    const viewport = byId("neo-viewport");
    const [w, h] = [px(viewport, "width"), px(viewport, "height")];
    expect(stage()).toBe(`translate(${w - 600}px, ${h - 600}px) scale(2)`);
    drag("neo-scroll-x", -9999, 0);
    expect(stage()).toBe(`translate(0px, ${h - 600}px) scale(2)`);
    press("neo-zoom-in", 2);
    expect(stage()).toBe(`translate(0px, ${(h - 600) * 2}px) scale(4)`);
    press("neo-zoom-out", 3);
    expect(stage()).toBe("translate(0px, 0px) scale(1)");
  });

  it("つまみの長さと位置で、見えている所を示す", () => {
    const thumb = byId("neo-scroll-x");
    expect(thumb.style.width).toBe("100%");
    press("neo-zoom-in");
    const visible = px(byId("neo-viewport"), "width") / 600;
    expect(parseFloat(thumb.style.width)).toBeCloseTo(visible * 100, 3);
    drag("neo-scroll-x", 9999, 0);
    expect(parseFloat(thumb.style.left)).toBeCloseTo((1 - visible) * 100, 3);
  });
});

describe("拡大中の描画", () => {
  it("ポインタの下の画素に描く", () => {
    press("neo-zoom-in", 3);
    canvas().getBoundingClientRect = () => new DOMRect(-100, -40, 1200, 1200);
    pointer(canvas(), "pointerdown", -100 + 42, -40 + 81);
    pointer(canvas(), "pointerup", -100 + 42, -40 + 81);
    const black: number[][] = [];
    for (let i = 0; i < 300 * 300; i++) if (shown!.data[i * 4] === 0) black.push([i % 300, Math.floor(i / 300)]);
    expect(black).toEqual([[10, 20]]);
  });
});
