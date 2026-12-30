import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";
import { nextTool } from "./next-tool";

/** キャンバスに書き込まれた最後の画像 */
let shown: ImageData | null = null;
/** 直線のドラッグ中に重ねて表示した最後の画像 */
let preview: ImageData | null = null;

beforeEach(() => {
  shown = null;
  preview = null;
  vi.restoreAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    return {
      putImageData: (image: ImageData) => {
        if (this.id === "neo-canvas") shown = image;
        if (this.id === "neo-line-preview") preview = image;
      },
    } as unknown as CanvasRenderingContext2D;
  });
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
/** 描画方法の一覧から `label` を選ぶ */
const chooseDraw = (label: string) => {
  pointer(document.getElementById("neo-draw")!, "pointerdown", 0, 0);
  const item = [...document.querySelectorAll(".neo-list > *")].find((element) => element.textContent === label)!;
  pointer(item, "pointerup", 0, 0);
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

  it("図形を描かないツールでは、手書き以外の描画方法で描かない", () => {
    nextTool(document.getElementById("neo-tool0")!);
    chooseDraw("四角");
    stroke([10, 20], [30, 20]);
    expect(pixel(20, 20)).toEqual(gray(255));
  });
});

describe("直線で描く", () => {
  it("押した位置から離した位置の手前まで、途中を通らずに描く", () => {
    chooseDraw("直線");
    stroke([19, 80], [99, 140], [149, 90]);
    // Java 版で同じ操作をしたときのドット
    for (const [x, y] of [[19, 80], [50, 82], [80, 84], [110, 86], [148, 89]] as const) expect(pixel(x, y)).toEqual(gray(0));
    expect(pixel(99, 140)).toEqual(gray(255));
    expect(pixel(149, 90)).toEqual(gray(255));
  });

  it("ドラッグ中は重ねた線で示すだけで、離すと消して描く", () => {
    stroke([20, 20], [40, 20]);
    chooseDraw("直線");
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(5)")!.click();
    pointer(canvas(), "pointerdown", 20, 100);
    pointer(canvas(), "pointermove", 60, 100);
    expect(pixel(30, 100)).toEqual(gray(255));
    const overlay = document.getElementById("neo-line-preview") as HTMLCanvasElement;
    expect(overlay.hidden).toBe(false);
    const at = (x: number, y: number) => [...preview!.data.slice((y * 300 + x) * 4, (y * 300 + x) * 4 + 4)];
    expect(at(30, 100)).toEqual([250, 150, 150, 255]);
    pointer(canvas(), "pointermove", 20, 150);
    expect(at(30, 100)).toEqual([0, 0, 0, 0]);
    expect(at(20, 130)).toEqual([250, 150, 150, 255]);
    pointer(canvas(), "pointermove", 60, 100);
    pointer(canvas(), "pointerup", 60, 100);
    expect(overlay.hidden).toBe(true);
    expect(pixel(30, 100)).toEqual([250, 150, 150]);
    expect(pixel(20, 130)).toEqual(gray(255));
    document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
    expect(pixel(30, 100)).toEqual(gray(255));
    expect(pixel(30, 20)).toEqual(gray(0));
  });

  it("離した位置が押した位置と同じなら描かず、取り消し履歴も増やさない", () => {
    stroke([20, 20], [40, 20]);
    chooseDraw("直線");
    stroke([100, 100], [140, 120], [100, 100]);
    expect(pixel(100, 100)).toEqual(gray(255));
    expect(pixel(120, 110)).toEqual(gray(255));
    document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
    expect(pixel(30, 20)).toEqual(gray(255));
  });
});

describe("四角で塗る", () => {
  const undo = () => document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();

  it("鉛筆の重ね方で一様に塗り、右・下端は含めず、1 回ずつ取り消せる", () => {
    chooseDraw("四角");
    setAlpha(125);
    // ドラッグ中は描かない
    pointer(canvas(), "pointerdown", 90, 140);
    pointer(canvas(), "pointermove", 30, 100);
    expect(pixel(30, 100)).toEqual(gray(255));
    pointer(canvas(), "pointerup", 30, 100);
    stroke([60, 120], [120, 160]);
    expect(pixel(30, 100)).toEqual(gray(130));
    expect(pixel(89, 139)).toEqual(gray(67));
    expect(pixel(70, 130)).toEqual(gray(67));
    expect(pixel(90, 100)).toEqual(gray(255));
    expect(pixel(120, 140)).toEqual(gray(255));
    undo();
    expect(pixel(70, 130)).toEqual(gray(130));
  });

  it("消しゴムの四角は範囲を消し、水彩の四角は描かない", () => {
    stroke([10, 50], [200, 50]);
    nextTool(document.getElementById("neo-tool3")!);
    chooseDraw("四角");
    stroke([50, 40], [80, 60]);
    expect(pixel(60, 50)).toEqual(gray(255));
    expect(pixel(90, 50)).toEqual(gray(0));
    nextTool(document.getElementById("neo-tool0")!);
    nextTool(document.getElementById("neo-tool0")!);
    chooseDraw("四角");
    stroke([100, 100], [150, 150]);
    expect(pixel(120, 120)).toEqual(gray(255));
  });
});

describe("楕円で塗る", () => {
  /** (left, top) から幅 width の行を、塗った所を # にして並べる */
  const mask = (left: number, top: number, width: number, height: number) =>
    Array.from({ length: height }, (_, y) =>
      Array.from({ length: width }, (_, x) => (pixel(left + x, top + y)[0] === 0 ? "#" : ".")).join(""));

  it("Java 版と同じ形で塗り、偶数の幅は 1 ドット狭くする", () => {
    chooseDraw("楕円");
    stroke([10, 10], [15, 15]);
    stroke([30, 10], [39, 19]);
    stroke([50, 10], [60, 20]);
    stroke([70, 10], [74, 14]);
    // Java 版で同じ範囲を囲んだときの形
    expect(mask(10, 10, 6, 6)).toEqual([".###..", "#####.", "#####.", "#####.", ".###..", "......"]);
    const nine = ["..#####..", ".#######.", "#########", "#########", "#########", "#########", "#########", ".#######.", "..#####.."];
    expect(mask(30, 10, 9, 9)).toEqual(nine);
    expect(mask(50, 10, 11, 11)).toEqual([...nine.map((line) => `${line}..`), "...........", "..........."]);
    expect(mask(70, 10, 4, 4)).toEqual(["###.", "###.", "###.", "...."]);
  });

  it("大きな円の行の幅が Java 版と同じになる", () => {
    chooseDraw("楕円");
    stroke([130, 40], [191, 101]);
    const halfWidth = (dy: number) => [...Array(31).keys()].filter((dx) => pixel(160 + dx, 70 + dy)[0] === 0).length - 1;
    expect([0, 12, 20, 25, 29].map(halfWidth)).toEqual([30, 28, 23, 17, 9]);
    expect(pixel(160, 39)).toEqual(gray(255));
  });

  it("鉛筆の重ね方で 1 回だけ重ね、半径 0 の範囲では描かず、1 回ずつ取り消せる", () => {
    const undo = () => document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
    chooseDraw("楕円");
    setAlpha(125);
    stroke([10, 160], [70, 200]);
    stroke([40, 180], [100, 220]);
    expect(pixel(30, 170)).toEqual(gray(130));
    expect(pixel(55, 190)).toEqual(gray(67));
    expect(pixel(10, 160)).toEqual(gray(255));
    stroke([150, 150], [152, 170]);
    stroke([160, 150], [200, 152]);
    expect(pixel(150, 160)).toEqual(gray(255));
    expect(pixel(170, 150)).toEqual(gray(255));
    undo();
    expect(pixel(55, 190)).toEqual(gray(130));
  });

  it("消しゴムの楕円は楕円の内側だけを消し、水彩の楕円は描かない", () => {
    chooseDraw("四角");
    stroke([10, 40], [80, 100]);
    nextTool(document.getElementById("neo-tool3")!);
    chooseDraw("楕円");
    stroke([20, 50], [61, 91]);
    expect(pixel(40, 70)).toEqual(gray(255));
    expect(pixel(20, 50)).toEqual(gray(0));
    expect(pixel(70, 70)).toEqual(gray(0));
    nextTool(document.getElementById("neo-tool0")!);
    nextTool(document.getElementById("neo-tool0")!);
    chooseDraw("楕円");
    stroke([100, 100], [150, 150]);
    expect(pixel(125, 125)).toEqual(gray(255));
  });
});

