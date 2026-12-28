import { trackPointer } from "./drag";
import { createAirbrush } from "./airbrush";
import {
  emptyRect, expandRect, forEachEllipseSpan, forEachRectangleSpan, TRANSPARENT_PIXEL,
  unlockedSpans, type Brush, type Rect, type SpanVisitor, type StrokeTarget,
} from "./brush";
import { createBlur } from "./blur";
import { createCopyTool, type CopyTool } from "./copy-tool";
import { createBezierTool, type BezierTool } from "./bezier";
import { createCurve } from "./curve";
import { createLine, createLinePreview, type LinePreview } from "./line";
import { createBurn, createDodge } from "./dodge";
import { createEin } from "./ein";
import { createEraser, eraseSpans } from "./eraser";
import { findFloodRegion } from "./flood-fill";
import type { History } from "./history";
import { MAX_LAYER_ALPHA, type Layer } from "./layer";
import type { SavedLayers } from "./npch";
import type { BlendMode } from "./layer-property";
import { mergeRectangle, mergeVisibleLayers, type MergeLayer } from "./merge";
import { createMosaic } from "./mosaic";
import { applyShapeEffect, SHAPE_EFFECT_TOOLS } from "./shape-effects";
import { createPen } from "./pen";
import { createPencil, pencilBlend } from "./pencil";
import { createRectangleSelection, type RectangleSelection } from "./rectangle-selection";
import { createSoftEraser } from "./soft-eraser";
import { createTextInput, paintText, rasterizeText, type TextInput } from "./text";
import { BEZIER, CURVE, FILL, FREEHAND, LINE, OVAL, OVAL_OUTLINE, RECT, RECT_OUTLINE, type Toolbar } from "./toolbar";
import { createWater } from "./water";

/** 手書きで描けるツール */
const BRUSHES: Record<string, (target: StrokeTarget) => Brush> = {
  鉛筆: createPencil,
  水彩: createWater,
  ｴｱﾌﾞﾗｼ: createAirbrush,
  ペン: createPen,
  Ein: createEin,
  ﾓｻﾞｲｸ: createMosaic,
  覆焼: createDodge,
  焼込: createBurn,
  ぼかし: createBlur,
  消し: createEraser,
  薄消: createSoftEraser,
  四角消: createEraser,
};

const rgb = (hex: string) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));

/**
 * 今の色 `c` に、合成方法 `mode` で画素の色 `p` を重み `k`（画素とレイヤーの不透明度の積）だけ重ねたときの変化量。
 * 目標の色はノーマルで p、乗算で c × p ÷ 255（丸めない）、反転で 255 − p。整数のまま 255 倍して計算する。
 */
const blendStep = (mode: BlendMode, c: number, p: number, k: number) => {
  const diff = mode === "multiply" ? c * (p - 255) : ((mode === "reverse" ? 255 - p : p) - c) * 255;
  return Math.trunc((diff * k) / 16581375);
};

