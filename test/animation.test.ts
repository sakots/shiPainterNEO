import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";
import { decodeNpch, encodeNpch, type SavedLayers, type Step } from "../src/npch";
import { navigation } from "../src/upload";
import { nextTool } from "./next-tool";

const WIDTH = 40;
const HEIGHT = 20;

/** キャンバスに表示した画像の履歴 */
let frames: Uint8ClampedArray[];
let fetchMock: ReturnType<typeof vi.fn>;
let posted: Uint8Array | null;

const last = <T>(list: T[], from = 1) => list[list.length - from]!;
const canvas = () => document.querySelector<HTMLCanvasElement>("#neo-canvas")!;
const button = (label: string) =>
  [...document.querySelectorAll<HTMLButtonElement>("#neo-container button")].find((b) => b.textContent === label)!;
const pixel = (x: number, y: number) => Array.from(last(frames).slice((y * WIDTH + x) * 4, (y * WIDTH + x) * 4 + 3));

const boot = async (params: Record<string, string> = {}, file?: Uint8Array) => {
  if (file) fetchMock.mockResolvedValueOnce(new Response(file as BodyInit));
  const started = vi.fn();
  window.paintBBSCallback = (value) => (value === "start" ? started() : undefined);
  Neo.params = {
    paintbbs: {
      image_width: `${WIDTH}`, image_height: `${HEIGHT}`, url_save: "save.cgi",
      thumbnail_type: "animation", neo_send_with_formdata: "true", ...(file ? { pch_file: "1.npch" } : {}), ...params,
    },
  };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  await vi.waitFor(() => expect(started).toHaveBeenCalled());
  canvas().getBoundingClientRect = () => new DOMRect(0, 0, WIDTH, HEIGHT);
};
const pointer = (type: string, x: number, y: number) =>
  canvas().dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1 }));
const drag = (...points: [number, number][]) => {
  pointer("pointerdown", ...points[0]!);
  for (const point of points.slice(1)) pointer("pointermove", ...point);
  pointer("pointerup", ...last(points));
};
const post = async () => {
  vi.mocked(navigation.go).mockClear();
  // 本来は投稿するとページを移るので、押せないままになっている
  button("投稿").disabled = false;
  button("投稿").click();
  await vi.waitFor(() => expect(navigation.go).toHaveBeenCalled());
  return posted!;
};
const stepsOf = async (file: Uint8Array) => (await decodeNpch(file, WIDTH, HEIGHT)).animation;
const strokes = (steps: Step[] | undefined) => steps!.filter((step) => step.type === "stroke").map((step) => step.points);
const chooseDraw = (label: string) => {
  const draw = document.querySelector("#neo-draw")!;
  draw.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 }));
  const target = [...document.querySelectorAll(".neo-list > *")].find((element) => element.textContent === label)!;
  target.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1 }));
};
const view = async (file: Uint8Array | null, params: Record<string, string> = {}) => {
  frames = [];
  fetchMock.mockResolvedValueOnce(file ? new Response(file as BodyInit) : new Response("", { status: 404 }));
  Neo.params = { pch: { image_width: `${WIDTH}`, image_height: `${HEIGHT}`, pch_file: "1.npch", speed: "-1", ...params } };
  document.body.innerHTML = '<div class="neo-applet-pch"></div>';
  expect(Neo.init()).toBe(true);
  Neo.start();
};
const finished = () => vi.waitFor(() => expect(button("再生")).toBeTruthy());