describe("線楕円で輪郭を描く", () => {
  const mask = (left: number, top: number, width: number, height: number) =>
    Array.from({ length: height }, (_, y) =>
      Array.from({ length: width }, (_, x) => (pixel(left + x, top + y)[0] === 0 ? "#" : ".")).join(""));
  const grow = (n: number) => {
    for (let i = 0; i < n; i++) document.querySelector<HTMLElement>(".neo-size-down")!.click();
  };

  it("サイズ 0 では Java 版と同じ 1 ドットの輪郭を描く", () => {
    chooseDraw("線楕円");
    stroke([10, 10], [13, 13]);
    stroke([44, 5], [53, 14]);
    expect(mask(10, 10, 3, 3)).toEqual(["###", "#.#", "###"]);
    expect(mask(44, 5, 9, 9)).toEqual([
      "..#####..", ".##...##.", "##.....##", "#.......#", "#.......#", "#.......#", "##.....##", ".##...##.", "..#####..",
    ]);
  });

  it("サイズに合わせて内側へ太くし、Java 版と同じ形になる", () => {
    chooseDraw("線楕円");
    grow(6);
    stroke([75, 180], [96, 201]);
    expect(mask(75, 180, 21, 21)).toEqual([
      ".......#######.......", ".....###########.....", "...###############...", "..#################..",
      "..#################..", ".###################.", ".###################.", "#########...#########",
      "########.....########", "#######.......#######", "#######.......#######", "#######.......#######",
      "########.....########", "#########...#########", ".###################.", ".###################.",
      "..#################..", "..#################..", "...###############...", ".....###########.....",
      ".......#######.......",
    ]);
  });

  it("輪郭の画素を 1 回だけ重ね、消しゴムは輪郭だけを消し、1 回ずつ取り消せる", () => {
    chooseDraw("線楕円");
    setAlpha(125);
    grow(6);
    stroke([140, 180], [200, 240]);
    expect(pixel(169, 180)).toEqual(gray(130));
    expect(pixel(140, 209)).toEqual(gray(130));
    expect(pixel(169, 209)).toEqual(gray(255));
    document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
    expect(pixel(169, 180)).toEqual(gray(255));

    chooseDraw("四角");
    setAlpha(255);
    stroke([10, 40], [80, 100]);
    nextTool(document.getElementById("neo-tool3")!);
    chooseDraw("線楕円");
    stroke([20, 50], [61, 91]);
    expect(pixel(40, 50)).toEqual(gray(255));
    expect(pixel(40, 70)).toEqual(gray(0));
  });
});

it.each([["消しゴム", 1], ["薄消し", 2], ["四角消し", 3]])("%sの塗潰しは、つながった同じ色だけを消し、1 回で取り消せる", (_, clicks) => {
  const undo = () => document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
  chooseDraw("四角");
  stroke([10, 10], [30, 30]);
  document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(5)")!.click();
  stroke([30, 10], [50, 30]);
  for (let i = 0; i < clicks; i++) nextTool(document.getElementById("neo-tool3")!);
  setAlpha(125);
  chooseDraw("塗潰し");
  stroke([20, 20]);
  expect(pixel(10, 10)).toEqual(gray(125));
  expect(pixel(29, 29)).toEqual(gray(125));
  expect(pixel(30, 20)).toEqual([250, 150, 150]);
  stroke([100, 100]);
  undo();
  expect(pixel(10, 10)).toEqual(gray(0));
});

describe("塗潰しで塗る", () => {
  const red = () => document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(5)")!.click();
  const undo = () => document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
  const redo = () => document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(3)")!.click();

  it("枠の内側だけを塗り、斜めの線は越えず、1 回で取り消せる", () => {
    chooseDraw("線四角");
    stroke([20, 20], [80, 60]);
    stroke([100, 20], [160, 80]);
    chooseDraw("手書き");
    stroke([100, 20], [160, 80]);
    chooseDraw("塗潰し");
    red();
    stroke([50, 40]);
    stroke([105, 75]);
    expect(pixel(50, 40)).toEqual([250, 150, 150]);
    expect(pixel(21, 21)).toEqual([250, 150, 150]);
    expect(pixel(20, 20)).toEqual(gray(0));
    expect(pixel(10, 10)).toEqual(gray(255));
    expect(pixel(105, 75)).toEqual([250, 150, 150]);
    expect(pixel(150, 30)).toEqual(gray(255));
    undo();
    expect(pixel(105, 75)).toEqual(gray(255));
    expect(pixel(50, 40)).toEqual([250, 150, 150]);
    redo();
    expect(pixel(105, 75)).toEqual([250, 150, 150]);
  });

  it("鉛筆と同じ重ね方で塗り、RGBA が同じ所だけに広がる", () => {
    chooseDraw("四角");
    setAlpha(125);
    stroke([20, 100], [60, 140]);
    setAlpha(200);
    stroke([60, 100], [100, 140]);
    chooseDraw("塗潰し");
    red();
    setAlpha(125);
    stroke([30, 120]);
    expect(pixel(30, 120)).toEqual([189, 140, 140]);
    expect(pixel(80, 120)).toEqual(pixel(80, 130));
    expect(pixel(80, 120)).not.toEqual([189, 140, 140]);
    // 何も描いていない所は、同じ色・A の鉛筆で描いた点と同じ色になる
    chooseDraw("手書き");
    stroke([250, 250]);
    const dot = pixel(250, 250);
    chooseDraw("塗潰し");
    stroke([200, 200]);
    expect(dot).not.toEqual(gray(255));
    expect(pixel(200, 200)).toEqual(dot);
    expect(pixel(250, 250)).toEqual(dot);
    expect(pixel(30, 120)).toEqual([189, 140, 140]);
  });

  it("範囲は選択中のレイヤーだけで決める", () => {
    chooseDraw("線四角");
    stroke([20, 20], [80, 60]);
    row().click();
    row().click();
    chooseDraw("塗潰し");
    red();
    stroke([50, 40]);
    expect(pixel(50, 40)).toEqual([250, 150, 150]);
    expect(pixel(20, 20)).toEqual([250, 150, 150]);
    expect(pixel(200, 200)).toEqual([250, 150, 150]);
  });

  it("変わらない塗潰しと、鉛筆・エアブラシ以外の塗潰しは、絵も履歴も変えない", () => {
    stroke([20, 20], [30, 20]);
    chooseDraw("塗潰し");
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(2)")!.click();
    // 2 回目は不透明な白の上を同じ白で塗るので変わらない
    stroke([200, 200]);
    stroke([200, 200]);
    undo();
    expect(pixel(25, 20)).toEqual(gray(0));
    undo();
    expect(pixel(25, 20)).toEqual(gray(255));
    redo();
    redo();
    // 消しゴム・水彩・ペン
    for (const [group, clicks] of [[3, 1], [0, 2], [0, 2]] as const) {
      for (let i = 0; i < clicks; i++) nextTool(document.getElementById(`neo-tool${group}`)!);
      chooseDraw("塗潰し");
      document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(1)")!.click();
      stroke([150, 150]);
      expect(pixel(150, 150)).toEqual(gray(255));
    }
  });
});

