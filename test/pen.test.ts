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

const pointer = (target: EventTarget, type: string, x = 0, y = 0) =>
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
/** (x, y) の各成分が expected と 2 段階以内であることを確かめる */
const expectNear = (x: number, y: number, expected: readonly number[]) => {
  const actual = pixel(x, y);
  for (let c = 0; c < 3; c++) expect(Math.abs(actual[c]! - expected[c]!), `(${x}, ${y}) = ${actual}`).toBeLessThanOrEqual(2);
};
const gray = (value: number) => [value, value, value];
const palette = (index: number) => document.querySelectorAll<HTMLElement>("#neo-palette > .neo-color-tip")[index]!.click();
const undo = () => [...document.querySelectorAll<HTMLElement>("#neo-topbar button")].find((b) => b.textContent === "戻る")!.click();
/** 選択中のツールの A を value にする（A スライダーの地は幅 100） */
const setAlpha = (value: number) => {
  const bar = document.querySelector<HTMLElement>("#neo-slider-a .neo-slider-bar")!;
  pointer(bar, "pointerdown", (value / 255) * 100, 5);
  pointer(bar, "pointerup", (value / 255) * 100, 5);
};
/** ペン（手書き・黒・サイズ 1・A120）を選ぶ */
const pen = () => {
  const button = document.getElementById("neo-tool0")!;
  for (let i = 0; i < 3; i++) nextTool(button);
  const draw = document.getElementById("neo-draw")!;
  pointer(draw, "pointerdown");
  const item = [...document.querySelector<HTMLElement>(".neo-list")!.children].find((child) => child.textContent === "手書き");
  pointer(item!, "pointerup");
  palette(0);
};
/** サイズ 1 から size にする */
const setSize = (size: number) => {
  const down = document.querySelector<HTMLElement>(".neo-size-down")!;
  for (let i = 1; i < size; i++) down.click();
};

describe("ペンで描く", () => {
  it("ツールはペン", () => {
    pen();
    expect(document.getElementById("neo-tool0")!.textContent).toBe("ペン");
  });

  it("サイズ 1 の線は 1 ドットの太さで、中ほどは A120 で 94、A255 で 23", () => {
    pen();
    stroke([100, 50], [160, 50]);
    expectNear(130, 50, gray(94));
    expect(pixel(130, 49)).toEqual(gray(255));
    expect(pixel(130, 51)).toEqual(gray(255));
    setAlpha(255);
    stroke([100, 150], [160, 150]);
    expectNear(130, 150, gray(23));
  });

  it("下の色を拾わない", () => {
    palette(4);
    const down = document.querySelector<HTMLElement>(".neo-size-down")!;
    for (let i = 0; i < 22; i++) down.click();
    for (let y = 140; y <= 160; y += 10) stroke([20, y], [100, y]);
    pen();
    stroke([40, 150], [80, 150]);
    expectNear(60, 150, [93, 56, 56]);
  });

  it("線を取り消せる", () => {
    pen();
    stroke([50, 100], [150, 100]);
    undo();
    expect(pixel(100, 100)).toEqual(gray(255));
  });
});

describe("ペンの打ち方", () => {
  it("サイズ 15 で 4 ドットの線は、中ほどが 4 回分の 17、終わりから 8 ドット先が 1 回分の 128", () => {
    pen();
    setSize(15);
    setAlpha(255);
    stroke([100, 100], [104, 100]);
    expectNear(102, 100, gray(17));
    expectNear(111, 100, gray(128));
  });

  it("サイズ 23 は 2 ドットごとに打ち、4 ドットの線の中ほどは 2 回分の 65", () => {
    pen();
    setSize(23);
    setAlpha(255);
    stroke([100, 100], [104, 100]);
    expectNear(102, 100, gray(65));
  });

  it("サイズ 15 で右へ 4・下へ 3 動かすと 6 回打つ", () => {
    pen();
    setSize(15);
    setAlpha(40);
    stroke([100, 100], [104, 103]);
    expectNear(102, 101, gray(161));
  });

  it("左向きの線は押した側が濃い", () => {
    pen();
    setSize(15);
    setAlpha(40);
    stroke([100, 50], [104, 50]);
    stroke([200, 150], [196, 150]);
    expectNear(92, 50, gray(236));
    expectNear(208, 150, gray(223));
  });

  it("押しただけでは描かない", () => {
    pen();
    setSize(15);
    stroke([100, 100]);
    expect(pixel(100, 100)).toEqual(gray(255));
  });

  it("押した位置の近くへの動きは無視する", () => {
    pen();
    setSize(15);
    stroke([100, 50], [108, 50], [101, 50]);
    stroke([100, 150], [108, 150]);
    for (let x = 80; x < 130; x++) {
      for (let dy = -10; dy <= 10; dy++) expect(pixel(x, 50 + dy)).toEqual(pixel(x, 150 + dy));
    }
  });
});