beforeEach(() => {
  frames = [];
  posted = null;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    return (this.id === "neo-canvas" ? { putImageData: (image: ImageData) => frames.push(image.data.slice()) } : {
      drawImage() {},
      putImageData() {},
      getImageData: () => new ImageData(new Uint8ClampedArray(WIDTH * HEIGHT * 4).fill(255), WIDTH, HEIGHT),
    }) as unknown as CanvasRenderingContext2D;
  });
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback) => callback(new Blob(["png"])));
  vi.spyOn(HTMLImageElement.prototype, "decode").mockResolvedValue(undefined);
  vi.spyOn(navigation, "go").mockImplementation(() => {});
  fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const pch = (init.body as FormData).get("pch") as Blob | null;
    posted = pch && new Uint8Array(await pch.arrayBuffer());
    return new Response("ok");
  });
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("confirm", vi.fn(() => true));
  vi.stubGlobal("alert", vi.fn());
});
afterEach(() => {
  delete window.paintBBSCallback;
  Neo.params = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("手順の記録", () => {
  it("トーンを付けた線を取り消せ、保存して開き直しても同じ画素で再生する", async () => {
    await boot();
    document.querySelector("#neo-color")!.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, button: 2 }));
    [...document.querySelectorAll<HTMLButtonElement>(".neo-color-menu button")].find((item) => item.textContent === "テクスチャ")!.click();
    [...document.querySelectorAll<HTMLButtonElement>("#neo-texture-window .neo-texture-option")].find((item) => item.textContent?.trim() === "50%")!.click();
    drag([0, 0], [16, 0]);
    const painted = last(frames).slice();
    const line = Array.from({ length: 16 }, (_, x) => pixel(x, 0)[0]);
    expect(line).toContain(0);
    expect(line).toContain(255);
    button("戻る").click();
    expect(last(frames).every((value) => value === 255)).toBe(true);
    button("進む").click();
    const file = await post();
    await boot({}, file);
    expect(last(frames)).toEqual(painted);
    button("戻る").click();
    expect(last(frames).every((value) => value === 255)).toBe(true);
    await view(file);
    await finished();
    expect(last(frames)).toEqual(painted);
  });

  it("描いた順に記録し、取り消した線は残さず、やり直した線は残す", async () => {
    await boot();
    drag([1, 1], [9, 1]);
    drag([1, 3], [9, 3]);
    drag([1, 5], [9, 5]);
    button("戻る").click();
    button("戻る").click();
    button("進む").click();
    expect(strokes(await stepsOf(await post()))).toEqual([[1, 1, 9, 1], [1, 3, 9, 3]]);
    // 投稿した後にやり直しても、記録から消えていない
    button("進む").click();
    expect(strokes(await stepsOf(await post()))).toEqual([[1, 1, 9, 1], [1, 3, 9, 3], [1, 5, 9, 5]]);
    button("戻る").click();
    drag([1, 7], [9, 7]);
    expect(strokes(await stepsOf(await post()))).toEqual([[1, 1, 9, 1], [1, 3, 9, 3], [1, 7, 9, 7]]);
  });

  it("続きから描くと、前の手順の後に続く", async () => {
    await boot();
    drag([1, 1], [9, 1]);
    const first = await post();
    await boot({}, first);
    drag([1, 3], [9, 3]);
    const file = await post();
    expect(strokes(await stepsOf(file))).toEqual([[1, 1, 9, 1], [1, 3, 9, 3]]);
    await view(file);
    await finished();
    expect(pixel(5, 1)).toEqual([0, 0, 0]);
    expect(pixel(5, 3)).toEqual([0, 0, 0]);
  });

  it("neo_record_steps が false なら、レイヤーだけを収める", async () => {
    await boot({ neo_record_steps: "false" });
    drag([1, 1], [9, 1]);
    const file = await decodeNpch(await post(), WIDTH, HEIGHT);
    expect(file.animation).toBeUndefined();
    expect(file.layers).toHaveLength(2);
  });

  it("手順だけが上限を超えるなら、確認して手順を除く", async () => {
    await boot();
    drag(...Array.from({ length: 600 }, (_, i): [number, number] => [(i * 17) % 40, (i * i * 7) % 20]));
    const full = await post();
    const { animation, ...layers } = await decodeNpch(full, WIDTH, HEIGHT);
    const small = await encodeNpch(layers, WIDTH, HEIGHT);
    expect(small.length).toBeLessThan(full.length);
    Neo.config["neo_max_pch"] = String((small.length + 100) / 1024 / 1024);
    vi.mocked(window.confirm).mockClear();
    expect(await stepsOf(await post())).toBeUndefined();
    expect(vi.mocked(window.confirm).mock.calls[1]![0]).toContain("動画を保存できません");
  });
});