describe("線四角で枠を描く", () => {
  /** サイズを n 増やす（下向きの矢印） */
  const grow = (n: number) => {
    for (let i = 0; i < n; i++) document.querySelector<HTMLElement>(".neo-size-down")!.click();
  };

  it("内側にサイズ + 1 ドットの枠を描き、角を重ねず、内側は残す", () => {
    chooseDraw("線四角");
    setAlpha(125);
    grow(3);
    stroke([70, 120], [20, 80]);
    expect([19, 20, 23, 24, 65, 66, 69, 70].map((x) => pixel(x, 100)[0])).toEqual([255, 130, 130, 255, 255, 130, 130, 255]);
    expect([79, 80, 83, 84, 115, 116, 119, 120].map((y) => pixel(45, y)[0])).toEqual([255, 130, 130, 255, 255, 130, 130, 255]);
    expect(pixel(20, 80)).toEqual(gray(130));
    expect(pixel(69, 119)).toEqual(gray(130));
    document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
    expect(pixel(20, 80)).toEqual(gray(255));
  });

  it("細い範囲は 1 列を描き、高さ 0 では描かない", () => {
    chooseDraw("線四角");
    stroke([150, 20], [151, 50]);
    expect(pixel(150, 20)).toEqual(gray(0));
    expect(pixel(150, 49)).toEqual(gray(0));
    expect(pixel(151, 30)).toEqual(gray(255));
    stroke([170, 60], [200, 60]);
    expect(pixel(180, 60)).toEqual(gray(255));
  });

  it("消しゴムの線四角は枠を消し、水彩の線四角は描かない", () => {
    for (let y = 40; y < 80; y++) stroke([10, y], [200, y]);
    nextTool(document.getElementById("neo-tool3")!);
    chooseDraw("線四角");
    // 消しの既定サイズ 13 → 14 ドットの枠
    stroke([20, 40], [70, 79]);
    expect(pixel(20, 60)).toEqual(gray(255));
    expect(pixel(33, 60)).toEqual(gray(255));
    expect(pixel(34, 60)).toEqual(gray(0));
    nextTool(document.getElementById("neo-tool0")!);
    nextTool(document.getElementById("neo-tool0")!);
    chooseDraw("線四角");
    stroke([100, 100], [150, 150]);
    expect(pixel(100, 120)).toEqual(gray(255));
  });
});

describe("ベジェで描く", () => {
  /** ボタンを押さずに動かしてから、その位置でクリックする */
  const click = (x: number, y: number) => {
    pointer(canvas(), "pointermove", x, y);
    pointer(canvas(), "pointerdown", x, y);
    pointer(canvas(), "pointerup", x, y);
  };
  const undo = () => document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
  const previewAt = (x: number, y: number) => preview!.data[(y * 300 + x) * 4 + 3];
  // Java 版で同じ操作をしたときの曲線上のドット
  const onCurve = [[100, 129], [140, 149], [180, 170], [220, 178]] as const;

  it("ドラッグで始点・終点、2 回のクリックで制御点を決めて描き、1 回で取り消せる", () => {
    stroke([20, 20], [40, 20]);
    chooseDraw("ベジェ");
    stroke([30, 150], [250, 150]);
    click(90, 60);
    expect(pixel(140, 149)).toEqual(gray(255));
    click(210, 250);
    for (const [x, y] of onCurve) expect(pixel(x, y)).toEqual(gray(0));
    for (const [x, y] of [[90, 60], [210, 250], [250, 150]] as const) expect(pixel(x, y)).toEqual(gray(255));
    undo();
    expect(pixel(140, 149)).toEqual(gray(255));
    expect(pixel(30, 20)).toEqual(gray(0));
  });

  it("確定するまでは、曲線と制御点への線を重ねて示すだけ", () => {
    chooseDraw("ベジェ");
    stroke([30, 150], [250, 150]);
    // 1 つ目を決める前は、始点からポインタまでの線
    pointer(canvas(), "pointermove", 100, 50);
    expect(previewAt(65, 100)).toBe(255);
    click(90, 60);
    pointer(canvas(), "pointermove", 210, 250);
    // 始点から 1 つ目の制御点、終点からポインタまでの線と、曲線
    expect(previewAt(60, 105)).toBe(255);
    expect(previewAt(228, 205)).toBe(255);
    expect(previewAt(140, 149)).toBe(255);
    expect(pixel(140, 149)).toEqual(gray(255));
    expect((document.getElementById("neo-line-preview") as HTMLCanvasElement).hidden).toBe(false);
    click(210, 250);
    expect((document.getElementById("neo-line-preview") as HTMLCanvasElement).hidden).toBe(true);
  });

  it("始点で離すと何も描かず、次のドラッグを始点の指定にする", () => {
    stroke([20, 20], [40, 20]);
    chooseDraw("ベジェ");
    stroke([100, 100]);
    expect(pixel(100, 100)).toEqual(gray(255));
    stroke([30, 150], [250, 150]);
    click(90, 60);
    click(210, 250);
    expect(pixel(140, 149)).toEqual(gray(0));
    undo();
    undo();
    expect(pixel(30, 20)).toEqual(gray(255));
  });

  it("ツールを切り替えると途中の指定を捨てる", () => {
    chooseDraw("ベジェ");
    stroke([30, 150], [250, 150]);
    click(90, 60);
    nextTool(document.getElementById("neo-tool1")!);
    nextTool(document.getElementById("neo-tool0")!);
    click(210, 250);
    expect((document.getElementById("neo-line-preview") as HTMLCanvasElement).hidden).toBe(true);
    for (const [x, y] of onCurve) expect(pixel(x, y)).toEqual(gray(255));
  });
});

describe("曲線でなぞって描く", () => {
  const points: [number, number][] = [[20, 240], [100, 200], [180, 280]];

  it("点を通る滑らかな線を描き、最後の区間の 3/4 で止まる", () => {
    chooseDraw("曲線");
    stroke(...points);
    for (const [x, y] of [[60, 212], [100, 200], [140, 232], [165, 262]] as const) expect(pixel(x, y)).toEqual(gray(0));
    for (const [x, y] of [[60, 220], [140, 240], [166, 263], [180, 280]] as const) expect(pixel(x, y)).toEqual(gray(255));
  });

  it("1 点遅れて描き、離すと 1 回で取り消せる", () => {
    stroke([20, 20], [40, 20]);
    chooseDraw("曲線");
    pointer(canvas(), "pointerdown", ...points[0]!);
    pointer(canvas(), "pointermove", ...points[1]!);
    expect(pixel(60, 212)).toEqual(gray(255));
    pointer(canvas(), "pointermove", ...points[2]!);
    expect(pixel(60, 212)).toEqual(gray(0));
    expect(pixel(140, 232)).toEqual(gray(255));
    pointer(canvas(), "pointerup", ...points[2]!);
    expect(pixel(140, 232)).toEqual(gray(0));
    document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
    expect(pixel(60, 212)).toEqual(gray(255));
    expect(pixel(30, 20)).toEqual(gray(0));
  });

  it("押しただけでは描かず、取り消し履歴も増やさない", () => {
    stroke([20, 20], [40, 20]);
    chooseDraw("曲線");
    stroke([100, 100]);
    expect(pixel(100, 100)).toEqual(gray(255));
    document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
    expect(pixel(30, 20)).toEqual(gray(255));
  });

  it("2 点の線は始点から 80% の手前まで描く", () => {
    chooseDraw("曲線");
    stroke([20, 20], [120, 40]);
    expect(pixel(20, 20)).toEqual(gray(0));
    expect(pixel(99, 35)).toEqual(gray(0));
    expect(pixel(100, 36)).toEqual(gray(255));
  });
});

