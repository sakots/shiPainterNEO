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
/** 表示中のキャンバスの R 成分 */
const reds = () => (shown ? shown.data.filter((_, index) => index % 4 === 0) : new Uint8ClampedArray(300 * 300).fill(255));
/** 表示中のキャンバスの最も濃い所 */
const darkest = () => {
  if (!shown) return [255, 255, 255];
  let best = 0;
  for (let index = 0; index < shown.data.length; index += 4) if (shown.data[index]! < shown.data[best]!) best = index;
  return [...shown.data.slice(best, best + 3)];
};
const gray = (value: number) => [value, value, value];
const palette = (index: number) => document.querySelectorAll<HTMLElement>("#neo-palette > .neo-color-tip")[index]!.click();
const undo = () => [...document.querySelectorAll<HTMLElement>("#neo-topbar button")].find((b) => b.textContent === "戻る")!.click();
const setAlpha255 = () => {
  const bar = document.querySelector<HTMLElement>("#neo-slider-a .neo-slider-bar")!;
  pointer(bar, "pointerdown", 100, 5);
  pointer(bar, "pointerup", 100, 5);
};
/** Ein（黒）をサイズ size にして選ぶ */
const ein = (size: number) => {
  const button = document.getElementById("neo-tool0")!;
  for (let i = 0; i < 4; i++) nextTool(button);
  palette(0);
  const down = document.querySelector<HTMLElement>(".neo-size-down")!;
  for (let i = 0; i < size; i++) down.click();
};
/** 線を引いた結果が、points の位置を順に 1 回ずつ押した結果と同じであることを確かめる */
const expectStamps = (line: () => void, points: [number, number][]) => {
  line();
  const drawn = reds();
  expect(drawn.some((value) => value < 255)).toBe(true);
  undo();
  for (const point of points) stroke(point);
  expect(drawn).toEqual(reds());
};

describe("Ein で描く", () => {
  it("ツールは Ein", () => {
    ein(0);
    expect(document.getElementById("neo-tool0")!.textContent).toBe("Ein");
  });

  it("押すと押した位置を中心にスタンプを押し、最も濃い所は 194", () => {
    ein(4);
    setAlpha255();
    stroke([150, 150]);
    expect(darkest()).toEqual(gray(194));
    const drawn = reds();
    const xs: number[] = [];
    const ys: number[] = [];
    drawn.forEach((value, index) => {
      if (value === 255) return;
      xs.push(index % 300);
      ys.push(Math.floor(index / 300));
    });
    expect(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - 150)).toBeLessThanOrEqual(2);
    expect(Math.abs((Math.min(...ys) + Math.max(...ys)) / 2 - 150)).toBeLessThanOrEqual(2);
  });

  it("別々に 2 回押すと最も濃い所は 148", () => {
    ein(4);
    setAlpha255();
    stroke([150, 150]);
    stroke([150, 150]);
    expect(darkest()).toEqual(gray(148));
  });

  it("下の色を拾わない", () => {
    palette(4);
    const down = document.querySelector<HTMLElement>(".neo-size-down")!;
    for (let i = 0; i < 22; i++) down.click();
    for (let y = 120; y <= 180; y += 10) stroke([90, y], [210, y]);
    ein(4);
    setAlpha255();
    stroke([150, 150]);
    expect(darkest()).toEqual([190, 114, 114]);
  });

  it("サイズ 4 は 18 ドットおきに押す", () => {
    ein(4);
    expectStamps(() => stroke([30, 50], [100, 50]), [[30, 50], [48, 50], [66, 50], [84, 50]]);
  });

  it("サイズ 1 は 21 ドットおきに押す", () => {
    ein(1);
    expectStamps(() => stroke([100, 50], [200, 50]), [[100, 50], [121, 50], [142, 50], [163, 50], [184, 50]]);
  });

  it("1 ドットずつ動かしても一度に引いたときと同じ", () => {
    ein(4);
    const points: [number, number][] = [];
    for (let x = 30; x <= 100; x++) points.push([x, 50]);
    expectStamps(() => stroke(...points), [[30, 50], [48, 50], [66, 50], [84, 50]]);
  });

  it("折り返すと、折り返した位置の 1 ドット手前から数え続ける", () => {
    ein(4);
    expectStamps(
      () => stroke([30, 50], [100, 50], [40, 50]),
      [[30, 50], [48, 50], [66, 50], [84, 50], [96, 50], [78, 50], [60, 50], [42, 50]],
    );
  });

  it("曲げると、曲がった後は直前に通ったドットから進む", () => {
    ein(4);
    expectStamps(
      () => stroke([30, 50], [100, 50], [100, 120]),
      [[30, 50], [48, 50], [66, 50], [84, 50], [99, 53], [99, 71], [99, 89], [99, 107]],
    );
  });

  it("押した位置の近くへの動きは無視する", () => {
    ein(4);
    stroke([150, 50], [220, 50]);
    const drawn = reds();
    expect(drawn.some((value) => value < 255)).toBe(true);
    undo();
    stroke([150, 50], [220, 50], [150, 53]);
    expect(reds()).toEqual(drawn);
  });

  it("線を取り消せる", () => {
    ein(0);
    stroke([50, 100], [150, 100]);
    expect(darkest()).not.toEqual(gray(255));
    undo();
    expect(darkest()).toEqual(gray(255));
  });
});