describe("再開した絵の取り消し", () => {
  const color = (n: number) => document.querySelector<HTMLElement>(`#neo-palette .neo-color-tip:nth-child(${n})`)!.click();
  const row = () => document.querySelector<HTMLElement>("#neo-layer")!;
  const menu = (label: string) => {
    document.querySelector<HTMLElement>(".neo-layer-menu")!.click();
    [...document.querySelectorAll<HTMLElement>(".neo-menu-item")].find((e) => e.textContent === label)!.click();
  };
  const names = () => [...document.querySelectorAll(".neo-layer-name")].map((e) => e.textContent);
  /** 今の絵から「戻る」を `count` 回押し、そのつどの絵を返す */
  const undoAll = (count: number) => Array.from({ length: count }, () => (button("戻る").click(), last(frames)));

  it("前回の線を取り消して投稿すると、手順からも消える", async () => {
    await boot();
    drag([1, 1], [9, 1]);
    drag([1, 3], [9, 3]);
    await boot({}, await post());
    button("戻る").click();
    expect(pixel(5, 3)).toEqual([255, 255, 255]);
    expect(pixel(5, 1)).toEqual([0, 0, 0]);
    expect(strokes(await stepsOf(await post()))).toEqual([[1, 1, 9, 1]]);
    button("進む").click();
    expect(pixel(5, 3)).toEqual([0, 0, 0]);
    expect(strokes(await stepsOf(await post()))).toEqual([[1, 1, 9, 1], [1, 3, 9, 3]]);
  });

  it("描き足した線、前回の操作の順に戻り、逆の順にやり直せる", async () => {
    await boot();
    const states = [last(frames)];
    const step = (action: () => void) => {
      action();
      states.push(last(frames));
    };
    color(5);
    step(() => drag([2, 2], [30, 9], [12, 15]));
    chooseDraw("四角");
    color(8);
    step(() => drag([5, 5], [25, 12]));
    step(() => row().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true })));
    row().click();
    row().click();
    step(() => drag([0, 0], [10, 10]));
    const file = await post();
    await boot({}, file);
    expect(last(frames)).toEqual(states[4]);
    states.push((drag([1, 18], [38, 18]), last(frames)));
    expect(undoAll(5)).toEqual([...states].reverse().slice(1));
    button("戻る").click();
    expect(last(frames)).toEqual(states[0]);
    for (const state of states.slice(1)) {
      button("進む").click();
      expect(last(frames)).toEqual(state);
    }
  });

  it("全消しとレイヤーの並びも戻る", async () => {
    await boot();
    drag([1, 1], [9, 1]);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const index = [...document.querySelectorAll(".neo-layer-item")].indexOf(this);
      return index < 0 ? new DOMRect(0, 0, WIDTH, HEIGHT) : new DOMRect(0, index * 20, 100, 20);
    });
    row().click();
    const [top] = document.querySelectorAll(".neo-layer-name");
    for (const [type, y] of [["pointerdown", 5], ["pointermove", 25], ["pointerup", 25]] as const) {
      top!.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: 5, clientY: y, pointerId: 1 }));
    }
    [...document.querySelectorAll<HTMLElement>(".neo-layer-drop .neo-menu-item")].find((e) => e.textContent === "移動")!.click();
    expect(names()).toEqual(["レイヤー0", "レイヤー1"]);
    for (let i = 0; i < 4; i++) nextTool(document.querySelector<HTMLElement>("#neo-tool3")!);
    pointer("pointerdown", 1, 1);
    pointer("pointerup", 1, 1);
    expect(pixel(5, 1)).toEqual([255, 255, 255]);
    await boot({}, await post());
    // レイヤーウインドウを開く前でも、並びを戻せる
    button("戻る").click();
    expect(pixel(5, 1)).toEqual([0, 0, 0]);
    button("戻る").click();
    row().click();
    expect(names()).toEqual(["レイヤー1", "レイヤー0"]);
    button("進む").click();
    expect(names()).toEqual(["レイヤー0", "レイヤー1"]);
  });

  it("可視レイヤーの結合は、絵とレイヤーの状態が 1 回で戻る", async () => {
    await boot();
    color(5);
    drag([1, 1], [30, 1]);
    row().click();
    row().click();
    drag([1, 1], [9, 1]);
    const [bar] = document.querySelectorAll<HTMLElement>(".neo-layer-alpha");
    bar!.getBoundingClientRect = () => new DOMRect(0, 0, 100, 10);
    for (const type of ["pointerdown", "pointerup"]) bar!.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: 50, pointerId: 1 }));
    const before = last(frames);
    menu("可視レイヤーの結合");
    const file = await post();
    const alphas = (saved: SavedLayers) => saved.layers.map((layer) => layer.alpha);
    expect(alphas(await decodeNpch(file, WIDTH, HEIGHT))).toEqual([255, 255]);
    await boot({}, file);
    button("戻る").click();
    expect(last(frames)).toEqual(before);
    expect(alphas(await decodeNpch(await post(), WIDTH, HEIGHT))).toEqual([255, 127]);
  });

  it("レイヤーの追加より前と、始めたときの絵は取り消せない", async () => {
    await boot();
    drag([1, 1], [9, 1]);
    row().click();
    menu("新規レイヤー");
    drag([1, 3], [9, 3]);
    await boot({}, await post());
    undoAll(3);
    expect(pixel(5, 3)).toEqual([255, 255, 255]);
    expect(pixel(5, 1)).toEqual([0, 0, 0]);

    // 手順の無い絵から始めても同じ
    await boot({ neo_record_steps: "false" });
    drag([1, 1], [9, 1]);
    await boot({}, await post());
    drag([1, 3], [9, 3]);
    await boot({}, await post());
    undoAll(3);
    expect(pixel(5, 3)).toEqual([255, 255, 255]);
    expect(pixel(5, 1)).toEqual([0, 0, 0]);
  });

  it("取り消せる回数は、起動パラメータに従う", async () => {
    await boot();
    for (let y = 1; y <= 9; y++) drag([1, y], [9, y]);
    await boot({ undo: "5", undo_in_mg: "1" }, await post());
    undoAll(9);
    expect([5, 6].map((y) => pixel(5, y)[0])).toEqual([0, 255]);
  });

  it("描き直した絵が保存したレイヤーと違えば、取り消さずにそのまま始める", async () => {
    await boot();
    drag([1, 1], [9, 1]);
    const saved = await decodeNpch(await post(), WIDTH, HEIGHT);
    saved.layers[0]!.pixels.set([1, 2, 3, 255], (10 * WIDTH + 10) * 4);
    await boot({}, await encodeNpch(saved, WIDTH, HEIGHT));
    button("戻る").click();
    expect(pixel(5, 1)).toEqual([0, 0, 0]);
    expect(pixel(10, 10)).toEqual([1, 2, 3]);
    expect(window.alert).not.toHaveBeenCalled();
  });
});