it("左右は逆向きに囲った範囲だけを反転し、取り消し・やり直しできる", () => {
  stroke([10, 20], [13, 20]);
  for (let i = 0; i < 2; i++) nextTool(document.getElementById("neo-tool2")!);
  stroke([16, 22], [11, 19]);
  const row = () => [10, 11, 12, 13, 14, 15, 16].map((x) => pixel(x, 20)[0]);
  expect(row()).toEqual([0, 255, 255, 255, 0, 0, 255]);
  document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
  expect(row()).toEqual([0, 0, 0, 255, 255, 255, 255]);
  document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(3)")!.click();
  expect(row()).toEqual([0, 255, 255, 255, 0, 0, 255]);
});

it("上下は枠内の行だけを入れ替え、取り消し・やり直しできる", () => {
  stroke([10, 20], [14, 20]);
  for (let i = 0; i < 3; i++) nextTool(document.getElementById("neo-tool2")!);
  stroke([11, 20], [16, 25]);
  const samples = () => [[10, 20], [11, 20], [11, 24], [14, 24], [11, 25]].map(([x, y]) => pixel(x!, y!)[0]);
  expect(samples()).toEqual([0, 255, 0, 255, 255]);
  document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
  expect(samples()).toEqual([0, 0, 255, 255, 255]);
  document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(3)")!.click();
  expect(samples()).toEqual([0, 255, 0, 255, 255]);
});

describe("描画方法を変えた反転・傾け", () => {
  const select = (times: number) => {
    for (let i = 0; i < times; i++) nextTool(document.getElementById("neo-tool2")!);
  };
  const black = (points: number[][]) => points.map(([x, y]) => pixel(x!, y!)[0] === 0);
  const undo = () => document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();

  it.each(["手書き", "曲線", "直線", "ベジェ", "線四角", "楕円", "線楕円"])("%s でも囲んだ四角の範囲に効く", (name) => {
    stroke([11, 12]);
    stroke([50, 12]);
    select(2);
    // 左右反転、上下反転、傾けの順に、点が枠 (10, 10)–(20, 20) の中を移る
    for (const [x, y] of [[18, 12], [18, 17], [12, 18]]) {
      chooseDraw(name);
      stroke([10, 10], [20, 20]);
      expect(black([[x!, y!], [50, 12]])).toEqual([true, true]);
      expect(black([[11, 12]])).toEqual([false]);
      select(1);
    }
  });

  it("塗潰しは、閉じた枠の中を押しても選択中のレイヤー全体に効く", () => {
    stroke([200, 250]);
    row().click();
    row().click();
    chooseDraw("線四角");
    stroke([30, 30], [60, 60]);
    chooseDraw("手書き");
    stroke([100, 40]);
    select(2);
    // 左右反転、上下反転、傾け
    for (const [x, y] of [[199, 40], [100, 259], [259, 100]]) {
      chooseDraw("塗潰し");
      stroke([45, 45]);
      expect(black([[x!, y!], [100, 40], [200, 250]])).toEqual([true, false, true]);
      undo();
      expect(black([[x!, y!], [100, 40], [200, 250]])).toEqual([false, true, true]);
      select(1);
    }
  });
});

describe("消しゴム", () => {
  const select = () => nextTool(document.getElementById("neo-tool3")!);
  const historyButton = (n: number) => document.querySelector<HTMLButtonElement>(`#neo-topbar button:nth-child(${n + 2})`)!.click();

  it("A255で下のレイヤーが見え、1本の消しゴムを取り消し・やり直しできる", () => {
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(5)")!.click();
    stroke([10, 30], [60, 30]);
    row().click();
    row().click();
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:first-child")!.click();
    stroke([10, 30], [60, 30]);
    select();
    stroke([25, 30], [40, 30]);
    expect(pixel(30, 30)).toEqual([250, 150, 150]);
    expect(pixel(55, 30)).toEqual(gray(0));
    historyButton(2);
    expect(pixel(30, 30)).toEqual(gray(0));
    historyButton(1);
    expect(pixel(30, 30)).toEqual([250, 150, 150]);
  });

  it("A125で半透明の黒を薄くし、同じ線で往復しても重ねて消さない", () => {
    setAlpha(125);
    stroke([20, 30], [70, 30]);
    select();
    setAlpha(125);
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(5)")!.click();
    stroke([25, 30], [52, 30], [30, 30]);
    expect(pixel(40, 30)).toEqual(gray(191));
    stroke([40, 30]);
    expect(pixel(40, 30)).toEqual(gray(222));
  });

  it("キャンバスの外まで消しても反対側に回り込まない", () => {
    stroke([0, 30]);
    stroke([299, 29]);
    select();
    stroke([1, 30], [-15, 30]);
    expect(pixel(0, 30)).toEqual(gray(255));
    expect(pixel(299, 29)).toEqual(gray(0));
  });

  it.each([0, 255])("変わらない消しゴム（A%i）で取り消し履歴を増やさない", (alpha) => {
    stroke([20, 30]);
    select();
    setAlpha(alpha);
    stroke([alpha === 0 ? 20 : 100, 30]);
    expect(pixel(20, 30)).toEqual(gray(0));
    historyButton(2);
    expect(pixel(20, 30)).toEqual(gray(255));
  });
});

describe("薄消し", () => {
  const select = () => {
    for (let i = 0; i < 2; i++) nextTool(document.getElementById("neo-tool3")!);
  };
  const historyButton = (n: number) => document.querySelector<HTMLButtonElement>(`#neo-topbar button:nth-child(${n + 2})`)!.click();

  it("中心ほど強く消え、重ねた点を取り消し・やり直しできる", () => {
    stroke([10, 50], [140, 50]);
    select();
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(5)")!.click();
    stroke([50, 50]);
    expect(pixel(50, 50)).toEqual(gray(60));
    expect(pixel(59, 50)).toEqual(gray(33));
    expect(pixel(80, 50)).toEqual(gray(0));
    stroke([50, 50]);
    expect(pixel(50, 50)).toEqual(gray(106));
    historyButton(2);
    expect(pixel(50, 50)).toEqual(gray(60));
    historyButton(1);
    expect(pixel(50, 50)).toEqual(gray(106));
  });

  it("消す量は元の不透明度とAに比例する", () => {
    setAlpha(125);
    stroke([10, 50], [140, 50]);
    select();
    setAlpha(125);
    stroke([50, 50]);
    expect(pixel(50, 50)).toEqual(gray(144));
  });

  it("サイズ0の小さな移動は打たず、往復する箇所には重ねて打つ", () => {
    stroke([10, 50], [140, 50]);
    select();
    const up = document.querySelector<HTMLElement>(".neo-size-up")!;
    for (let i = 0; i < 13; i++) up.click();
    stroke([30, 50], [33, 50]);
    expect(pixel(30, 50)).toEqual(gray(63));
    expect(pixel(31, 50)).toEqual(gray(0));
    stroke([50, 50], [70, 50], [50, 50]);
    expect(pixel(50, 50)).toEqual(gray(63));
    expect(pixel(60, 50)).toEqual(gray(110));
  });

  it("サイズ15では密度が高くなりすぎないよう2ドットごとに打つ", () => {
    stroke([10, 50], [280, 50]);
    select();
    const down = document.querySelector<HTMLElement>(".neo-size-down")!;
    down.click();
    down.click();
    setAlpha(65);
    document.querySelector<HTMLElement>("#neo-slider-a .neo-slider-up")!.click();
    stroke([38, 50], [258, 50]);
    for (let x = 130; x < 134; x++) {
      const value = pixel(x, 50)[0]!;
      expect(value).toBeGreaterThanOrEqual(133);
      expect(value).toBeLessThanOrEqual(139);
    }
  });

  it.each([0, 255])("変わらない薄消し（A%i）は直前の操作の取り消しを妨げない", (alpha) => {
    stroke([20, 30]);
    select();
    setAlpha(alpha);
    stroke([alpha === 0 ? 20 : 100, 30]);
    historyButton(2);
    expect(pixel(20, 30)).toEqual(gray(255));
  });
});

