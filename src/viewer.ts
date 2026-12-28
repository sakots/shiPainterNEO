import { emptyRect, TRANSPARENT_PIXEL, type Brush, type Rect } from "./brush";
import { canvasSize } from "./container";
import type { Layer } from "./layer";
import { decompress, UNCHANGED, type Patch, type SavedLayers, type Step } from "./npch";
import { beginStroke } from "./stroke";
import { createSurface } from "./surface";

/** 速さの名前と、1 秒に進む線の点の数 */
const SPEEDS: readonly [string, number][] = [
  ["最速", Infinity],
  ["早い", 1500],
  ["普通", 400],
  ["遅い", 100],
];
const FASTEST = 0;
const NORMAL = 2;
const SLOW = 3;
/** 線以外の操作 1 回を、線の何点分の間を置いて見せるか */
const PAINT_COST = 40;
/** 最速のとき、1 フレームで続けて描く時間（ミリ秒） */
const FRAME_BUDGET = 12;
/** 操作の行が収まる最小の幅 */
const MIN_WIDTH = 300;

/** 起動対象を再生画面に置き換え、`file` の手順を再生する。 */
export function createViewer(applet: HTMLElement, config: Record<string, string>, file: Promise<SavedLayers>): void {
  const { width, height } = canvasSize(config);
  const neo = document.createElement("div");
  neo.id = "NEO";
  neo.className = "NEO";
  const container = document.createElement("div");
  container.id = "neo-container";
  container.className = "neo-viewer";
  container.style.width = `${Math.max(MIN_WIDTH, width)}px`;
  container.style.backgroundColor = config["window_color_bk"] ?? "#cfcfff";
  container.style.color = config["window_color_text"] ?? "#505078";
  const canvas = document.createElement("canvas");
  canvas.id = "neo-canvas";
  Object.assign(canvas, { width, height });
  const bar = document.createElement("div");
  bar.className = "neo-viewer-bar";
  container.append(canvas, bar);
  neo.append(container);
  applet.replaceWith(neo);

  // 番号ごとのレイヤーと、今の並び（下が先頭）
  let layers = new Map<number, Layer>();
  let order: Layer[] = [];
  const surface = createSurface(canvas, config["image_bkcolor"] ?? "#ffffff", () => order);
  surface.showAll();

  const createButton = (label: string, action: () => void) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", action);
    return button;
  };

  const layerOf = (id: number) => {
    let layer = layers.get(id);
    if (!layer) {
      layer = { name: "", alpha: 0, mode: "normal" };
      layers.set(id, layer);
    }
    return layer;
  };
  const applyPatch = (patch: Patch, pixels: Uint8Array<ArrayBuffer>) => {
    const { left, top, right, bottom } = patch;
    const source = new Uint32Array(pixels.buffer);
    const target = new Uint32Array(surface.pixelsOf(layerOf(patch.layer)).buffer);
    let i = 0;
    for (let y = top; y < bottom; y++) {
      for (let position = y * width + left; position < y * width + right; position++, i++) {
        if (source[i] !== UNCHANGED) target[position] = source[i]!;
      }
    }
    surface.show(patch);
  };

  const play = (saved: SavedLayers, steps: readonly Step[]) => {
    const finalOrder = saved.layers.map(({ pixels, ...layer }) => {
      surface.setPixels(layer, pixels);
      return layer;
    });
    const requested = Number(config["speed"]);
    let speed = requested < 0 ? FASTEST : requested >= 10 ? SLOW : NORMAL;
    let playing = false;
    // 最初からや最後へを押すたびに増やし、前の再生を終わらせる
    let run = 0;
    let finished = false;
    /** 一時停止をやめたときに呼ぶ */
    let wake = () => {};

    const progress = document.createElement("span");
    const setPlaying = (value: boolean) => {
      playing = value;
      toggle.textContent = value ? "停止" : "再生";
      if (value) wake();
    };
    const showProgress = (count: number) => {
      progress.textContent = `${count}/${steps.length}`;
    };

    const finish = () => {
      run++;
      wake();
      finished = true;
      order = finalOrder;
      surface.showAll();
      showProgress(steps.length);
      setPlaying(false);
    };

    // 今のフレームで進める点の残りと、最速のときに描くのをやめる時刻
    let credit = 0;
    let deadline = 0;
    /** `cost` 点分を進めてよくなるまで待つ。その間に再生が終わらされたら false を返す。 */
    const turn = async (cost: number, current: number) => {
      const ready = () => playing && (speed === FASTEST ? performance.now() < deadline : credit > 0);
      while (!ready()) {
        if (!playing) await new Promise<void>((resolve) => (wake = resolve));
        const before = performance.now();
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if (run !== current) return false;
        const now = performance.now();
        deadline = now + FRAME_BUDGET;
        if (speed !== FASTEST) credit += (SPEEDS[speed]![1] * Math.min(100, now - before)) / 1000;
      }
      if (speed === FASTEST) credit = 0;
      else credit -= cost;
      return run === current;
    };

    const strokeStep = async (step: Extract<Step, { type: "stroke" }>, current: number) => {
      const { brush } = beginStroke(step, surface.pixelsOf(layerOf(step.layer)), width);
      const { points } = step;
      const paint = (draw: (target: Brush, area: Rect) => void) => {
        const area = emptyRect();
        draw(brush, area);
        surface.show(area);
      };
      if (!(await turn(1, current))) return false;
      paint((target, area) => target.down(points[0]!, points[1]!, area));
      for (let i = 2; i < points.length; i += 2) {
        if (!(await turn(1, current))) return false;
        paint((target, area) => target.move(points[i - 2]!, points[i - 1]!, points[i]!, points[i + 1]!, area));
      }
      paint((target, area) => target.up(area));
      return true;
    };
    /** 手順を 1 つ進める。再生が終わらされたら false を返す。 */
    const apply = async (step: Step, current: number): Promise<boolean> => {
      switch (step.type) {
        case "stroke":
          return strokeStep(step, current);
        case "layers":
          order = step.layers.map(([id, alpha, mode]) => Object.assign(layerOf(id), { alpha, mode }));
          surface.showAll();
          return true;
        case "clear":
          if (!(await turn(PAINT_COST, current))) return false;
          for (const layer of order) new Uint32Array(surface.pixelsOf(layer).buffer).fill(TRANSPARENT_PIXEL);
          surface.showAll();
          return true;
        case "paint": {
          const pixels = await Promise.all(step.patches.map(async (patch) =>
            decompress(await patch.pixels, (patch.right - patch.left) * (patch.bottom - patch.top) * 4)));
          if (!(await turn(PAINT_COST, current))) return false;
          step.patches.forEach((patch, i) => applyPatch(patch, pixels[i]!));
          return true;
        }
      }
    };

    const start = async () => {
      const current = ++run;
      wake();
      finished = false;
      layers = new Map();
      order = [];
      credit = 0;
      surface.showAll();
      showProgress(0);
      setPlaying(true);
      try {
        for (const [index, step] of steps.entries()) {
          if (!(await apply(step, current)) || run !== current) return;
          showProgress(index + 1);
        }
      } catch {
        // 描けない手順があれば、残りは飛ばして完成した絵を見せる
      }
      if (run === current) finish();
    };

    const toggle = createButton("停止", () => {
      if (finished) void start();
      else setPlaying(!playing);
    });
    const select = document.createElement("select");
    select.title = "速さ";
    for (const [label] of SPEEDS) {
      const option = document.createElement("option");
      option.textContent = label;
      select.append(option);
    }
    select.selectedIndex = speed;
    select.addEventListener("change", () => {
      speed = select.selectedIndex;
    });
    bar.replaceChildren(toggle, createButton("最初から", () => void start()), createButton("最後へ", finish), select, progress);
    void start();
  };

  bar.textContent = "読み込み中…";
  file.then((saved) => {
    if (!saved.animation) throw new Error("npch: no steps");
    play(saved, saved.animation);
  }).catch(() => {
    bar.textContent = "動画を再生できません。";
  });
}
