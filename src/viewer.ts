import { emptyRect, TRANSPARENT_PIXEL, type Brush, type Rect } from "./brush";
import { canvasSize } from "./container";
import { language, messages } from "./i18n";
import type { Layer } from "./layer";
import { decompressPatch, writePatch, type SavedLayers, type Step } from "./npch";
import { beginStroke } from "./stroke";
import { createSurface } from "./surface";

/** 速い順の、1 秒に進む線の点の数 */
const SPEEDS: readonly number[] = [Infinity, 1500, 400, 100];
const FASTEST = 0;
const NORMAL = 2;
const SLOW = 3;
/** 線以外の操作 1 回を、線の何点分の間を置いて見せるか */
const PAINT_COST = 40;
/** 最速のとき、1 フレームで続けて描く時間（ミリ秒） */
const FRAME_BUDGET = 12;
/** 操作の行が収まる最小の幅 */
const MIN_WIDTH = 300;

/** シークバーの目盛りの数 */
const SEEK_STEPS = 1000;
/** シークバーで移る間に、途中の絵を見せる間隔（ミリ秒） */
const SEEK_PREVIEW_INTERVAL = 200;
/** シークバーで移る間に、1 フレームで続けて描く時間（ミリ秒） */
const SEEK_BUDGET = 40;
/** 途中の状態を覚える数と、その画素の合計（バイト）の上限 */
const MAX_CHECKPOINTS = 20;
const CHECKPOINT_BYTES = 1 << 26;

/** 再生の途中の状態。`count` は終えた手順の数。 */
interface Checkpoint {
  position: number;
  count: number;
  order: number[];
  layers: [number, Layer, Uint8ClampedArray | undefined][];
}

/** 手順 1 つを、線の何点分と数えるか */
const costOf = (step: Step) => (step.type === "stroke" ? step.points.length / 2 : step.type === "layers" ? 0 : PAINT_COST);