describe("全消し", () => {
  afterEach(() => vi.unstubAllGlobals());
  const confirmClear = (approved: boolean) => {
    const confirm = vi.fn(() => approved);
    vi.stubGlobal("confirm", confirm);
    return confirm;
  };
  const select = () => {
    for (let i = 0; i < 4; i++) nextTool(document.getElementById("neo-tool3")!);
  };
  const historyButton = (n: number) => document.querySelector<HTMLButtonElement>(`#neo-topbar button:nth-child(${n + 2})`)!.click();

  it("確認後に非表示を含む全レイヤーを消し、設定を保ったまま一括で戻せる", () => {
    confirmClear(true);
    stroke([40, 40]);
    row().click();
    row().click();
    stroke([50, 50]);
    const eye = document.querySelectorAll<HTMLElement>(".neo-layer-visible")[0]!;
    eye.click();
    select();
    setAlpha(0);
    expect(pixel(40, 40)).toEqual(gray(0));
    stroke([100, 100]);
    expect(pixel(40, 40)).toEqual(gray(255));
    expect(eye.closest(".neo-layer-item")!.classList.contains("neo-hidden")).toBe(true);

    historyButton(2);
    expect(pixel(40, 40)).toEqual(gray(0));
    eye.click();
    expect(pixel(50, 50)).toEqual(gray(0));
    historyButton(2);
    // 表示変更の前の履歴を保ったまま、もう一度全消しする。
    stroke([100, 100]);
    historyButton(2);
    historyButton(1);
    eye.click();
    expect(pixel(40, 40)).toEqual(gray(255));
    expect(pixel(50, 50)).toEqual(gray(255));
  });

  it("右ボタンは確認せず、キャンセルは絵も履歴も変えない", () => {
    const confirm = confirmClear(false);
    stroke([40, 40]);
    select();
    canvas().dispatchEvent(new PointerEvent("pointerdown", { button: 2 }));
    expect(confirm).not.toHaveBeenCalled();
    stroke([100, 100]);
    expect(confirm).toHaveBeenCalledOnce();
    expect(pixel(40, 40)).toEqual(gray(0));
    historyButton(2);
    expect(pixel(40, 40)).toEqual(gray(255));
  });

  it("空の絵を全消しても『進む』を失わない", () => {
    confirmClear(true);
    stroke([40, 40]);
    historyButton(2);
    select();
    stroke([100, 100]);
    historyButton(1);
    expect(pixel(40, 40)).toEqual(gray(0));
  });
});

describe("四角消し", () => {
  const select = () => {
    for (let i = 0; i < 3; i++) nextTool(document.getElementById("neo-tool3")!);
  };
  const historyButton = (n: number) => document.querySelector<HTMLButtonElement>(`#neo-topbar button:nth-child(${n + 2})`)!.click();

  it("逆向きの四角は離してから選択中のレイヤーだけを消し、範囲を一度に戻せる", () => {
    const swatch = (n: number) => document.querySelector<HTMLElement>(`#neo-palette .neo-color-tip:nth-child(${n})`)!.click();
    swatch(5);
    stroke([10, 30], [60, 30]);
    row().click();
    row().click();
    swatch(1);
    stroke([10, 30], [60, 30]);
    setAlpha(125);
    stroke([10, 31], [60, 31]);

    select();
    setAlpha(125);
    pointer(canvas(), "pointerdown", 50, 32);
    pointer(canvas(), "pointermove", 20, 30);
    expect(pixel(20, 30)).toEqual(gray(0));
    pointer(canvas(), "pointerup", 20, 30);

    const checkErased = () => {
      expect(pixel(20, 30)).toEqual([123, 74, 74]);
      expect(pixel(49, 31)).toEqual(gray(191));
      expect(pixel(19, 30)).toEqual(gray(0));
      expect(pixel(50, 31)).toEqual(gray(130));
    };
    checkErased();
    historyButton(2);
    expect(pixel(20, 30)).toEqual(gray(0));
    expect(pixel(49, 31)).toEqual(gray(130));
    historyButton(1);
    checkErased();
    document.querySelectorAll<HTMLElement>(".neo-layer-visible")[0]!.click();
    expect(pixel(20, 30)).toEqual([250, 150, 150]);
  });

  it("線四角はサイズに合った枠線だけを消し、細い範囲や角で重ねて消さない", () => {
    for (let y = 19; y <= 30; y++) stroke([19, y], [50, y]);
    select();
    pointer(document.getElementById("neo-draw")!, "pointerdown", 0, 0);
    const outline = [...document.querySelectorAll(".neo-list > *")].find((item) => item.textContent === "線四角")!;
    pointer(outline, "pointerup", 0, 0);
    document.querySelector<HTMLElement>(".neo-size-down")!.click();
    setAlpha(125);
    stroke([20, 20], [30, 30]);
    expect([19, 20, 21, 22, 25, 27, 28, 29, 30].map((x) => pixel(x, 25)[0]))
      .toEqual([0, 125, 125, 0, 0, 0, 125, 125, 0]);
    expect([19, 20, 21, 22, 27, 28, 29, 30].map((y) => pixel(25, y)[0]))
      .toEqual([0, 125, 125, 0, 0, 125, 125, 0]);
    expect(pixel(20, 20)).toEqual(gray(125));
    stroke([34, 20], [37, 30]);
    expect(pixel(35, 25)).toEqual(gray(125));
  });

  it.each([
    ["楕円", true, false, true],
    ["線楕円", false, false, true],
    ["手書き", true, true, false],
    ["曲線", true, true, false],
    ["直線", true, true, false],
  ])("%s で消しと同じ所を消す", (label, center, corner, edge) => {
    for (let y = 18; y <= 42; y++) stroke([18, y], [43, y]);
    select();
    setAlpha(125);
    chooseDraw(label);
    stroke([20, 20], [30, 30], [40, 40]);
    const value = (erased: boolean) => gray(erased ? 125 : 0);
    expect(pixel(29, 29)).toEqual(value(center));
    expect(pixel(20, 20)).toEqual(value(corner));
    expect(pixel(29, 20)).toEqual(value(edge));
    expect(pixel(38, 22)).toEqual(gray(0));
    historyButton(2);
    expect(pixel(29, 29)).toEqual(gray(0));
  });

  it("サイズの上限は手書きなどで 22 になり、四角に戻しても下がったまま", () => {
    const label = () => document.querySelector(".neo-size-view")!.textContent;
    select();
    for (let i = 0; i < 30; i++) document.querySelector<HTMLElement>(".neo-size-down")!.click();
    chooseDraw("楕円");
    expect(label()).toBe("30");
    chooseDraw("手書き");
    expect(label()).toBe("22");
    chooseDraw("四角");
    expect(label()).toBe("22");
    document.querySelector<HTMLElement>(".neo-size-down")!.click();
    expect(label()).toBe("23");
  });

  it("キャンバス端で切り取って消しゴム、右端・下端の外まで回り込まない", () => {
    stroke([287, 299], [302, 299]);
    stroke([0, 299]);
    stroke([295, 285]);
    select();
    stroke([293, 292], [312, 305]);
    expect(pixel(292, 299)).toEqual(gray(0));
    expect(pixel(293, 299)).toEqual(gray(255));
    expect(pixel(299, 299)).toEqual(gray(255));
    expect(pixel(0, 299)).toEqual(gray(0));
    expect(pixel(295, 285)).toEqual(gray(0));
  });

  it.each(["A0", "透明", "幅ゼロ", "高さゼロ", "中止"])("%s では画素も履歴も変えない", (reason) => {
    stroke([20, 30]);
    select();
    if (reason === "A0") setAlpha(0);
    const [x, y] = reason === "透明" ? [60, 60] : [20, 30];
    const endX = reason === "幅ゼロ" ? x : x + 4;
    const endY = reason === "高さゼロ" ? y : y + 4;
    pointer(canvas(), "pointerdown", x, y);
    pointer(canvas(), "pointermove", endX, endY);
    pointer(canvas(), reason === "中止" ? "pointercancel" : "pointerup", endX, endY);
    expect(pixel(20, 30)).toEqual(gray(0));
    historyButton(2);
    expect(pixel(20, 30)).toEqual(gray(255));
  });
});

