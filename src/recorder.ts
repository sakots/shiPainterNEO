import { TRANSPARENT_PIXEL, type Rect } from "./brush";
import type { Layer } from "./layer";
import { compress, UNCHANGED, type PaintKind, type Patch, type Step } from "./npch";
import type { StrokeStyle } from "./stroke";

/** `layer` の `rect` の範囲を `before` から `after` に変えた。画素は RGBA で、`before` が無ければ透明だった。 */
export interface Change {
  layer: Layer;
  rect: Rect;
  before?: Uint8ClampedArray;
  after: Uint8ClampedArray;
}

export interface Recorder {
  /** 今のレイヤーの状態を手順に加える。`merge` の前に、状態を変えてしまわないうちに呼ぶ。 */
  sync(): void;
  /** 操作を加え、取り消し・やり直しに合わせて手順から外す・戻す関数を返す。取り消したままの操作は捨てる。 */
  stroke(layer: Layer, style: StrokeStyle, points: number[]): (active: boolean) => void;
  paint(changes: readonly Change[], kind?: PaintKind): (active: boolean) => void;
  clear(): (active: boolean) => void;
  /** 前の手順の `index` 番目を外す・戻す関数を返す */
  previous(index: number): (active: boolean) => void;
  /** 今までの手順。取り消した操作は含まない。 */
  steps(): Step[];
}

/** 変わった画素だけを圧縮する */
function compressChange({ before, after }: Change): Promise<Uint8Array> {
  const words = new Uint32Array(after.buffer, after.byteOffset, after.length / 4).slice();
  const old = before && new Uint32Array(before.buffer, before.byteOffset, before.length / 4);
  for (let i = 0; i < words.length; i++) if (words[i] === (old ? old[i] : TRANSPARENT_PIXEL)) words[i] = UNCHANGED;
  const result = compress(new Uint8Array(words.buffer));
  // 圧縮できないことは、投稿のときに知らせる
  result.catch(() => {});
  return result;
}

/** 描いた手順を記録する。`layers` は今のレイヤー（下が先頭）、`previous` は続きから描くときの前の手順。 */
export function createRecorder(layers: () => readonly Layer[], previous: readonly Step[] = []): Recorder {
  let entries: { step: Step; active: boolean }[] = previous.map((step) => ({ step, active: true }));
  const restored = entries;
  const ids = new Map<Layer, number>();
  let nextId = 0;
  for (const step of previous) {
    if (step.type !== "layers") continue;
    ids.clear();
    step.layers.forEach(([id], index) => {
      ids.set(layers()[index]!, id);
      nextId = Math.max(nextId, id + 1);
    });
  }
  const idOf = (layer: Layer) => {
    if (!ids.has(layer)) ids.set(layer, nextId++);
    return ids.get(layer)!;
  };

  /**
   * レイヤーの並び・不透明度・合成方法が最後の記録から変わっていれば、今の状態を `step` に返す。
   * 間に描いていなければ途中の状態は残さないので、置き換える記録を `replaced` に返す。
   */
  const unrecorded = () => {
    const step: Step = { type: "layers", layers: layers().map((layer) => [idOf(layer), layer.alpha, layer.mode]) };
    const active = entries.filter((entry) => entry.active);
    const recorded = active.filter((entry) => entry.step.type === "layers").pop();
    if (recorded && JSON.stringify(recorded.step) === JSON.stringify(step)) return undefined;
    return { step, replaced: recorded && recorded === active[active.length - 1] ? recorded : undefined };
  };
  const sync = () => {
    const state = unrecorded();
    if (!state) return;
    if (state.replaced) state.replaced.step = state.step;
    else entries.push({ step: state.step, active: true });
  };
  const toggle = (entry: { active: boolean }) => (active: boolean) => {
    entry.active = active;
  };
  const add = (step: Step) => {
    entries = entries.filter((entry) => entry.active);
    // 可視レイヤーの結合は、変わった後のレイヤーの状態を絵の後に加える
    if (!(step.type === "paint" && step.kind === "merge")) sync();
    const entry = { step, active: true };
    entries.push(entry);
    return toggle(entry);
  };

  return {
    sync,
    stroke: (layer, style, points) => add({ type: "stroke", layer: idOf(layer), ...style, points }),
    paint: (changes, kind) =>
      add({
        type: "paint",
        ...(kind && { kind }),
        patches: changes.map((change): Patch => ({ ...change.rect, layer: idOf(change.layer), pixels: compressChange(change) })),
      }),
    clear: () => add({ type: "clear" }),
    previous: (index) => toggle(restored[index]!),
    steps() {
      // 描いている途中の保存でも呼ぶので、記録は変えない
      const state = unrecorded();
      const kept = entries.filter((entry) => entry.active && entry !== state?.replaced).map((entry) => entry.step);
      return state ? [...kept, state.step] : kept;
    },
  };
}