/** 起動対象を再生画面に置き換え、`file` の手順を再生する。 */
export function createViewer(applet: HTMLElement, config: Record<string, string>, file: Promise<SavedLayers>): void {
  const { width, height } = canvasSize(config);
  const neo = document.createElement("div");
  neo.id = "NEO";
  neo.className = "NEO neo-viewer-host";
  neo.lang = language();
  neo.style.width = `${Math.max(MIN_WIDTH, width)}px`;
  const container = document.createElement("div");
  container.id = "neo-container";
  container.className = "neo-viewer";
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

  const play = (saved: SavedLayers, steps: readonly Step[]) => {
    const finalOrder = saved.layers.map(({ pixels, ...layer }) => {
      surface.setPixels(layer, pixels);
      return layer;
    });
    const total = steps.reduce((sum, step) => sum + costOf(step), 0);
    const layerCount = new Set(steps.flatMap((step) => (step.type === "layers" ? step.layers.map(([id]) => id) : []))).size;
    const checkpointInterval = total / Math.min(MAX_CHECKPOINTS, Math.floor(CHECKPOINT_BYTES / (width * height * 4 * Math.max(1, layerCount))));
    /** 戻るときに描き直しを始める所。前から順に並ぶ。 */
    const checkpoints: Checkpoint[] = [];

    const requested = Number(config["speed"]);
    let speed = requested < 0 ? FASTEST : requested >= 10 ? SLOW : NORMAL;
    let playing = false;
    // 描き直しを始めるたびに増やし、前の再生を終わらせる
    let run = 0;
    let finished = false;
    /** 進めた量。`costOf` の合計で、`total` まで進む。 */
    let position = 0;
    /** 終えた手順の数 */
    let count = 0;
    /** シークバーで移る先。着くまでは待たずに描き、表示もまとめる。 */
    let target: number | undefined;
    let dirty = emptyRect();
    /** 移る間に、最後に絵を見せた時刻 */
    let previewed = 0;
    /** シークバーを動かしている間 */
    let holding = false;
    /** 待つ理由が変わったときに呼ぶ */
    let wake = () => {};

    const progress = document.createElement("span");
    const seekBar = document.createElement("input");
    seekBar.type = "range";
    seekBar.className = "neo-viewer-seek";
    seekBar.max = String(SEEK_STEPS);
    seekBar.title = messages().seek;
    seekBar.setAttribute("aria-label", messages().seek);
    const seekBox = document.createElement("div");
    seekBox.className = "neo-viewer-progress";
    seekBox.append(seekBar, progress);
    /** 進んだ分の塗りを、つまみの位置に合わせる */
    const fillSeekBar = () => seekBox.style.setProperty("--neo-seek", String(Number(seekBar.value) / SEEK_STEPS));

    const setPlaying = (value: boolean) => {
      playing = value;
      toggle.textContent = value ? messages().stop : messages().play;
      if (value) wake();
    };
    const showProgress = () => {
      progress.textContent = `${count}/${steps.length}`;
      seekBar.setAttribute("aria-valuetext", progress.textContent);
      if (!holding) seekBar.value = String(total ? (Math.max(position, target ?? 0) / total) * SEEK_STEPS : SEEK_STEPS);
      fillSeekBar();
    };
    const show = (area: Rect) => {
      if (target === undefined) return surface.show(area);
      dirty.left = Math.min(dirty.left, area.left);
      dirty.top = Math.min(dirty.top, area.top);
      dirty.right = Math.max(dirty.right, area.right);
      dirty.bottom = Math.max(dirty.bottom, area.bottom);
    };
    const flush = () => {
      surface.show(dirty);
      dirty = emptyRect();
    };
    const everything = { left: 0, top: 0, right: width, bottom: height };

    const finish = () => {
      run++;
      wake();
      finished = true;
      target = undefined;
      dirty = emptyRect();
      order = finalOrder;
      surface.showAll();
      position = total;
      count = steps.length;
      setPlaying(false);
      showProgress();
    };

    // 今のフレームで進める点の残りと、続けて描くのをやめる時刻
    let credit = 0;
    let deadline = 0;
    /** `cost` 点分を進めてよくなるまで待つ。その間に再生が終わらされたら false を返す。 */
    const turn = async (cost: number, current: number) => {
      while (run === current) {
        const seeking = target !== undefined && position + cost <= target;
        if (target !== undefined && !seeking) {
          target = undefined;
          credit = 0;
          flush();
          showProgress();
        }
        const paused = !seeking && (!playing || holding);
        if (!paused && (seeking || speed === FASTEST ? performance.now() < deadline : credit > 0)) {
          if (!seeking) credit = speed === FASTEST ? 0 : credit - cost;
          position += cost;
          return true;
        }
        showProgress();
        if (paused) {
          await new Promise<void>((resolve) => (wake = resolve));
          continue;
        }
        const before = performance.now();
        // 移るのに時間がかかるときは、途中の絵を見せる
        if (seeking && before - previewed > SEEK_PREVIEW_INTERVAL) {
          flush();
          previewed = before;
        }
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const now = performance.now();
        deadline = now + (seeking ? SEEK_BUDGET : FRAME_BUDGET);
        if (speed !== FASTEST && !seeking) credit += (SPEEDS[speed]! * Math.min(100, now - before)) / 1000;
      }
      return false;
    };

    const strokeStep = async (step: Extract<Step, { type: "stroke" }>, current: number) => {
      const { brush } = beginStroke(step, surface.pixelsOf(layerOf(step.layer)), width);
      const { points } = step;
      const paint = (draw: (target: Brush, area: Rect) => void) => {
        const area = emptyRect();
        draw(brush, area);
        show(area);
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
          show(everything);
          return true;
        case "clear":
          if (!(await turn(PAINT_COST, current))) return false;
          for (const layer of order) new Uint32Array(surface.pixelsOf(layer).buffer).fill(TRANSPARENT_PIXEL);
          show(everything);
          return true;
        case "paint": {
          const pixels = await Promise.all(step.patches.map(decompressPatch));
          if (!(await turn(PAINT_COST, current))) return false;
          step.patches.forEach((patch, i) => {
            writePatch(surface.pixelsOf(layerOf(patch.layer)), width, patch, pixels[i]!);
            show(patch);
          });
          return true;
        }
      }
    };

    /** 次の手順へ移る前に、間隔が空いていれば今の状態を覚える */
    const saveCheckpoint = () => {
      if (position < (checkpoints[checkpoints.length - 1]?.position ?? 0) + checkpointInterval) return;
      const ids = new Map([...layers].map(([id, layer]) => [layer, id]));
      checkpoints.push({
        position,
        count,
        order: order.map((layer) => ids.get(layer)!),
        layers: [...layers].map(([id, layer]) => [id, { ...layer }, surface.existing(layer)?.slice()]),
      });
    };

    /** `from`（無ければ白紙）から描き直す。`to` があれば、そこまでは待たずに進む。 */
    const start = async (from?: Checkpoint, to?: number) => {
      const current = ++run;
      wake();
      finished = false;
      layers = new Map();
      for (const [id, layer, pixels] of from?.layers ?? []) {
        const restored = { ...layer };
        layers.set(id, restored);
        if (pixels) surface.setPixels(restored, pixels.slice());
      }
      order = from?.order.map(layerOf) ?? [];
      position = from?.position ?? 0;
      count = from?.count ?? 0;
      credit = 0;
      target = to;
      dirty = emptyRect();
      show(everything);
      showProgress();
      try {
        while (count < steps.length) {
          saveCheckpoint();
          if (!(await apply(steps[count]!, current)) || run !== current) return;
          count++;
        }
      } catch {
        // 描けない手順があれば、残りは飛ばして完成した絵を見せる
      }
      if (run === current) finish();
    };
    const restart = () => {
      void start();
      setPlaying(true);
    };

    const seek = (to: number) => {
      if (to >= total) return finish();
      if (target === undefined) previewed = performance.now();
      const from = checkpoints.filter((checkpoint) => checkpoint.position <= to).pop();
      if (finished || to < position || (from && from.position > position)) {
        void start(from, to || undefined);
      } else {
        target = to;
        wake();
      }
    };
    let resume = false;
    const release = () => {
      if (!holding) return;
      holding = false;
      if (!finished) setPlaying(resume);
      wake();
    };
    seekBar.addEventListener("input", () => {
      if (!holding) resume = playing;
      holding = true;
      fillSeekBar();
      seek(Math.round((Number(seekBar.value) / SEEK_STEPS) * total));
    });
    seekBar.addEventListener("change", release);
    seekBar.addEventListener("pointercancel", release);

    const toggle = createButton(messages().stop, () => {
      if (finished) restart();
      else setPlaying(!playing);
    });
    const select = document.createElement("select");
    select.title = messages().speed;
    for (const label of messages().speeds) {
      const option = document.createElement("option");
      option.textContent = label;
      select.append(option);
    }
    select.selectedIndex = speed;
    select.addEventListener("change", () => {
      speed = select.selectedIndex;
    });
    bar.replaceChildren(toggle, createButton(messages().toStart, restart), createButton(messages().toEnd, finish), select, seekBox);
    restart();
  };

  bar.textContent = messages().loading;
  file.then((saved) => {
    if (!saved.animation) throw new Error("npch: no steps");
    play(saved, saved.animation);
  }).catch(() => {
    bar.textContent = messages().playFailed;
  });
}