describe("傾け", () => {
  const select = () => {
    for (let i = 0; i < 4; i++) nextTool(document.getElementById("neo-tool2")!);
  };

  it("左上を基準に時計回りに回転し、元と回転先を一度に取り消し・やり直しできる", () => {
    stroke([20, 20]);
    stroke([24, 22]);
    stroke([21, 24]);
    stroke([24, 24]);
    select();
    stroke([25, 23], [20, 20]);
    const samples = () => [
      pixel(20, 20)[0], pixel(24, 22)[0], pixel(22, 20)[0],
      pixel(20, 24)[0], pixel(21, 24)[0], pixel(24, 24)[0],
    ];
    expect(samples()).toEqual([255, 255, 0, 0, 255, 0]);
    document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
    expect(samples()).toEqual([0, 0, 255, 255, 0, 0]);
    document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(3)")!.click();
    expect(samples()).toEqual([255, 255, 0, 0, 255, 0]);
  });

  it("回転先の右端を切り取り、次の行の左端に回り込ませない", () => {
    stroke([297, 30]);
    stroke([298, 32]);
    select();
    stroke([297, 30], [299, 35]);
    expect(pixel(297, 30)).toEqual(gray(255));
    expect(pixel(298, 32)).toEqual(gray(255));
    expect(pixel(299, 31)).toEqual(gray(0));
    expect(pixel(1, 31)).toEqual(gray(255));
  });

  it("回転先の下端を切り取り、範囲外の下端は残す", () => {
    stroke([40, 297]);
    stroke([44, 297]);
    stroke([42, 299]);
    select();
    stroke([40, 297], [45, 299]);
    expect(pixel(40, 297)).toEqual(gray(255));
    expect(pixel(41, 297)).toEqual(gray(0));
    expect(pixel(44, 297)).toEqual(gray(255));
    expect(pixel(42, 299)).toEqual(gray(0));
  });
});

it("鉛筆の線四角で、筆の上限より太い枠を描ける", () => {
  chooseDraw("線四角");
  for (let i = 0; i < 29; i++) document.querySelector<HTMLElement>(".neo-size-down")!.click();
  stroke([20, 20], [120, 120]);
  expect([20, 49, 50, 89, 90, 119].map((x) => pixel(x, 70)[0])).toEqual([0, 0, 255, 255, 0, 0]);
});

