import { trackPointer } from "./drag";
import {
  cutPixels, emptyRect, expandRect, forEachEllipseSpan, forEachRectangleSpan, TRANSPARENT_PIXEL,
  unlockedSpans, type Brush, type Rect, type SpanVisitor, type StrokeTarget,
} from "./brush";
import { createCopyTool, type CopyTool } from "./copy-tool";
import { createBezierTool, type BezierTool } from "./bezier";
import { messages } from "./i18n";
import { createLinePreview, type LinePreview } from "./line";
import { eraseSpans } from "./eraser";
import { findFloodRegion } from "./flood-fill";
import type { History, Operation } from "./history";
import { MAX_LAYER_ALPHA, type Layer } from "./layer";
import type { SavedLayers } from "./npch";
import { mergeRectangle, mergeVisibleLayers, type MergeLayer } from "./merge";
import { applyShapeEffect, SHAPE_EFFECT_TOOLS } from "./shape-effects";
import { pencilBlend } from "./pencil";
import { createRecorder, type Recorder } from "./recorder";
import { createRectangleSelection, type RectangleSelection } from "./rectangle-selection";
import type { RestoredOperation } from "./restore-history";
import { beginStroke, BRUSHES, lockedPixels, type StrokeStyle } from "./stroke";
import {
  AIRBRUSH, CLEAR, COPY, EIN, ERASER, FLIP_HORIZONTAL, FLIP_VERTICAL, MERGE, PEN, PENCIL, RECT_ERASER, ROTATE, SOFT_ERASER, TEXT,
} from "./tools";
import { createSurface, rgb } from "./surface";
import { createTextInput, paintText, rasterizeText, type TextInput } from "./text";
import { createTextureStencil } from "./texture";
import { BEZIER, CURVE, FILL, FREEHAND, LINE, OVAL, OVAL_OUTLINE, RECT, RECT_OUTLINE, type Toolbar } from "./toolbar";

/** まとめて届いた途中の位置のうち、前後の位置からこれ以上離れたものだけを線に使う（縦横のドット数） */
const MIN_PASSED = 12;

export interface Painter {
  /** 今のレイヤーの構成と手順の写し */
  snapshot(): SavedLayers;
  /** 線を引いている途中か */
  isDrawing(): boolean;
}

