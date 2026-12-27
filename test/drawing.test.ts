import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

/** キャンバスに書き込まれた最後の画像 */
let shown: ImageData | null = null;

beforeEach(() => {
  shown = null;
  vi.restoreAllMocks();
  const context = {
    putImageData: (image: ImageData) => {
      shown = image;
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
  // スライダーやバーは左端 0・幅 100、キャンバスは左上 (0, 0)
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 20));
  boot();
});

const boot = (params: Record<string, string> = {}) => {
  Neo.params = { paintbbs: { image_width: "300", image_height: "300", ...params } };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  // spyOn は継承元の HTMLElement.prototype を置き換えてしまうため、要素に直接持たせる
  canvas().getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
};

const canvas = () => document.getElementById("neo-canvas") as HTMLCanvasElement;
const pointer = (target: EventTarget, type: string, x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1 }));
/** キャンバスを点の並びでなぞる */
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
const gray = (value: number) => [value, value, value];
const setAlpha = (value: number) => {
  // A スライダーの地は幅 100 なので、値 125 は 49 の位置
  const bar = document.querySelector<HTMLElement>("#neo-slider-a .neo-slider-bar")!;
  const x = value === 125 ? 49 : Math.round((value / 255) * 100);
  pointer(bar, "pointerdown", x, 5);
  pointer(bar, "pointerup", x, 5);
};
const row = () => document.getElementById("neo-layer") as HTMLElement;
const layerBar = (name: string) =>
  [...document.querySelectorAll<HTMLElement>(".neo-layer-item")]
    .find((item) => item.querySelector(".neo-layer-name")?.textContent === name)!
    .querySelector<HTMLElement>(".neo-layer-alpha")!;

describe("鉛筆の手書きで描く", () => {
  it("1 ドットの線を途切れずに描き、最後の位置は打たない", () => {
    stroke([10, 20], [30, 20]);
    for (let x = 10; x < 30; x++) expect(pixel(x, 20)).toEqual(gray(0));
    expect(pixel(30, 20)).toEqual(gray(255));
    expect(pixel(10, 19)).toEqual(gray(255));
    expect(pixel(10, 21)).toEqual(gray(255));
  });

  it("斜めの線は Java 版と同じドットを通る", () => {
    // Java 版で (33, 26) から (133, 56) まで引いた線の一部
    stroke([33, 26], [133, 56]);
    const ys = [35, 38, 39, 43].map((x) => [26, 27, 28, 29].find((y) => pixel(x, y)[0] === 0));
    expect(ys).toEqual([26, 27, 27, 28]);
  });

  it("キャンバスの外に出ても離すまで描き続ける", () => {
    pointer(canvas(), "pointerdown", 290, 100);
    pointer(canvas(), "pointermove", 350, 100);
    pointer(canvas(), "pointerup", 350, 100);
    expect(pixel(299, 100)).toEqual(gray(0));
  });

  it("他のツールでは描かない", () => {
    // ABC（描画方法を手書にする）
    for (let i = 0; i < 4; i++) document.getElementById("neo-tool1")!.click();
    pointer(document.getElementById("neo-draw")!, "pointerdown", 0, 0);
    const item = [...document.querySelector<HTMLElement>(".neo-list")!.children].find((child) => child.textContent === "手書");
    pointer(item!, "pointerup", 0, 0);
    stroke([10, 20], [30, 20]);
    expect(pixel(20, 20)).toEqual(gray(255));
  });
});

describe("鉛筆の先の形", () => {
  it("サイズ 5 の点は 6 × 6 から四隅を除いた形", () => {
    const down = document.querySelector<HTMLElement>(".neo-size-down")!;
    for (let i = 0; i < 5; i++) down.click();
    stroke([50, 50]);
    const black: string[] = [];
    for (let y = 44; y < 56; y++) for (let x = 44; x < 56; x++) if (pixel(x, y)[0] === 0) black.push(`${x},${y}`);
    expect(black).toHaveLength(32);
    expect(black).not.toContain("47,47");
    expect(black).toContain("48,47");
    expect(black).toContain("52,51");
    expect(black.every((point) => point.split(",").every((value) => Number(value) >= 47 && Number(value) <= 52))).toBe(true);
  });
});

describe("不透明度と重なり", () => {
  beforeEach(() => setAlpha(125));

  it("A125 の黒は白の上で 130", () => {
    stroke([10, 10], [30, 10]);
    expect(pixel(20, 10)).toEqual(gray(130));
  });

  it("1 本の線の中で往復しても濃くならない", () => {
    stroke([10, 50], [40, 50], [10, 50]);
    expect(pixel(20, 50)).toEqual(gray(130));
  });

  it("2 本の線の交点は 67", () => {
    stroke([10, 10], [30, 30]);
    stroke([10, 30], [30, 10]);
    expect(pixel(20, 20)).toEqual(gray(67));
    expect(pixel(15, 15)).toEqual(gray(130));
  });
});

describe("レイヤーを重ねた表示", () => {
  it("レイヤーの不透明度 88% で 145 と 89", () => {
    setAlpha(125);
    stroke([10, 10], [30, 30]);
    stroke([10, 30], [30, 10]);
    row().click();
    pointer(layerBar("ﾚｲﾔｰ0"), "pointerdown", 88, 5);
    pointer(layerBar("ﾚｲﾔｰ0"), "pointerup", 88, 5);
    expect(pixel(15, 15)).toEqual(gray(145));
    expect(pixel(20, 20)).toEqual(gray(89));
  });

  it("非表示のレイヤーは表示しない", () => {
    stroke([10, 20], [30, 20]);
    row().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    expect(pixel(20, 20)).toEqual(gray(255));
  });

  it("選択中のレイヤーに描く", () => {
    row().click();
    row().click();
    stroke([10, 20], [30, 20]);
    row().click();
    row().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    expect(pixel(20, 20)).toEqual(gray(0));
  });

  it("背景色は image_bkcolor", () => {
    boot({ image_bkcolor: "#ff0000" });
    stroke([10, 20], [30, 20]);
    expect(pixel(100, 100)).toEqual([255, 0, 0]);
  });
});