describe("コピー", () => {
  const copy = () => nextTool(document.getElementById("neo-tool2")!);
  const historyButton = (n: number) => document.querySelector<HTMLButtonElement>(`#neo-topbar button:nth-child(${n + 2})`)!.click();

  it("元を残し、透明部分も貼り付け先を置き換え、取り消し・やり直しできる", () => {
    stroke([10, 15], [30, 15]);
    stroke([50, 16], [70, 16]);
    copy();
    stroke([10, 14], [23, 17]);
    expect(pixel(60, 16)).toEqual(gray(0));
    stroke([20, 20], [65, 20]);
    expect(pixel(15, 15)).toEqual(gray(0));
    expect(pixel(60, 15)).toEqual(gray(0));
    expect(pixel(60, 16)).toEqual(gray(255));
    expect(pixel(68, 16)).toEqual(gray(0));
    historyButton(2);
    expect(pixel(60, 15)).toEqual(gray(255));
    expect(pixel(60, 16)).toEqual(gray(0));
    historyButton(1);
    expect(pixel(60, 15)).toEqual(gray(0));
    expect(pixel(60, 16)).toEqual(gray(255));
  });

  it("重なる範囲を右端まで貼り付けても選択時の画素を使う", () => {
    stroke([288, 15], [289, 15]);
    copy();
    stroke([286, 14], [298, 17]);
    stroke([20, 20], [29, 20]);
    expect(pixel(288, 15)).toEqual(gray(0));
    expect(pixel(297, 15)).toEqual(gray(0));
    expect(pixel(298, 15)).toEqual(gray(255));
    expect(pixel(0, 16)).toEqual(gray(255));
  });

  it("別のレイヤーへコピーでき、元を隠してもコピーが残る", () => {
    stroke([10, 15], [30, 15]);
    copy();
    stroke([10, 14], [23, 17]);
    row().click();
    row().click();
    stroke([20, 20], [65, 20]);
    document.querySelectorAll<HTMLElement>(".neo-layer-visible")[1]!.click();
    expect(pixel(15, 15)).toEqual(gray(255));
    expect(pixel(60, 15)).toEqual(gray(0));
  });

  it("「線四角」でも複製でき、囲めない描画方法で押すと選んだ範囲を捨てる", () => {
    stroke([10, 15], [30, 15]);
    copy();
    chooseDraw("線四角");
    stroke([10, 14], [23, 17]);
    chooseDraw("直線");
    stroke([20, 20], [65, 20]);
    expect(pixel(60, 15)).toEqual(gray(255));
    chooseDraw("線四角");
    stroke([10, 14], [23, 17]);
    expect(pixel(60, 15)).toEqual(gray(255));
    stroke([20, 20], [65, 20]);
    expect(pixel(60, 15)).toEqual(gray(0));
  });

  it.each(["Esc", "右クリック", "ポインタ中止", "ツール切り替え"])("%s で貼り付けを中止する", (method) => {
    stroke([10, 15], [30, 15]);
    copy();
    stroke([10, 14], [23, 17]);
    if (method === "Esc") document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    if (method === "右クリック") canvas().dispatchEvent(new PointerEvent("pointerdown", { button: 2, pointerId: 1 }));
    if (method === "ポインタ中止") {
      pointer(canvas(), "pointerdown", 20, 20);
      pointer(canvas(), "pointermove", 65, 20);
      pointer(canvas(), "pointercancel", 65, 20);
    }
    if (method === "ツール切り替え") {
      nextTool(document.getElementById("neo-tool1")!);
      copy();
    }
    stroke([20, 20], [65, 20]);
    expect(pixel(60, 15)).toEqual(gray(255));
    historyButton(2);
    expect(pixel(15, 15)).toEqual(gray(255));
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

  it("色の違う半透明の線の交点は Java 版と同じ (189, 140, 140)", () => {
    setAlpha(125);
    stroke([10, 20], [30, 20]);
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(5)")!.click();
    setAlpha(125);
    stroke([20, 10], [20, 30]);
    expect(pixel(20, 20)).toEqual([189, 140, 140]);
  });
});

describe("レイヤーを重ねた表示", () => {
  it("レイヤーの不透明度 88%（255 段階の 226）で 145 と 89", () => {
    setAlpha(125);
    stroke([10, 10], [30, 30]);
    stroke([10, 30], [30, 10]);
    row().click();
    // バーの幅 100 の 88.7 は 255 段階の 226
    pointer(layerBar("レイヤー0"), "pointerdown", 88.7, 5);
    pointer(layerBar("レイヤー0"), "pointerup", 88.7, 5);
    expect(layerBar("レイヤー0").textContent).toBe("88%");
    expect(pixel(15, 15)).toEqual(gray(145));
    expect(pixel(20, 20)).toEqual(gray(89));
  });

  it("半透明の色は 0 に近い側へ切り捨てて重ねる（Java 版と同じ）", () => {
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(5)")!.click();
    setAlpha(125);
    stroke([10, 10], [30, 10]);
    expect(pixel(20, 10)).toEqual([253, 204, 204]);
    // 黒の上では暗い側へ切り捨てる
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(1)")!.click();
    setAlpha(255);
    chooseDraw("四角");
    stroke([0, 40], [60, 60]);
    row().click();
    row().click();
    chooseDraw("手書き");
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(5)")!.click();
    setAlpha(125);
    stroke([10, 50], [30, 50]);
    expect(pixel(20, 50)).toEqual([122, 73, 73]);
  });

  /** レイヤーウインドウを開いた状態で、選択中のレイヤーの合成方法をプロパティで `mode` にする */
  const setMode = (mode: string) => {
    document.querySelector<HTMLElement>("#neo-layer-window .neo-layer-menu")!.click();
    [...document.querySelectorAll("#neo-layer-window .neo-list > *")]
      .find((item) => item.textContent === "プロパティ")!
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const dialog = document.getElementById("neo-layer-property")!;
    dialog.querySelector("select")!.value = mode;
    dialog.querySelector<HTMLElement>(".neo-dialog-ok")!.click();
  };
  const tip = (n: number) => document.querySelector<HTMLElement>(`#neo-palette .neo-color-tip:nth-child(${n})`)!.click();

  it("乗算のレイヤーは下の色に掛け合わせる（Java 版と同じ）", () => {
    tip(5);
    chooseDraw("四角");
    stroke([0, 0], [60, 60]);
    row().click();
    [...document.querySelectorAll<HTMLElement>(".neo-layer-name")].find((name) => name.textContent === "レイヤー1")!.click();
    chooseDraw("手書き");
    tip(4);
    stroke([10, 20], [30, 20]);
    setMode("multiply");
    expect(pixel(20, 20)).toEqual([134, 80, 80]);
  });

  it("反転のレイヤーは色を反転して重ねる（Java 版と同じ）", () => {
    tip(5);
    setAlpha(125);
    stroke([10, 20], [30, 20]);
    row().click();
    setMode("reverse");
    expect(pixel(20, 20)).toEqual([133, 182, 182]);
    expect(pixel(20, 40)).toEqual(gray(255));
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

describe("マスク", () => {
  const RED = [250, 150, 150];
  const BLUE = [128, 128, 255];
  const swatch = (n: number) => document.querySelector<HTMLElement>(`#neo-palette .neo-color-tip:nth-child(${n})`)!.click();
  const chooseMask = (label: string) => {
    const button = document.getElementById("neo-mask")!;
    button.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    pointer(button, "pointerdown", 0, 0);
    pointer([...document.querySelectorAll(".neo-list > *")].find((item) => item.textContent === label)!, "pointerup", 0, 0);
  };
  const click = (id: string, times: number) => {
    for (let i = 0; i < times; i++) nextTool(document.getElementById(id)!);
  };
  /** 赤 (10〜50) と黒 (50〜90) を並べて塗り、赤をマスクの色にして `label` を選び、青に持ち替える */
  const paintPair = (label: string) => {
    chooseDraw("四角");
    stroke([50, 10], [90, 90]);
    swatch(5);
    stroke([10, 10], [50, 90]);
    chooseMask(label);
    swatch(8);
    chooseDraw("手書き");
  };

  it("マスクは指定した色を守り、逆マスクはその色だけに描く", () => {
    paintPair("マスク");
    stroke([15, 20], [120, 20]);
    expect([30, 70, 100].map((x) => pixel(x, 20))).toEqual([RED, BLUE, BLUE]);
    swatch(5);
    chooseMask("逆マスク");
    swatch(8);
    stroke([15, 30], [120, 30]);
    expect([30, 70, 100].map((x) => pixel(x, 30))).toEqual([BLUE, gray(0), gray(255)]);
  });

  it.each([
    ["鉛筆", "neo-tool0", 0], ["水彩", "neo-tool0", 1], ["エアブラシ", "neo-tool0", 2], ["ペン", "neo-tool0", 3],
    ["Ein", "neo-tool0", 4], ["モザイク", "neo-tool0", 5], ["覆い焼き", "neo-tool1", 1], ["焼き込み", "neo-tool1", 2],
    ["ぼかし", "neo-tool1", 3], ["消しゴム", "neo-tool3", 1], ["薄消し", "neo-tool3", 2], ["四角消し", "neo-tool3", 3],
  ])("%s の筆と図形は守った色を変えない", (_, id, clicks) => {
    paintPair("マスク");
    click(id, clicks);
    for (const draw of ["手書き", "四角"]) {
      chooseDraw(draw);
      stroke([12, 45], [30, 50], [48, 60], [70, 70]);
      for (let x = 10; x < 50; x++) for (let y = 30; y < 90; y += 3) expect(pixel(x, y)).toEqual(RED);
    }
  });

  it("薄く塗った同じ色も守り、透明な所は白とみなす", () => {
    swatch(5);
    chooseDraw("四角");
    setAlpha(125);
    stroke([10, 10], [50, 50]);
    const pale = pixel(20, 20);
    chooseMask("マスク");
    setAlpha(255);
    swatch(8);
    stroke([10, 10], [80, 30]);
    expect([20, 70].map((x) => pixel(x, 20))).toEqual([pale, BLUE]);
    swatch(2);
    chooseMask("マスク");
    swatch(1);
    stroke([10, 40], [80, 50]);
    expect([20, 70].map((x) => pixel(x, 45))).toEqual([gray(0), gray(255)]);
  });

  it("水彩は守った色を拾わない", () => {
    swatch(5);
    chooseDraw("四角");
    stroke([10, 10], [50, 90]);
    chooseMask("マスク");
    swatch(8);
    nextTool(document.getElementById("neo-tool0")!);
    stroke([20, 40], [80, 40]);
    // 赤が混ざれば、白と青 (128, 128, 255) の間より青の成分が下がる
    for (let x = 50; x < 80; x++) expect(pixel(x, 40)[2]).toBeGreaterThanOrEqual(254);
  });

  it("塗潰しと左右はマスクに従わない", () => {
    paintPair("マスク");
    chooseDraw("塗潰し");
    stroke([20, 20]);
    expect(pixel(40, 80)).toEqual(BLUE);
    click("neo-tool2", 2);
    stroke([10, 10], [90, 90]);
    expect([20, 80].map((x) => pixel(x, 20))).toEqual([gray(0), BLUE]);
  });

  it("守った色だけをなぞっても履歴は増えない", () => {
    paintPair("マスク");
    stroke([15, 20], [40, 20]);
    chooseDraw("四角");
    stroke([15, 20], [40, 40]);
    document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
    expect(pixel(20, 80)).toEqual(gray(255));
  });
});

describe("別の指と中断", () => {
  const fire = (type: string, pointerId: number, x: number, y: number) =>
    canvas().dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId }));
  const undo = () => document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();

  it.each(["手書き", "直線", "ベジェ"])("%s の途中で触れた別の指を無視する", (label) => {
    chooseDraw(label);
    fire("pointerdown", 1, 20, 20);
    fire("pointermove", 1, 40, 20);
    fire("pointerdown", 2, 200, 200);
    fire("pointermove", 2, 240, 200);
    fire("pointerup", 2, 240, 200);
    fire("pointermove", 1, 60, 20);
    fire("pointerup", 1, 60, 20);
    if (label === "ベジェ") for (let i = 0; i < 2; i++) stroke([40, 20]);
    expect(pixel(50, 20)).toEqual(gray(0));
    expect(pixel(220, 200)).toEqual(gray(255));
    undo();
    expect(pixel(30, 20)).toEqual(gray(255));
  });

  it("中断されたら、そこまでの線を確定して伸ばさない", () => {
    fire("pointerdown", 1, 20, 20);
    fire("pointermove", 1, 40, 20);
    fire("pointercancel", 1, 0, 0);
    fire("pointermove", 1, 80, 20);
    expect(pixel(30, 20)).toEqual(gray(0));
    expect(pixel(60, 20)).toEqual(gray(255));
    undo();
    expect(pixel(30, 20)).toEqual(gray(255));
  });
});

describe("右ボタンで色を拾う", () => {
  const fire = (type: string, x: number, y: number, button = 2) =>
    canvas().dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, button }));
  const rgb = () => [...document.querySelectorAll(".neo-slider-bar")].slice(0, 3).map((bar) => bar.textContent);
  const tip = (n: number) => document.querySelector<HTMLElement>(`#neo-palette .neo-color-tip:nth-child(${n})`)!;

  it("見えている色を現在の色にし、動かすと変わり、絵とパレットと履歴は変えない", () => {
    tip(5).click();
    chooseDraw("四角");
    setAlpha(125);
    stroke([20, 20], [60, 60]);
    tip(8).click();
    const color = tip(8).style.backgroundColor;
    chooseDraw("手書き");
    fire("pointerdown", 30, 30);
    expect(rgb()).toEqual(["R253", "G204", "B204"]);
    fire("pointermove", 100, 100);
    expect(rgb()).toEqual(["R255", "G255", "B255"]);
    fire("pointermove", -5, 100);
    fire("pointermove", 40, 40);
    fire("pointerup", 40, 40);
    fire("pointermove", 100, 100);
    expect(rgb()).toEqual(["R253", "G204", "B204"]);
    expect(pixel(30, 30)).toEqual([253, 204, 204]);
    expect(tip(8).style.backgroundColor).toBe(color);
    expect(canvas().dispatchEvent(new MouseEvent("contextmenu", { cancelable: true }))).toBe(false);
    document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
    expect(pixel(30, 30)).toEqual(gray(255));
  });

  it("中ボタンでは描かない", () => {
    fire("pointerdown", 30, 30, 1);
    fire("pointerup", 30, 30, 1);
    expect(pixel(30, 30)).toEqual(gray(255));
  });
});