/** キャンバスへのポインタ操作で選択中のレイヤーに描き、レイヤーを重ねて表示する。今のレイヤーの構成を返す関数を返す。 */
export function createPainter(
  canvas: HTMLCanvasElement,
  config: Record<string, string>,
  toolbar: Toolbar,
  history: History,
  initial?: SavedLayers | ImageData,
): () => SavedLayers {
  const { width, height } = canvas;
  const ctx = canvas.getContext("2d");
  const display = new ImageData(width, height);
  const background = config["image_bkcolor"] ?? "#ffffff";
  const bg = rgb(background);
  const pixels = new WeakMap<Layer, Uint8ClampedArray>();
  if (initial && "layers" in initial) {
    const restored = initial.layers.map(({ pixels: data, ...layer }) => {
      pixels.set(layer, data);
      return layer;
    });
    toolbar.layers.restore(restored, initial);
  } else if (initial) {
    pixels.set(toolbar.layers.list[0]!, initial.data);
  }
  const pixelsOf = (layer: Layer) => {
    let data = pixels.get(layer);
    if (!data) {
      // Java 版と同じく、透明な画素は「白・不透明度 0」で持つ
      data = new Uint8ClampedArray(width * height * 4);
      new Uint32Array(data.buffer).fill(TRANSPARENT_PIXEL);
      pixels.set(layer, data);
    }
    return data;
  };

  /** `rect` の範囲を、背景色の上に表示中のレイヤーを下から重ねて表示し直す */
  const show = (rect: Rect) => {
    const left = Math.max(0, rect.left);
    const top = Math.max(0, rect.top);
    const right = Math.min(width, rect.right);
    const bottom = Math.min(height, rect.bottom);
    if (left >= right || top >= bottom) return;
    const out = display.data;
    const visible = toolbar.layers.list.filter((layer) => layer.alpha > 0);
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const index = (y * width + x) * 4;
        let r = bg[0]!;
        let g = bg[1]!;
        let b = bg[2]!;
        for (const layer of visible) {
          const data = pixelsOf(layer);
          const a = data[index + 3]!;
          if (a === 0) continue;
          // Java 版と同じく、(目標の色 − 今の色) × 画素の不透明度 × レイヤーの不透明度 ÷ 65025 を 0 に近い側へ切り捨てる
          const k = a * layer.alpha;
          r += blendStep(layer.mode, r, data[index]!, k);
          g += blendStep(layer.mode, g, data[index + 1]!, k);
          b += blendStep(layer.mode, b, data[index + 2]!, k);
        }
        out[index] = r;
        out[index + 1] = g;
        out[index + 2] = b;
        out[index + 3] = 255;
      }
    }
    ctx?.putImageData(display, 0, 0, left, top, right - left, bottom - top);
  };
  const showAll = () => show({ left: 0, top: 0, right: width, bottom: height });
  toolbar.layers.onChange = showAll;

  /** `rect` の範囲の画素を切り出す */
  const cut = (data: Uint8ClampedArray, rect: Rect) => {
    const rowLength = (rect.right - rect.left) * 4;
    const part = new Uint8ClampedArray(rowLength * (rect.bottom - rect.top));
    for (let y = rect.top; y < rect.bottom; y++) {
      const start = (y * width + rect.left) * 4;
      part.set(data.subarray(start, start + rowLength), (y - rect.top) * rowLength);
    }
    return part;
  };
  /** 切り出した画素を `rect` の範囲に書き戻す */
  const paste = (data: Uint8ClampedArray, part: Uint8ClampedArray, rect: Rect) => {
    const rowLength = (rect.right - rect.left) * 4;
    for (let y = rect.top; y < rect.bottom; y++) {
      data.set(part.subarray((y - rect.top) * rowLength, (y - rect.top + 1) * rowLength), (y * width + rect.left) * 4);
    }
  };

  // 1 本の線の状態
  let stroke: {
    brush: Brush;
    x: number;
    y: number;
    /** 線が変えた範囲 */
    rect: Rect;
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

  /** 前後の画素を記録し、複数のレイヤーや範囲を一度に戻す。 */
  const record = (rect: Rect, changes: readonly { data: Uint8ClampedArray; before: Uint8ClampedArray; area?: Rect }[]) => {
    const entries = changes.map(({ data, before, area = rect }) => ({ data, before, area, after: cut(data, area) }));
    const restore = (state: "before" | "after") => {
      for (const entry of entries) paste(entry.data, entry[state], entry.area);
      show(rect);
      for (const { area } of entries) if (area !== rect) show(area);
    };
    history.push({
      undo: () => restore("before"),
      redo: () => restore("after"),
    });
  };

  const commitClear = () => {
    const changes: { words: Uint32Array; before: Uint32Array }[] = [];
    for (const layer of toolbar.layers.list) {
      const data = pixels.get(layer);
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
    history.push({
      undo: () => {
        for (const { words, before } of changes) words.set(before);
        showAll();
      },
      redo: clear,
    });
  };

  /** マスクで変えてはいけない画素に 1 を入れた表。Java 版と同じく R・G・B だけで比べ、透明な画素は白とみなす。 */
  const lockedPixels = (data: Uint8ClampedArray): Uint8Array | undefined => {
    const mask = toolbar.mask();
    if (!mask) return undefined;
    const [red, green, blue] = rgb(mask.color);
    const white = red === 255 && green === 255 && blue === 255;
    const locked = new Uint8Array(width * height);
    for (let position = 0, index = 0; position < locked.length; position++, index += 4) {
      const matches = data[index + 3] === 0
        ? white
        : data[index] === red && data[index + 1] === green && data[index + 2] === blue;
      if (matches !== mask.reverse) locked[position] = 1;
    }
    return locked;
  };

  let selection: RectangleSelection | undefined;
  /** 四角で塗るツール */
  const FILL_TOOLS: Record<string, true> = { 鉛筆: true, ｴｱﾌﾞﾗｼ: true, ペン: true, Ein: true };
  /** 四角や塗潰しで消すツール */
  const ERASE_TOOLS: Record<string, true> = { 消し: true, 薄消: true, 四角消: true };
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
  const FLOOD_TOOLS: Record<string, true> = { 鉛筆: true, ｴｱﾌﾞﾗｼ: true };
  /** 押した画素と同じ色がつながる範囲を、鉛筆の重ね方で 1 回だけ塗る */
  const commitFloodFill = (x: number, y: number) => {
    const { alpha } = toolbar.tool();
    if (alpha === 0 || x < 0 || y < 0 || x >= width || y >= height) return;
    const data = pixelsOf(toolbar.layers.current());
    const words = new Uint32Array(data.buffer);
    const { spans, rect } = findFloodRegion(words, width, height, x, y);
    const before = cut(data, rect);
    const color = rgb(toolbar.color());
    let changed = false;
    for (let i = 0; i < spans.length; i += 2) {
      for (let position = spans[i]!; position < spans[i + 1]!; position++) {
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
    let changed = false;
    for (let i = 0; i < spans.length; i += 2) {
      for (let index = spans[i]! * 4; index < spans[i + 1]! * 4; index += 4) {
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
  /** ﾓｻﾞｲｸ・覆焼・焼込・ぼかしの図形で、範囲の画素に効果をかける */
  const commitShapeEffect = (rect: Rect, name: string, alpha: number, spans: SpanVisitor) => {
    const data = pixelsOf(toolbar.layers.current());
    const before = cut(data, rect);
    applyShapeEffect(name, data, width, height, alpha, spans);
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
    commitErase(rect, toolbar.tool().alpha, (visit) => {
      for (let i = 0; i < spans.length; i += 2) visit(spans[i]!, spans[i + 1]!);
    });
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
    history.push({ undo: () => restore("before"), redo: () => restore("after") });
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
    const glyph = rasterizeText(textContext, text, size, x, y, width, height);
    if (!glyph) return;
    const { rect, mask } = glyph;
    const layer = toolbar.layers.current();
    const data = pixelsOf(layer);
    const before = cut(data, rect);
    if (!paintText(data, width, rgb(toolbar.color()), alpha, rect, mask, lockedPixels(data))) return;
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
  const move = (event: PointerEvent) => {
    if (!stroke) return;
    const [x, y] = position(event);
    if (x === stroke.x && y === stroke.y) return;
    const { x: x0, y: y0, brush } = stroke;
    draw((area) => brush.move(x0, y0, x, y, area));
    stroke.x = x;
    stroke.y = y;
    stroke.onMove?.(x, y);
  };
  /** ポインタの位置に表示している色を、現在の色にする */
  const pickColor = (event: PointerEvent) => {
    const [x, y] = position(event);
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const index = (y * width + x) * 4;
    toolbar.pickColor(display.data[index]!, display.data[index + 1]!, display.data[index + 2]!);
  };
  /** 選択中のレイヤーに、現在の色と `alpha`・`size` で描く準備 */
  const strokeTarget = (alpha: number, size: number): StrokeTarget => {
    const data = pixelsOf(toolbar.layers.current());
    return { data, base: data.slice(), width, height, color: rgb(toolbar.color()), alpha, size, locked: lockedPixels(data) };
  };

  /** 1 本の線を履歴に積む。マスクで何も変わらなかったら積まない。 */
  const recordStroke = ({ data, base, locked }: StrokeTarget, rect: Rect) => {
    if (rect.left >= rect.right || rect.top >= rect.bottom) return;
    const before = cut(base, rect);
    if (locked && cut(data, rect).every((value, index) => value === before[index])) return;
    record(rect, [{ data, before }]);
  };

  let bezierTool: BezierTool | undefined;
  /** Bz曲の折れ線を、手書と同じブラシで 1 回の操作として描く */
  const commitBezier = (vertices: readonly (readonly [number, number])[]) => {
    const { name, alpha, size } = toolbar.tool();
    const createBrush = BRUSHES[name];
    if (!createBrush) return;
    const target = strokeTarget(alpha, size);
    const brush = createBrush(target);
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
    recordStroke(target, rect);
  };

  canvas.addEventListener("contextmenu", (event) => {
    event.preventDefault();
  });
  canvas.addEventListener("pointerdown", (event) => {
    // 線を描いている間に触れた別の指は無視する
    if (stroke) return;
    if (event.button === 2 && toolbar.tool().name !== "コピ") {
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
    if (BRUSHES[tool.name] && tool.draw === BEZIER) {
      bezierTool ??= createBezierTool(
        canvas, position, (linePreview ??= createLinePreview(canvas)), () => rgb(toolbar.color()), commitBezier,
      );
      bezierTool.down(event);
      return;
    }
    // 別の描き方に移ったら、途中の Bz曲を捨てる
    bezierTool?.cancel();
    if (tool.name === "全消") {
      if (event.button === 0 && window.confirm("非表示のレイヤーも含めて、絵をすべて消しますか？")) commitClear();
      return;
    }
    if (tool.name === "コピ") {
      copyTool ??= createCopyTool(canvas, position, captureCopy, commitCopy);
      copyTool.start(event);
      return;
    }
    if (tool.name === "ABC") {
      if (event.button !== 0) return;
      event.preventDefault();
      textInput ??= createTextInput(canvas, commitText);
      textInput.open(...position(event));
      return;
    }
    if (tool.draw === FILL) {
      if (event.button !== 0) return;
      if (FLOOD_TOOLS[tool.name]) commitFloodFill(...position(event));
      else if (ERASE_TOOLS[tool.name]) commitFloodErase(...position(event));
      return;
    }
    const fillsShape = (tool.draw === RECT || tool.draw === RECT_OUTLINE || tool.draw === OVAL || tool.draw === OVAL_OUTLINE)
      && (FILL_TOOLS[tool.name] || ERASE_TOOLS[tool.name] || SHAPE_EFFECT_TOOLS[tool.name]);
    if (fillsShape || tool.name === "結合" || tool.name === "左右" || tool.name === "上下" || tool.name === "傾け") {
      if (fillsShape || tool.draw === RECT || tool.draw === RECT_OUTLINE) {
        selection ??= createRectangleSelection(canvas, position, (rect) => {
          const { name, draw, alpha, size } = toolbar.tool();
          // 楕円は範囲に収まる楕円（線楕円はサイズ分内側までの輪郭）、線四は外周から内側へサイズ + 1 ドットの枠
          const border = draw === RECT_OUTLINE ? size + 1 : 0;
          const shape: SpanVisitor = draw === OVAL || draw === OVAL_OUTLINE
            ? (visit) => forEachEllipseSpan(rect, width, visit, draw === OVAL_OUTLINE ? size : undefined)
            : (visit) => forEachRectangleSpan(rect, width, border, visit);
          const locked = lockedPixels(pixelsOf(toolbar.layers.current()));
          const spans = locked ? unlockedSpans(shape, locked) : shape;
          if (FILL_TOOLS[name]) commitFill(rect, spans);
          else if (SHAPE_EFFECT_TOOLS[name]) commitShapeEffect(rect, name, alpha, spans);
          else if (ERASE_TOOLS[name]) commitErase(rect, alpha, spans);
          else if (name === "結合") commitMerge(rect);
          else if (name === "傾け") commitRotate(rect);
          else commitFlip(rect, name === "上下");
        });
        selection.start(event);
      }
      return;
    }
    const createBrush = BRUSHES[tool.name];
    if (event.button !== 0 || !createBrush || (tool.draw !== FREEHAND && tool.draw !== CURVE && tool.draw !== LINE)) return;
    const target = strokeTarget(tool.alpha, tool.size);
    const [x, y] = position(event);
    const rect = emptyRect();
    const base = createBrush(target);
    const brush = tool.draw === CURVE ? createCurve(base) : tool.draw === LINE ? createLine(base) : base;
    stroke = { brush, x, y, rect };
    if (tool.draw === LINE) {
      const preview = (linePreview ??= createLinePreview(canvas));
      stroke.onMove = (x1, y1) => preview.show([[x, y, x1, y1]], target.color);
    }
    draw((area) => brush.down(x, y, area));
    trackPointer(canvas, event, move, () => {
      linePreview?.hide();
      draw((area) => brush.up(area));
      recordStroke(target, rect);
      stroke = null;
    });
  });

  showAll();
  return () => ({
    ...toolbar.layers.state(),
    layers: toolbar.layers.list.map((layer) => ({ ...layer, pixels: pixelsOf(layer).slice() })),
  });
}