/** キャンバスへのポインタ操作で選択中のレイヤーに描き、レイヤーを重ねて表示する。 */
export function createPainter(
  canvas: HTMLCanvasElement,
  config: Record<string, string>,
  toolbar: Toolbar,
  history: History,
  initial?: SavedLayers | ImageData,
  restored: readonly RestoredOperation[] = [],
): Painter {
  const { width, height } = canvas;
  const stencil = createTextureStencil(width, height);
  const texture = () => stencil(toolbar.texture());
  const surface = createSurface(canvas, config["image_bkcolor"] ?? "#ffffff", () => toolbar.layers.list);
  const { display, pixelsOf, show, showAll } = surface;
  const savedLayers = initial && "layers" in initial ? initial : undefined;
  if (savedLayers) {
    const restored = savedLayers.layers.map(({ pixels: data, ...layer }) => {
      surface.setPixels(layer, data);
      return layer;
    });
    toolbar.layers.restore(restored, savedLayers);
  } else if (initial) {
    surface.setPixels(toolbar.layers.list[0]!, (initial as ImageData).data);
  }
  toolbar.layers.onChange = showAll;

  const recorder = config["thumbnail_type"] === "animation" && config["neo_record_steps"] !== "false"
    ? createRecorder(() => toolbar.layers.list, savedLayers?.animation)
    : undefined;
  if (recorder && initial && !savedLayers?.animation) {
    // 手順の無い絵から始めたら、その絵を最初の手順にする
    const rect = { left: 0, top: 0, right: width, bottom: height };
    const drawn = toolbar.layers.list.filter((layer) => surface.existing(layer));
    recorder.paint(drawn.map((layer) => ({ layer, rect, after: pixelsOf(layer) })), "start");
  }
  /** 操作を履歴に積み、手順に加える */
  const commit = (operation: Operation, addStep: (to: Recorder) => (active: boolean) => void) =>
    pushOperation(operation, recorder && addStep(recorder));
  /** 操作を履歴に積む。`setActive` は、取り消し・やり直しに合わせて手順から外す・戻す関数。 */
  const pushOperation = (operation: Operation, setActive?: (active: boolean) => void) => {
    history.push({
      undo() {
        operation.undo();
        setActive?.(false);
      },
      redo() {
        operation.redo();
        setActive?.(true);
      },
    });
  };

  const cut = (data: Uint8ClampedArray, rect: Rect) => cutPixels(data, width, rect);
  /** 切り出した画素を `rect` の範囲に書き戻す */
  const paste = (data: Uint8ClampedArray, part: Uint8ClampedArray, rect: Rect) => {
    const rowLength = (rect.right - rect.left) * 4;
    for (let y = rect.top; y < rect.bottom; y++) {
      data.set(part.subarray((y - rect.top) * rowLength, (y - rect.top + 1) * rowLength), (y * width + rect.left) * 4);
    }
  };

  // 前回までの操作を、取り消せるように積む
  const saved = [...toolbar.layers.list];
  for (const { step, changes, states } of restored) {
    const restore = (state: "before" | "after") => {
      for (const { layer, rect, [state]: part } of changes) {
        paste(pixelsOf(saved[layer]!), part, rect);
        show(rect);
      }
      if (!states) return;
      toolbar.layers.arrange(states[state].map(({ layer, ...values }) => Object.assign(saved[layer]!, values)));
    };
    pushOperation({ undo: () => restore("before"), redo: () => restore("after") }, step === undefined ? undefined : recorder?.previous(step));
  }

  // 1 本の線の状態
  let stroke: {
    brush: Brush;
    x: number;
    y: number;
    /** 線が変えた範囲 */
    rect: Rect;
    /** 通った位置の x, y を並べたもの */
    points: number[];
    /** 動かすたびに呼ぶ（直線の表示） */
    onMove?: (x: number, y: number) => void;
  } | null = null;
  let linePreview: LinePreview | undefined;

  /** ツールの描き方を呼び、変えた範囲を `rect` に加えて表示し直す */
  const paintInto = (rect: Rect, paint: (area: Rect) => void) => {
    const area = emptyRect();
    paint(area);
    if (area.left >= area.right) return;
    expandRect(rect, Math.max(0, area.left), Math.max(0, area.top), Math.min(width, area.right), Math.min(height, area.bottom));
    show(area);
  };
  const draw = (paint: (area: Rect) => void) => {
    if (stroke) paintInto(stroke.rect, paint);
  };

  /** 前後の画素を記録し、複数のレイヤーや範囲を一度に戻す。`addStroke` は、線なら結果の代わりに手順に加える関数。 */
  const record = (
    rect: Rect,
    changes: readonly { data: Uint8ClampedArray; before: Uint8ClampedArray; area?: Rect }[],
    addStroke?: (to: Recorder) => (active: boolean) => void,
  ) => {
    const entries = changes.map(({ data, before, area = rect }) => ({ data, before, area, after: cut(data, area) }));
    const restore = (state: "before" | "after") => {
      for (const entry of entries) paste(entry.data, entry[state], entry.area);
      show(rect);
      for (const { area } of entries) if (area !== rect) show(area);
    };
    const layerOf = (data: Uint8ClampedArray) => toolbar.layers.list.find((layer) => surface.existing(layer) === data)!;
    commit(
      { undo: () => restore("before"), redo: () => restore("after") },
      addStroke ?? ((to) => to.paint(entries.map(({ data, before, after, area }) => ({ layer: layerOf(data), rect: area, before, after })))),
    );
  };

  const commitClear = () => {
    const changes: { words: Uint32Array; before: Uint32Array }[] = [];
    for (const layer of toolbar.layers.list) {
      const data = surface.existing(layer);
      if (!data) continue;
      const words = new Uint32Array(data.buffer);
      if (!words.some((pixel) => pixel !== TRANSPARENT_PIXEL)) continue;
      changes.push({ words, before: words.slice() });
    }
    if (changes.length === 0) return;

    const clear = () => {
      for (const { words } of changes) words.fill(TRANSPARENT_PIXEL);
      showAll();
    };
    clear();
    commit(
      {
        undo: () => {
          for (const { words, before } of changes) words.set(before);
          showAll();
        },
        redo: clear,
      },
      (to) => to.clear(),
    );
  };

  let selection: RectangleSelection | undefined;
  /** 四角で塗るツール */
  const FILL_TOOLS: ReadonlySet<number> = new Set([PENCIL, AIRBRUSH, PEN, EIN]);
  /** 四角や塗潰しで消すツール */
  const ERASE_TOOLS: ReadonlySet<number> = new Set([ERASER, SOFT_ERASER, RECT_ERASER]);
  /** spans が渡す rect 内の画素を、鉛筆の重ね方で 1 回だけ塗る */
  const commitFill = (rect: Rect, spans: SpanVisitor) => {
    const { alpha } = toolbar.tool();
    if (alpha === 0) return;
    const data = pixelsOf(toolbar.layers.current());
    const before = cut(data, rect);
    const color = rgb(toolbar.color());
    let painted = false;
    spans((start, end) => {
      for (let position = start; position < end; position++) pencilBlend(data, data, position * 4, color, alpha);
      painted ||= start < end;
    });
    if (!painted) return;
    show(rect);
    record(rect, [{ data, before }]);
  };
  /** 塗潰しで塗るツール */
  const FLOOD_TOOLS: ReadonlySet<number> = new Set([PENCIL, AIRBRUSH]);
  /** 押した画素と同じ色がつながる範囲を、鉛筆の重ね方で 1 回だけ塗る */
  const commitFloodFill = (x: number, y: number) => {
    const { alpha } = toolbar.tool();
    if (alpha === 0 || x < 0 || y < 0 || x >= width || y >= height) return;
    const data = pixelsOf(toolbar.layers.current());
    const words = new Uint32Array(data.buffer);
    const { spans, rect } = findFloodRegion(words, width, height, x, y);
    const before = cut(data, rect);
    const color = rgb(toolbar.color());
    const locked = texture();
    let changed = false;
    for (let i = 0; i < spans.length; i += 2) {
      for (let position = spans[i]!; position < spans[i + 1]!; position++) {
        if (locked?.[position]) continue;
        const old = words[position];
        pencilBlend(data, data, position * 4, color, alpha);
        changed ||= words[position] !== old;
      }
    }
    if (!changed) return;
    show(rect);
    record(rect, [{ data, before }]);
  };
  /** 上端の「塗潰し」で、押した画素と同じ色がつながる範囲を、下の色と混ぜずに現在の色と A に置き換える */
  const commitReplaceFill = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const data = pixelsOf(toolbar.layers.current());
    const words = new Uint32Array(data.buffer);
    const { spans, rect } = findFloodRegion(words, width, height, x, y);
    const before = cut(data, rect);
    const [red, green, blue] = rgb(toolbar.color());
    const { alpha } = toolbar.tool();
    const locked = texture();
    let changed = false;
    for (let i = 0; i < spans.length; i += 2) {
      for (let index = spans[i]! * 4; index < spans[i + 1]! * 4; index += 4) {
        if (locked?.[index / 4]) continue;
        changed ||= data[index] !== red || data[index + 1] !== green || data[index + 2] !== blue || data[index + 3] !== alpha;
        data[index] = red!;
        data[index + 1] = green!;
        data[index + 2] = blue!;
        data[index + 3] = alpha;
      }
    }
    if (!changed) return;
    show(rect);
    record(rect, [{ data, before }]);
  };
  /** モザイク・覆焼・焼込・ぼかしの図形で、範囲の画素に効果をかける */
  const commitShapeEffect = (rect: Rect, tool: number, alpha: number, spans: SpanVisitor) => {
    const data = pixelsOf(toolbar.layers.current());
    const before = cut(data, rect);
    applyShapeEffect(tool, data, width, height, alpha, spans);
    if (cut(data, rect).every((value, index) => value === before[index])) return;
    show(rect);
    record(rect, [{ data, before }]);
  };
  const commitErase = (rect: Rect, alpha: number, spans: SpanVisitor) => {
    const data = pixelsOf(toolbar.layers.current());
    let before: Uint8ClampedArray | undefined;
    eraseSpans(data, alpha, spans, () => { before = cut(data, rect); });
    if (!before) return;
    show(rect);
    record(rect, [{ data, before }]);
  };

  /** 押した画素と同じ色がつながる範囲を 1 回だけ消す */
  const commitFloodErase = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const words = new Uint32Array(pixelsOf(toolbar.layers.current()).buffer);
    const { spans, rect } = findFloodRegion(words, width, height, x, y);
    const area: SpanVisitor = (visit) => {
      for (let i = 0; i < spans.length; i += 2) visit(spans[i]!, spans[i + 1]!);
    };
    const locked = texture();
    commitErase(rect, toolbar.tool().alpha, locked ? unlockedSpans(area, locked) : area);
  };

  const commitMerge = (rect: Rect) => {
    const destination = toolbar.layers.current();
    if (destination.alpha === 0) return;
    const visible = toolbar.layers.list.filter((layer) => layer.alpha > 0);
    if (visible.length < 2) return;
    const layers: MergeLayer[] = visible.map((layer) => ({ data: pixelsOf(layer), alpha: layer.alpha, mode: layer.mode }));
    mergeRectangle(rect, width, layers, layers[visible.indexOf(destination)]!, (data) => cut(data, rect));
    const changes = [];
    for (const { data, before } of layers) if (before) changes.push({ data, before });
    if (changes.length === 0) return;
    show(rect);
    record(rect, changes);
  };

  /** 表示中のレイヤーを選択中のレイヤーにまとめ、ほかの表示中のレイヤーを透明にする */
  const commitMergeVisible = () => {
    recorder?.sync();
    const destination = toolbar.layers.current();
    const visible = toolbar.layers.list.filter((layer) => layer.alpha > 0);
    const merged = mergeVisibleLayers(
      visible.map((layer) => ({ data: pixelsOf(layer), alpha: layer.alpha, mode: layer.mode })),
      width * height,
    );
    const targets = visible.includes(destination) ? visible : [...visible, destination];
    const states = targets.map((layer) => {
      const data = pixelsOf(layer);
      const before = { pixels: data.slice(), alpha: layer.alpha, mode: layer.mode };
      if (layer === destination) {
        data.set(merged);
        layer.mode = "normal";
      } else {
        new Uint32Array(data.buffer).fill(TRANSPARENT_PIXEL);
      }
      if (layer.alpha > 0) layer.alpha = MAX_LAYER_ALPHA;
      const after = { pixels: data.slice(), alpha: layer.alpha, mode: layer.mode };
      return { layer, data, before, after };
    });
    const restore = (state: "before" | "after") => {
      for (const entry of states) {
        const { pixels: saved, alpha, mode } = entry[state];
        entry.data.set(saved);
        entry.layer.alpha = alpha;
        entry.layer.mode = mode;
      }
      toolbar.layers.refresh();
      showAll();
    };
    toolbar.layers.refresh();
    showAll();
    const rect = { left: 0, top: 0, right: width, bottom: height };
    commit(
      { undo: () => restore("before"), redo: () => restore("after") },
      (to) => to.paint(states.map(({ layer, before, after }) => ({ layer, rect, before: before.pixels, after: after.pixels })), "merge"),
    );
  };
  toolbar.layers.onMergeVisible = commitMergeVisible;
  // 名前のドラッグの「結合」。2 枚を範囲の結合と同じ計算でキャンバス全体について重ねる
  toolbar.layers.onMergeLayers = (source, target) => {
    const order = toolbar.layers.list;
    const pair = [source, target].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    const layers: MergeLayer[] = pair.map((layer) => ({ data: pixelsOf(layer), alpha: layer.alpha, mode: layer.mode }));
    const rect = { left: 0, top: 0, right: width, bottom: height };
    mergeRectangle(rect, width, layers, layers[pair.indexOf(target)]!, (data) => cut(data, rect));
    const changes = [];
    for (const { data, before } of layers) if (before) changes.push({ data, before });
    if (changes.length === 0) return;
    showAll();
    record(rect, changes);
  };
  // レイヤーの一覧のプレビュー。白地の上に、各点に近い画素を重ねる
  toolbar.layers.drawPreview = (layer, target) => {
    const data = pixelsOf(layer);
    const image = new ImageData(target.width, target.height);
    const out = image.data;
    for (let y = 0; y < target.height; y++) {
      const sy = Math.floor(((y + 0.5) * height) / target.height);
      for (let x = 0; x < target.width; x++) {
        const sx = Math.floor(((x + 0.5) * width) / target.width);
        const i = (sy * width + sx) * 4;
        const o = (y * target.width + x) * 4;
        const a = data[i + 3]!;
        for (let k = 0; k < 3; k++) out[o + k] = 255 + Math.trunc(((data[i + k]! - 255) * a) / 255);
        out[o + 3] = 255;
      }
    }
    target.getContext("2d")?.putImageData(image, 0, 0);
  };

  const commitFlip = (rect: Rect, vertical: boolean) => {
    const data = pixelsOf(toolbar.layers.current());
    const pixels = new Uint32Array(data.buffer);
    let before: Uint8ClampedArray | undefined;
    const bottom = vertical ? Math.floor((rect.top + rect.bottom) / 2) : rect.bottom;
    const right = vertical ? rect.right : Math.floor((rect.left + rect.right) / 2);
    for (let y = rect.top; y < bottom; y++) {
      const reflectedY = vertical ? rect.top + rect.bottom - 1 - y : y;
      let a = y * width + rect.left;
      let b = reflectedY * width + (vertical ? rect.left : rect.right - 1);
      const step = vertical ? 1 : -1;
      for (let x = rect.left; x < right; x++, a++, b += step) {
        const value = pixels[a]!;
        if (value === pixels[b]) continue;
        before ??= cut(data, rect);
        pixels[a] = pixels[b]!;
        pixels[b] = value;
      }
    }
    if (!before) return;
    show(rect);
    record(rect, [{ data, before }]);
  };

  const commitRotate = (rect: Rect) => {
    const { left, top, right, bottom } = rect;
    const w = right - left;
    const h = bottom - top;
    const destRight = Math.min(width, left + h);
    const destBottom = Math.min(height, top + w);
    const data = pixelsOf(toolbar.layers.current());
    const pixels = new Uint32Array(data.buffer);
    const before = cut(data, rect);
    const source = new Uint32Array(before.buffer);

    // 回転先だけに含まれる帯。外接する四角全体を履歴にコピーしない。
    const extra = {
      left: w > h ? left : right,
      top: w > h ? bottom : top,
      right: destRight,
      bottom: destBottom,
    };
    let extraBefore: Uint8ClampedArray | undefined;
    let sourceChanged = false;
    for (let y = top; y < destBottom; y++) {
      for (let x = left; x < destRight; x++) {
        const index = y * width + x;
        const value = source[(h - 1 - (x - left)) * w + (y - top)]!;
        if (pixels[index] === value) continue;
        if (x >= right || y >= bottom) extraBefore ??= cut(data, extra);
        else sourceChanged = true;
        pixels[index] = value;
      }
    }

    for (let y = top; y < bottom; y++) {
      // 回転先と重ならない元の画素だけを消す。
      for (let x = y < destBottom ? destRight : left; x < right; x++) {
        const index = y * width + x;
        if (pixels[index] === TRANSPARENT_PIXEL) continue;
        pixels[index] = TRANSPARENT_PIXEL;
        sourceChanged = true;
      }
    }

    const changes = [];
    if (sourceChanged) {
      changes.push({ data, before, area: rect });
      show(rect);
    }
    if (extraBefore) {
      changes.push({ data, before: extraBefore, area: extra });
      show(extra);
    }
    if (changes.length) record(changes[0]!.area, changes);
  };

  let copyTool: CopyTool | undefined;
  const captureCopy = (rect: Rect) => new ImageData(
    cut(pixelsOf(toolbar.layers.current()), rect), rect.right - rect.left, rect.bottom - rect.top,
  );
  const commitCopy = (image: ImageData, x: number, y: number) => {
    const rect = { left: Math.max(0, x), top: Math.max(0, y), right: Math.min(width, x + image.width), bottom: Math.min(height, y + image.height) };
    if (rect.left >= rect.right || rect.top >= rect.bottom) return;
    const data = pixelsOf(toolbar.layers.current());
    const rowBytes = (rect.right - rect.left) * 4;
    let before: Uint8ClampedArray | undefined;
    for (let py = rect.top; py < rect.bottom; py++) {
      const source = ((py - y) * image.width + rect.left - x) * 4;
      const dest = (py * width + rect.left) * 4;
      const row = image.data.subarray(source, source + rowBytes);
      if (!before) {
        if (!row.some((byte, offset) => byte !== data[dest + offset])) continue;
        before = cut(data, rect);
      }
      data.set(row, dest);
    }
    if (!before) return;
    show(rect);
    record(rect, [{ data, before }]);
  };

  let textInput: TextInput | undefined;
  let textContext: CanvasRenderingContext2D | null = null;
  const commitText = (text: string, x: number, y: number) => {
    const { alpha, size } = toolbar.tool();
    if (alpha === 0) return;
    textContext ??= document.createElement("canvas").getContext("2d");
    if (!textContext) return;
    const glyph = rasterizeText(textContext, text, size, x, y, width, height, toolbar.font());
    if (!glyph) return;
    const { rect, mask } = glyph;
    const layer = toolbar.layers.current();
    const data = pixelsOf(layer);
    const before = cut(data, rect);
    if (!paintText(data, width, rgb(toolbar.color()), alpha, rect, mask, lockedPixels(data, toolbar.mask(), texture()))) return;
    show(rect);
    record(rect, [{ data, before }]);
  };
  toolbar.onToolChange = () => {
    textInput?.cancel();
    selection?.cancel();
    copyTool?.cancel();
    bezierTool?.cancel();
  };

  const position = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    // 画面上の大きさとの比で、拡大・縮小を戻す
    const scale = rect.width / width || 1;
    return [Math.floor((event.clientX - rect.left) / scale), Math.floor((event.clientY - rect.top) / scale)] as const;
  };
  const isApart = (x0: number, y0: number, x1: number, y1: number) => Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) >= MIN_PASSED;
  /** 線を (x, y) まで伸ばす */
  const strokeTo = (x: number, y: number) => {
    if (!stroke) return;
    const { x: x0, y: y0, brush } = stroke;
    draw((area) => brush.move(x0, y0, x, y, area));
    stroke.x = x;
    stroke.y = y;
    stroke.points.push(x, y);
  };
  const move = (event: PointerEvent) => {
    if (!stroke) return;
    const [x, y] = position(event);
    // 速く動かすと、途中の位置はまとめて届く（HTTPS のページだけで取り出せる）
    for (const passed of event.getCoalescedEvents?.() ?? []) {
      const [px, py] = position(passed);
      if (isApart(px, py, stroke.x, stroke.y) && isApart(px, py, x, y)) strokeTo(px, py);
    }
    if (x === stroke.x && y === stroke.y) return;
    strokeTo(x, y);
    stroke.onMove?.(x, y);
  };
  /** ポインタの位置に表示している色を、現在の色にする */
  const pickColor = (event: PointerEvent) => {
    const [x, y] = position(event);
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const index = (y * width + x) * 4;
    toolbar.pickColor(display.data[index]!, display.data[index + 1]!, display.data[index + 2]!);
  };
  /** 選択中のツールで、描画方法 `draw` の線を描くときの描き方 */
  const strokeStyle = (draw: number): StrokeStyle => {
    const { id, alpha, size } = toolbar.tool();
    return { tool: id, draw, color: toolbar.color(), alpha, size, mask: toolbar.mask() };
  };

  /** 1 本の線を履歴に積む。テクスチャ付きの線は旧版でも再生できるよう画素で記録する。 */
  const recordStroke = (layer: Layer, { data, base, locked }: StrokeTarget, rect: Rect, style: StrokeStyle, points: number[], textured: boolean) => {
    if (rect.left >= rect.right || rect.top >= rect.bottom) return;
    const before = cut(base, rect);
    if (locked && cut(data, rect).every((value, index) => value === before[index])) return;
    record(rect, [{ data, before }], textured ? undefined : (to) => to.stroke(layer, style, points));
  };

  let bezierTool: BezierTool | undefined;
  /** Bz曲の折れ線を、手書と同じブラシで 1 回の操作として描く */
  const commitBezier = (vertices: readonly (readonly [number, number])[]) => {
    const style = strokeStyle(FREEHAND);
    if (!BRUSHES[style.tool]) return;
    const layer = toolbar.layers.current();
    const tone = texture();
    const { target, brush } = beginStroke(style, pixelsOf(layer), width, tone);
    const rect = emptyRect();
    paintInto(rect, (area) => {
      let [x0, y0] = vertices[0]!;
      brush.down(x0, y0, area);
      for (const [x, y] of vertices.slice(1)) {
        if (x === x0 && y === y0) continue;
        brush.move(x0, y0, x, y, area);
        x0 = x;
        y0 = y;
      }
      brush.up(area);
    });
    recordStroke(layer, target, rect, style, vertices.flatMap(([x, y]) => [x, y]), Boolean(tone));
  };

  const TRANSFORM_TOOLS: ReadonlySet<number> = new Set([FLIP_HORIZONTAL, FLIP_VERTICAL, ROTATE]);
  /** 今のツールと描画方法が、ドラッグで四角い範囲を決めるものか */
  const enclosesArea = () => {
    if (toolbar.filling()) return false;
    const { id, draw } = toolbar.tool();
    if (TRANSFORM_TOOLS.has(id)) return draw !== FILL;
    const rectangle = draw === RECT || draw === RECT_OUTLINE;
    if (id === COPY || id === MERGE) return rectangle;
    return (rectangle || draw === OVAL || draw === OVAL_OUTLINE)
      && (FILL_TOOLS.has(id) || ERASE_TOOLS.has(id) || SHAPE_EFFECT_TOOLS.has(id));
  };
  const commitTransform = (id: number, rect: Rect) => {
    if (id === ROTATE) commitRotate(rect);
    else commitFlip(rect, id === FLIP_VERTICAL);
  };

  canvas.addEventListener("contextmenu", (event) => {
    event.preventDefault();
  });
  // 絵の隅まで囲めるよう、背景を押したときもキャンバスを押したことにする
  const container = canvas.closest<HTMLElement>("#neo-container")!;
  container.addEventListener("pointerdown", (event) => {
    if (event.target !== container || event.button !== 0 || !enclosesArea()) return;
    canvas.setPointerCapture(event.pointerId);
    canvas.dispatchEvent(new PointerEvent(event.type, event));
  });
  container.addEventListener("touchstart", (event) => {
    // 囲んでいる間に、ページをスクロールさせない
    if (event.target === container && enclosesArea()) event.preventDefault();
  }, { passive: false });
  canvas.addEventListener("pointerdown", (event) => {
    // 線を描いている間に触れた別の指は無視する
    if (stroke) return;
    if (event.button === 2 && toolbar.tool().id !== COPY) {
      pickColor(event);
      trackPointer(canvas, event, pickColor);
      return;
    }
    if (toolbar.filling()) {
      bezierTool?.cancel();
      if (event.button === 0) commitReplaceFill(...position(event));
      return;
    }
    const tool = toolbar.tool();
    if (BRUSHES[tool.id] && tool.draw === BEZIER) {
      bezierTool ??= createBezierTool(
        canvas, position, (linePreview ??= createLinePreview(canvas)), () => rgb(toolbar.color()), commitBezier,
      );
      bezierTool.down(event);
      return;
    }
    // 別の描き方に移ったら、途中の Bz曲を捨てる
    bezierTool?.cancel();
    if (tool.id === CLEAR) {
      if (event.button === 0 && window.confirm(messages().confirmClear)) commitClear();
      return;
    }
    if (tool.id === COPY) {
      if (!enclosesArea()) {
        copyTool?.cancel();
        return;
      }
      copyTool ??= createCopyTool(canvas, position, captureCopy, commitCopy);
      copyTool.start(event);
      return;
    }
    if (tool.id === TEXT) {
      if (event.button !== 0) return;
      event.preventDefault();
      textInput ??= createTextInput(canvas, commitText);
      textInput.open(...position(event));
      return;
    }
    if (tool.draw === FILL) {
      if (event.button !== 0) return;
      // 反転と傾けは、押した所によらずレイヤー全体にかける
      if (TRANSFORM_TOOLS.has(tool.id)) commitTransform(tool.id, { left: 0, top: 0, right: width, bottom: height });
      else if (FLOOD_TOOLS.has(tool.id)) commitFloodFill(...position(event));
      else if (ERASE_TOOLS.has(tool.id)) commitFloodErase(...position(event));
      return;
    }
    if (enclosesArea()) {
      selection ??= createRectangleSelection(canvas, position, (rect) => {
        const { id, draw, alpha, size } = toolbar.tool();
        // 楕円は範囲に収まる楕円（線楕円はサイズ分内側までの輪郭）、線四は外周から内側へサイズ + 1 ドットの枠
        const border = draw === RECT_OUTLINE ? size + 1 : 0;
        const shape: SpanVisitor = draw === OVAL || draw === OVAL_OUTLINE
          ? (visit) => forEachEllipseSpan(rect, width, visit, draw === OVAL_OUTLINE ? size : undefined)
          : (visit) => forEachRectangleSpan(rect, width, border, visit);
        const locked = lockedPixels(pixelsOf(toolbar.layers.current()), toolbar.mask(), texture());
        const spans = locked ? unlockedSpans(shape, locked) : shape;
        if (FILL_TOOLS.has(id)) commitFill(rect, spans);
        else if (SHAPE_EFFECT_TOOLS.has(id)) commitShapeEffect(rect, id, alpha, spans);
        else if (ERASE_TOOLS.has(id)) commitErase(rect, alpha, spans);
        else if (id === MERGE) commitMerge(rect);
        else commitTransform(id, rect);
      });
      selection.start(event);
      return;
    }
    if (event.button !== 0 || !BRUSHES[tool.id] || (tool.draw !== FREEHAND && tool.draw !== CURVE && tool.draw !== LINE)) return;
    const layer = toolbar.layers.current();
    const style = strokeStyle(tool.draw);
    const tone = texture();
    const { target, brush } = beginStroke(style, pixelsOf(layer), width, tone);
    const [x, y] = position(event);
    const rect = emptyRect();
    const points = [x, y];
    stroke = { brush, x, y, rect, points };
    if (tool.draw === LINE) {
      const preview = (linePreview ??= createLinePreview(canvas));
      stroke.onMove = (x1, y1) => preview.show([[x, y, x1, y1]], target.color);
    }
    draw((area) => brush.down(x, y, area));
    trackPointer(canvas, event, move, () => {
      linePreview?.hide();
      draw((area) => brush.up(area));
      // 直線は両端だけで決まる
      recordStroke(layer, target, rect, style, style.draw === LINE ? [x, y, ...points.slice(-2)] : points, Boolean(tone));
      stroke = null;
    });
  });

  showAll();
  return {
    snapshot: () => ({
      ...toolbar.layers.state(),
      layers: toolbar.layers.list.map((layer) => ({ ...layer, pixels: pixelsOf(layer).slice() })),
      ...(recorder && { animation: recorder.steps() }),
    }),
    isDrawing: () => stroke !== null,
  };
}
