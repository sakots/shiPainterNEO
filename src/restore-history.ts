import { cutPixels, emptyRect, TRANSPARENT_PIXEL, type Rect } from "./brush";
import type { BlendMode } from "./layer-property";
import { decompressPatch, writePatch, type SavedLayers, type Step } from "./npch";
import { beginStroke } from "./stroke";

/** 並びの中の 1 枚のレイヤー。`layer` は今のレイヤーの番号（下が 0）で、`mode` が無ければ合成方法は変えない。 */
export interface LayerState {
  layer: number;
  alpha: number;
  mode?: BlendMode;
}

/** 手順から作った、取り消せる 1 回の操作 */
export interface RestoredOperation {
  /** 取り消したら外す手順の番号。レイヤーの状態だけを変えた操作には無い。 */
  step?: number;
  changes: { layer: number; rect: Rect; before: Uint8ClampedArray; after: Uint8ClampedArray }[];
  /** 操作の前後のレイヤーの並び */
  states?: { before: LayerState[]; after: LayerState[] };
}

type LayersStep = Extract<Step, { type: "layers" }>;

const sameLayers = (a: LayersStep, b: LayersStep) => {
  const ids = new Set(a.layers.map(([id]) => id));
  return a.layers.length === b.layers.length && b.layers.every(([id]) => ids.has(id));
};
/** 合成方法のほかに違いがあるか */
const isRearranged = (a: LayersStep, b: LayersStep) =>
  a.layers.some(([id, alpha], i) => id !== b.layers[i]![0] || alpha !== b.layers[i]![1]);

/** 取り消せる手順の番号と、レイヤーの状態を変えた手順の直前の状態を求める */
function findUndoable(steps: readonly Step[]) {
  let undoable: number[] = [];
  const previous = new Map<number, LayersStep>();
  let layers: LayersStep | undefined;
  steps.forEach((step, index) => {
    if (step.type === "layers") {
      if (!layers || !sameLayers(layers, step)) {
        // レイヤーを追加・削除したら、それまでの操作は取り消せない
        undoable = [];
      } else {
        previous.set(index, layers);
        const last = steps[index - 1]!;
        if (!(last.type === "paint" && last.kind === "merge") && isRearranged(layers, step)) undoable.push(index);
      }
      layers = step;
    } else if (step.type === "paint" && step.kind === "start") {
      undoable = [];
    } else {
      undoable.push(index);
    }
  });
  return { undoable, previous, last: layers };
}

/**
 * 保存した手順を白紙から描き直し、新しい方から `limit` 回分の取り消せる操作を、古い順に返す。
 * 描き直した絵が保存したレイヤーと違えば、何も返さない。
 */
export async function restoreOperations(saved: SavedLayers, width: number, height: number, limit: number): Promise<RestoredOperation[]> {
  const steps = saved.animation ?? [];
  const { undoable, previous, last } = findUndoable(steps);
  if (!last || undoable.length === 0) return [];
  const kept = new Set(undoable.slice(-limit));
  const full: Rect = { left: 0, top: 0, right: width, bottom: height };
  // 今あるレイヤーだけを描き直す
  const layers = new Map(last.layers.map(([id], layer) => {
    const words = new Uint32Array(width * height).fill(TRANSPARENT_PIXEL);
    return [id, { layer, words, data: new Uint8ClampedArray(words.buffer) }] as const;
  }));
  const statesOf = (step: LayersStep, withMode: boolean) =>
    step.layers.map(([id, alpha, mode]): LayerState => ({ layer: layers.get(id)!.layer, alpha, ...(withMode && { mode }) }));

  const operations: RestoredOperation[] = [];
  for (const [index, step] of steps.entries()) {
    const changes: RestoredOperation["changes"] = [];
    /** `rect` を変える `paint` を呼び、残す操作なら前後の画素を取っておく */
    const change = (layer: number, data: Uint8ClampedArray, rect: Rect, paint: () => void) => {
      const before = kept.has(index) && cutPixels(data, width, rect);
      paint();
      if (before) changes.push({ layer, rect, before, after: cutPixels(data, width, rect) });
    };
    switch (step.type) {
      case "layers":
        if (kept.has(index)) {
          operations.push({ changes, states: { before: statesOf(previous.get(index)!, false), after: statesOf(step, false) } });
        }
        continue;
      case "stroke": {
        const target = layers.get(step.layer);
        if (!target) continue;
        const { brush, target: { base } } = beginStroke(step, target.data, width);
        const { points } = step;
        const area = emptyRect();
        brush.down(points[0]!, points[1]!, area);
        for (let i = 2; i < points.length; i += 2) brush.move(points[i - 2]!, points[i - 1]!, points[i]!, points[i + 1]!, area);
        brush.up(area);
        const rect = { left: Math.max(0, area.left), top: Math.max(0, area.top), right: Math.min(width, area.right), bottom: Math.min(height, area.bottom) };
        if (kept.has(index) && rect.left < rect.right && rect.top < rect.bottom) {
          changes.push({ layer: target.layer, rect, before: cutPixels(base, width, rect), after: cutPixels(target.data, width, rect) });
        }
        break;
      }
      case "paint":
        for (const patch of step.patches) {
          const target = layers.get(patch.layer);
          if (!target) continue;
          const pixels = await decompressPatch(patch);
          const { left, top, right, bottom } = patch;
          change(target.layer, target.data, { left, top, right, bottom }, () => writePatch(target.data, width, patch, pixels));
        }
        break;
      case "clear":
        for (const { layer, data, words } of layers.values()) {
          if (words.some((pixel) => pixel !== TRANSPARENT_PIXEL)) change(layer, data, full, () => words.fill(TRANSPARENT_PIXEL));
        }
    }
    if (!kept.has(index)) continue;
    const next = steps[index + 1];
    const merged = step.type === "paint" && step.kind === "merge" && next?.type === "layers" && previous.get(index + 1);
    operations.push({ step: index, changes, ...(merged && { states: { before: statesOf(merged, true), after: statesOf(next as LayersStep, true) } }) });
  }

  for (const { layer, words } of layers.values()) {
    const expected = new Uint32Array(saved.layers[layer]!.pixels.buffer);
    if (words.some((pixel, i) => pixel !== expected[i])) return [];
  }
  return operations;
}
