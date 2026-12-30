import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";
import { nextTool } from "./next-tool";

/** キャンバスに書き込まれた最後の画像 */
let shown: ImageData | null = null;

const canvas = () => document.getElementById("neo-canvas") as HTMLCanvasElement;

beforeEach(() => {
  shown = null;
  vi.restoreAllMocks();
  const context = {
    putImageData: (image: ImageData) => {
      shown = image;
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
  // スライダーの地は左端 0・幅 100
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 20));
  Neo.params = { paintbbs: { image_width: "300", image_height: "300" } };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  // spyOn は継承元の HTMLElement.prototype を置き換えてしまうため、要素に直接持たせる
  canvas().getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
});

const pointer = (target: EventTarget, type: string, x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1 }));
const stroke = (...points: [number, number][]) => {
  const [first, ...rest] = points;
  pointer(canvas(), "pointerdown", ...first!);
  for (const point of rest) pointer(canvas(), "pointermove", ...point);
  pointer(canvas(), "pointerup", ...points[points.length - 1]!);
};
const pixel = (x: number, y: number) => {
  const index = (y * 300 + x) * 4;
  return shown ? [...shown.data.slice(index, index + 3)] : [255, 255, 255];
};
const palette = (index: number) => document.querySelectorAll<HTMLElement>("#neo-palette > .neo-color-tip")[index]!.click();
const undo = () => [...document.querySelectorAll<HTMLElement>("#neo-topbar button")].find((b) => b.textContent === "戻る")!.click();
/** エアブラシ（黒）を選ぶ */
const airbrush = () => {
  nextTool(document.getElementById("neo-tool0")!);
  nextTool(document.getElementById("neo-tool0")!);
  palette(0);
};
const setAlpha255 = () => {
  const bar = document.querySelector<HTMLElement>("#neo-slider-a .neo-slider-bar")!;
  pointer(bar, "pointerdown", 100, 5);
  pointer(bar, "pointerup", 100, 5);
};

describe("エアブラシで描く", () => {
  it("ツールはエアブラシ", () => {
    airbrush();
    expect(document.getElementById("neo-tool0")!.textContent).toBe("エアブラシ");
  });

  it("A255 で 1 回押すと中心は Java 版と同じ 195", () => {
    airbrush();
    setAlpha255();
    stroke([150, 50]);
    expect(pixel(150, 50)).toEqual([195, 195, 195]);
  });

  it("サイズ 12 の線は 3 ドットごとに繰り返し、Java 版の 57〜59 から 2 段階以内", () => {
    airbrush();
    setAlpha255();
    stroke([100, 150], [200, 150]);
    for (let x = 140; x < 160; x++) {
      expect(pixel(x, 150)).toEqual(pixel(x + 3, 150));
      expect(pixel(x, 150)[0]).toBeGreaterThanOrEqual(55);
      expect(pixel(x, 150)[0]).toBeLessThanOrEqual(61);
    }
  });

  it("動きをまたいで間隔を数える", () => {
    airbrush();
    stroke([40, 50], [100, 50]);
    const points: [number, number][] = [];
    for (let x = 40; x <= 100; x++) points.push([x, 150]);
    stroke(...points);
    for (let x = 30; x < 120; x++) {
      for (let dy = -20; dy <= 20; dy++) expect(pixel(x, 150 + dy)).toEqual(pixel(x, 50 + dy));
    }
  });

  it("サイズ 4 で 3 ドットの動きは無視する", () => {
    airbrush();
    const up = document.querySelector<HTMLElement>(".neo-size-up")!;
    for (let i = 0; i < 8; i++) up.click();
    stroke([150, 50]);
    const single = [...shown!.data];
    undo();
    stroke([150, 50], [153, 50]);
    expect([...shown!.data]).toEqual(single);
  });

  it("下の色を拾わない", () => {
    palette(4);
    const down = document.querySelector<HTMLElement>(".neo-size-down")!;
    for (let i = 0; i < 22; i++) down.click();
    for (let y = 140; y <= 160; y += 10) stroke([20, y], [100, y]);
    airbrush();
    stroke([60, 150], [250, 150]);
    stroke([60, 250], [250, 250]);
    expect(pixel(200, 150)).toEqual(pixel(200, 250));
  });

  it("線を取り消せる", () => {
    airbrush();
    stroke([50, 100], [150, 100]);
    undo();
    expect(pixel(100, 100)).toEqual([255, 255, 255]);
  });
});