describe("再生", () => {
  it("線・図形・レイヤーの操作を重ねた絵を、手順だけから同じ絵に描き直す", async () => {
    await boot();
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(5)")!.click();
    drag([2, 2], [30, 9], [12, 15]);
    chooseDraw("四角");
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(8)")!.click();
    drag([5, 5], [25, 12]);
    // 上のレイヤーに直線を引いてから、非表示にして戻す
    const row = document.querySelector<HTMLElement>("#neo-layer")!;
    row.click();
    row.click();
    chooseDraw("直線");
    drag([0, 0], [39, 19]);
    row.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true }));
    row.click();
    chooseDraw("手書き");
    drag([1, 18], [38, 18]);
    row.click();
    row.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true }));
    const drawn = last(frames);
    const file = await post();

    await view(file);
    await finished();
    expect(last(frames)).toEqual(drawn);
    // 最後に置き換えるレイヤーに頼らず、手順だけで同じ絵になっている
    expect(last(frames, 2)).toEqual(drawn);
    expect(frames.length).toBeGreaterThan(6);
  });

  it("image_canvas から始めた絵は、最初の絵から再生する", async () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockImplementation(function (this: HTMLCanvasElement) {
      return (this.id === "neo-canvas" ? { putImageData: (image: ImageData) => frames.push(image.data.slice()) } : {
        drawImage() {},
        getImageData: () => {
          const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
          data.set([255, 0, 0, 255]);
          return new ImageData(data, WIDTH, HEIGHT);
        },
      }) as unknown as CanvasRenderingContext2D;
    });
    await boot({ image_canvas: "1.png" });
    drag([5, 5], [9, 5]);
    await view(await post());
    await finished();
    expect(Array.from(last(frames, 2).slice(0, 3))).toEqual([255, 0, 0]);
    expect(pixel(7, 5)).toEqual([0, 0, 0]);
  });

  it("止めた所から続け、最後へ進み、最初からやり直せる", async () => {
    await boot();
    drag([1, 1], ...Array.from({ length: 300 }, (_, i): [number, number] => [1 + (i % 2), 1 + (i % 18)]), [39, 19], [39, 10]);
    const file = await post();
    await view(file, { speed: "10" });
    await vi.waitFor(() => expect(button("停止")).toBeTruthy());
    await vi.waitFor(() => expect(frames.length).toBeGreaterThan(3));
    button("停止").click();
    const count = frames.length;
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(frames.length).toBe(count);
    button("再生").click();
    await vi.waitFor(() => expect(frames.length).toBeGreaterThan(count));
    button("最後へ").click();
    expect(pixel(39, 19)).toEqual([0, 0, 0]);
    button("最初から").click();
    expect(pixel(39, 19)).toEqual([255, 255, 255]);
    await vi.waitFor(() => expect(pixel(1, 1)).toEqual([0, 0, 0]));
    button("最後へ").click();
    const last = frames.length;
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(frames.length).toBe(last);
  });

  describe("シークバー", () => {
    const bar = () => document.querySelector<HTMLInputElement>("#neo-container input[type=range]")!;
    const move = (ratio: number) => {
      bar().value = String(Number(bar().max) * ratio);
      bar().dispatchEvent(new Event("input", { bubbles: true }));
    };
    const release = () => bar().dispatchEvent(new Event("change", { bubbles: true }));
    const black = (x: number, y: number) => pixel(x, y)[0] === 0;
    /** 点が 10 個ずつの横線を、y = 1, 3, 5, 7 に引く */
    const lines = async () => {
      await boot();
      for (const y of [1, 3, 5, 7]) drag(...Array.from({ length: 10 }, (_, i): [number, number] => [1 + i * 4, y]));
      return post();
    };

    it("終わった後に戻ると、その場面で止まり、続きから再生できる", async () => {
      await view(await lines());
      await finished();
      expect(bar().value).toBe(bar().max);
      const complete = last(frames);
      move(0.5);
      release();
      await vi.waitFor(() => expect(black(36, 5)).toBe(false));
      expect([black(36, 1), black(36, 3), black(1, 5)]).toEqual([true, true, false]);
      const count = frames.length;
      await new Promise((resolve) => setTimeout(resolve, 80));
      expect(frames.length).toBe(count);
      button("再生").click();
      await vi.waitFor(() => expect(last(frames)).toEqual(complete));
    });

    it("線の途中へも移れ、前後どちらから来ても同じ絵になる", async () => {
      await view(await lines());
      await finished();
      const seen = new Map<number, Uint8ClampedArray>();
      for (const ratio of [0.375, 0.875, 0.625, 0.125, 0.625, 0.375, 0.875, 0.125]) {
        const count = frames.length;
        move(ratio);
        release();
        await vi.waitFor(() => expect(frames.length).toBeGreaterThan(count));
        await new Promise((resolve) => setTimeout(resolve, 40));
        const frame = last(frames);
        expect(frame).toEqual(seen.get(ratio) ?? frame);
        seen.set(ratio, frame);
        const y = ratio * 8;
        expect([black(5, y), black(36, y)]).toEqual([true, false]);
      }
    });

    it("再生中は、動かしている間は止まり、放した所から続ける", async () => {
      await view(await lines(), { speed: "10" });
      await vi.waitFor(() => expect(button("停止")).toBeTruthy());
      move(0.5);
      await vi.waitFor(() => expect(black(36, 3)).toBe(true));
      const count = frames.length;
      await new Promise((resolve) => setTimeout(resolve, 80));
      expect(frames.length).toBe(count);
      release();
      expect(button("停止")).toBeTruthy();
      await vi.waitFor(() => expect(black(5, 5)).toBe(true));
      button("最後へ").click();
    });

    it("右の端で完成した絵、左の端で白紙になる", async () => {
      await view(await lines(), { speed: "10" });
      await vi.waitFor(() => expect(button("停止")).toBeTruthy());
      move(1);
      expect(black(36, 7)).toBe(true);
      // 端に触れても、放す前に戻せば再生を続ける
      move(0);
      expect(last(frames).every((value) => value === 255)).toBe(true);
      release();
      expect(button("停止")).toBeTruthy();
      await vi.waitFor(() => expect(black(1, 1)).toBe(true));
      button("最後へ").click();
    });

    it("レイヤーの操作と全消しをまたいで戻っても、同じ絵になる", async () => {
      await boot();
      drag([1, 1], [30, 1]);
      const row = document.querySelector<HTMLElement>("#neo-layer")!;
      row.click();
      row.click();
      drag([1, 3], [30, 3]);
      row.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true }));
      chooseDraw("四角");
      drag([5, 5], [25, 12]);
      row.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true }));
      drag([2, 14], [9, 18]);
      await view(await post());
      await finished();
      const settle = async (ratio: number) => {
        move(ratio);
        release();
        await new Promise((resolve) => setTimeout(resolve, 60));
        return last(frames);
      };
      const ratios = [0.01, 0.03, 0.4, 0.6, 0.99];
      const forward = [];
      for (const ratio of ratios) forward.push(await settle(ratio));
      const backward = [];
      for (const ratio of [...ratios].reverse()) backward.unshift(await settle(ratio));
      expect(backward).toEqual(forward);
      expect(new Set(forward.map((frame) => frame.join())).size).toBeGreaterThan(2);
    });
  });

  it("取得できない、壊れている、手順が無いファイルは、再生できないと表示する", async () => {
    await boot({ neo_record_steps: "false" });
    const layersOnly = await post();
    for (const file of [null, new Uint8Array([1, 2, 3]), layersOnly]) {
      await view(file);
      await vi.waitFor(() => expect(document.querySelector("#neo-container")!.textContent).toContain("動画を再生できません。"));
    }
  });
});