describe("キャンバスの外から囲む", () => {
  const container = () => document.getElementById("neo-container")!;
  const pick = (id: string, times: number) => {
    for (let i = 0; i < times; i++) nextTool(document.getElementById(id)!);
  };
  /** 背景を押して始める。その後の動きは、捕まえたキャンバスに届く */
  const dragFromOutside = (from: [number, number], to: [number, number]) => {
    pointer(container(), "pointerdown", ...from);
    pointer(canvas(), "pointermove", ...to);
    pointer(canvas(), "pointerup", ...to);
  };
  const undo = () => document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(4)")!.click();
  const corners = () => [pixel(0, 0), pixel(299, 0), pixel(0, 299), pixel(299, 299)];

  it("四角で塗ると四隅まで届き、四角消しで四隅まで消え、1 回で取り消せる", () => {
    chooseDraw("四角");
    dragFromOutside([-20, -15], [330, 320]);
    expect(corners()).toEqual(Array(4).fill(gray(0)));
    pick("neo-tool3", 3);
    dragFromOutside([330, 320], [-20, -15]);
    expect(corners()).toEqual(Array(4).fill(gray(255)));
    undo();
    expect(corners()).toEqual(Array(4).fill(gray(0)));
  });

  it("左右反転は外から囲め、塗潰しでは外を押しても反転しない", () => {
    stroke([0, 5], [10, 5]);
    pick("neo-tool2", 2);
    dragFromOutside([-20, -20], [320, 320]);
    expect([pixel(0, 5), pixel(299, 5)]).toEqual([gray(255), gray(0)]);
    chooseDraw("塗潰し");
    dragFromOutside([-20, -20], [320, 320]);
    expect([pixel(0, 5), pixel(299, 5)]).toEqual([gray(255), gray(0)]);
  });

  it("上端のバーの塗潰しと、線を引くツールでは、外を押しても描かない", () => {
    dragFromOutside([-20, 50], [100, 50]);
    chooseDraw("四角");
    [...document.querySelectorAll<HTMLButtonElement>("#neo-topbar button")].find((button) => button.textContent === "塗潰し")!.click();
    dragFromOutside([-20, -20], [100, 100]);
    expect([pixel(0, 50), pixel(50, 50)]).toEqual([gray(255), gray(255)]);
  });

  it("右ボタンでは囲まない", () => {
    chooseDraw("四角");
    container().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: -20, clientY: -20, pointerId: 1, button: 2 }));
    pointer(canvas(), "pointermove", 100, 100);
    pointer(canvas(), "pointerup", 100, 100);
    expect(pixel(50, 50)).toEqual(gray(255));
  });

  it("指で囲み始めるときだけ、ページのスクロールを止める", () => {
    const touch = (target: HTMLElement) => {
      const event = new Event("touchstart", { bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(touch(container())).toBe(false);
    chooseDraw("四角");
    expect(touch(container())).toBe(true);
    expect(touch(document.getElementById("neo-toolbar")!)).toBe(false);
  });

  it("反転で囲んだ後でも、四角にテクスチャが付く", () => {
    pick("neo-tool2", 2);
    stroke([10, 10], [20, 20]);
    document.getElementById("neo-tool0")!.click();
    chooseDraw("四角");
    document.getElementById("neo-color")!.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, button: 2 }));
    [...document.querySelectorAll<HTMLButtonElement>(".neo-color-menu button")].find((item) => item.textContent === "テクスチャ")!.click();
    [...document.querySelectorAll<HTMLButtonElement>(".neo-texture-option")].find((item) => item.textContent?.trim() === "縦縞")!.click();
    stroke([100, 100], [108, 101]);
    expect(Array.from({ length: 8 }, (_, x) => pixel(100 + x, 100)[0])).toEqual([0, 0, 255, 255, 0, 0, 255, 255]);
  });
});