it("手順がおかしくても、レイヤーは復元する", async () => {
  await boot();
  drag([1, 1], [9, 1]);
  const saved = await decodeNpch(await post(), WIDTH, HEIGHT);
  const stroke = saved.animation!.find((step) => step.type === "stroke")!;
  for (const change of [
    { points: [1, 1, 1e9, 1] }, { points: [1] }, { points: [1, null] }, { tool: "constructor" as unknown as number }, { tool: 9 }, { size: 1e6 },
    { alpha: 256 }, { color: "red" }, { layer: 99 }, { draw: 9 }, { mask: {} }, { type: "unknown" },
  ]) {
    const broken = { ...saved, animation: [saved.animation![0]!, { ...stroke, ...change } as Step] } satisfies SavedLayers;
    const decoded = await decodeNpch(await encodeNpch(broken, WIDTH, HEIGHT), WIDTH, HEIGHT);
    expect(decoded.animation).toBeUndefined();
    expect(decoded.layers).toHaveLength(2);
  }
  const patch = { layer: 0, left: 0, top: 0, right: 41, bottom: 1, pixels: new Uint8Array() };
  const broken: SavedLayers = { ...saved, animation: [saved.animation![0]!, { type: "paint", patches: [patch] }] };
  expect((await decodeNpch(await encodeNpch(broken, WIDTH, HEIGHT), WIDTH, HEIGHT)).animation).toBeUndefined();
});

it("ツールを名前で記録した以前の動画は再生できず、レイヤーは復元する", async () => {
  await boot();
  drag([1, 1], [9, 1]);
  const saved = await decodeNpch(await post(), WIDTH, HEIGHT);
  expect(saved.animation!.find((step) => step.type === "stroke")).toMatchObject({ tool: 0 });
  const animation = saved.animation!.map((step) => (step.type === "stroke" ? { ...step, tool: "鉛筆" as unknown as number } : step));
  const file = await encodeNpch({ ...saved, animation }, WIDTH, HEIGHT);
  await boot({}, file);
  expect(pixel(5, 1)).toEqual([0, 0, 0]);
  await view(file);
  await vi.waitFor(() => expect(document.body.textContent).toContain("動画を再生できません。"));
});
