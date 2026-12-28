import type { Rect } from "./brush";
import { MAX_LAYER_ALPHA, type Layer } from "./layer";
import { isBlendMode, type BlendMode } from "./layer-property";
import { BRUSHES, type StrokeStyle } from "./stroke";
import { LINE } from "./toolbar";

/** `rect` の範囲の変わった画素。`pixels` は RGBA を圧縮したもので、変わっていない画素は `UNCHANGED`。 */
export interface Patch extends Rect {
  layer: number;
  pixels: Uint8Array | Promise<Uint8Array>;
}

/** 始めたときの絵（`start`）と、可視レイヤーの結合（`merge`。次の "layers" も同じ操作） */
export type PaintKind = "start" | "merge";

/** 描いた手順。`layer` はレイヤーの通し番号。 */
export type Step =
  /** 1 本の線。`points` は通った位置の x, y を並べたもの。 */
  | ({ type: "stroke"; layer: number; points: number[] } & StrokeStyle)
  /** 線以外の操作の結果 */
  | { type: "paint"; patches: Patch[]; kind?: PaintKind }
  /** 全消 */
  | { type: "clear" }
  /** レイヤーの並び（下が先頭）と、それぞれの番号・不透明度・合成方法 */
  | { type: "layers"; layers: [number, number, BlendMode][] };

/** ファイルの中の手順。`patches` は番号・範囲・圧縮した画素の長さで、画素は手順の後ろに並ぶ。 */
type StoredStep = Exclude<Step, { type: "paint" }> | {
  type: "paint";
  patches: [number, number, number, number, number, number][];
  kind?: PaintKind;
};

/** 保存するレイヤーの構成。`layers` は下のレイヤーが先頭で、`pixels` は RGBA。 */
export interface SavedLayers {
  current: number;
  /** これまでに作ったレイヤーの数。次に足すレイヤーの名前に使う。 */
  created: number;
  layers: (Layer & { pixels: Uint8ClampedArray })[];
  /** 描いた手順。最後の "layers" は `layers` と同じ並び。 */
  animation?: Step[];
}

/** 変わっていない画素を表す値（リトルエンディアン）。不透明度 0 で色が付いた、絵には現れない画素。 */
export const UNCHANGED = 1;

const MAGIC = new TextEncoder().encode("NPCH");
const VERSION = 1;
/** `NPCH` と、見出しの長さ（リトルエンディアン 32 ビット） */
const PREFIX = MAGIC.length + 4;
/** 展開した手順の JSON の最大の長さ */
const MAX_STEPS_LENGTH = 1 << 26;
/** 手順の座標の絶対値の最大。キャンバスの外へも線を引ける。 */
const MAX_POSITION = 20000;
/** レイヤーの通し番号の上限 */
const MAX_LAYERS = 10000;

/** `chunks` を圧縮・展開する。結果が `limit` バイトを超えたら打ち切って失敗にする。 */
async function pipe(
  stream: CompressionStream | DecompressionStream,
  chunks: Iterable<Uint8Array | Uint8ClampedArray>,
  limit = Infinity,
): Promise<Uint8Array<ArrayBuffer>> {
  const writer = stream.writable.getWriter();
  // 失敗は読む側にも伝わるので、書く側では捨てる
  const write = async () => {
    for (const chunk of chunks) await writer.write(chunk as BufferSource);
    await writer.close();
  };
  write().catch(() => {});
  const reader = stream.readable.getReader();
  const parts: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return concat(parts);
    length += value.length;
    if (length > limit) {
      void reader.cancel().catch(() => {});
      throw new Error("npch: too long");
    }
    parts.push(value);
  }
}

const concat = (parts: Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
};

/** 圧縮する。圧縮できないブラウザーでは失敗する。 */
export const compress = async (...chunks: (Uint8Array | Uint8ClampedArray)[]) => pipe(new CompressionStream("deflate"), chunks);

/** 展開する。ちょうど `length` バイトにならなければ失敗する。 */
export async function decompress(data: Uint8Array, length: number): Promise<Uint8Array<ArrayBuffer>> {
  const result = await pipe(new DecompressionStream("deflate"), [data], length);
  if (result.length !== length) throw new Error("npch: invalid length");
  return result;
}

/** `patch` の画素を展開する */
export const decompressPatch = async (patch: Patch) =>
  decompress(await patch.pixels, (patch.right - patch.left) * (patch.bottom - patch.top) * 4);

/** 展開した `patch` の画素を、幅 `width` のレイヤーの画素 `data` に書き込む */
export function writePatch(data: Uint8ClampedArray, width: number, patch: Patch, pixels: Uint8Array<ArrayBuffer>): void {
  const { left, top, right, bottom } = patch;
  const source = new Uint32Array(pixels.buffer);
  const target = new Uint32Array(data.buffer);
  let i = 0;
  for (let y = top; y < bottom; y++) {
    for (let position = y * width + left; position < y * width + right; position++, i++) {
      if (source[i] !== UNCHANGED) target[position] = source[i]!;
    }
  }
}

/** レイヤーの構成と手順を npch にする。 */
export async function encodeNpch(saved: SavedLayers, width: number, height: number): Promise<Uint8Array<ArrayBuffer>> {
  const { current, created, animation } = saved;
  const layers = saved.layers.map(({ name, alpha, mode }) => ({ name, alpha, mode }));
  const body = [await compress(...saved.layers.map(({ pixels }) => pixels))];
  const header: Record<string, unknown> = { version: VERSION, width, height, current, created, layers, layerBytes: body[0]!.length };
  if (animation) {
    const patches: Uint8Array[] = [];
    const steps: StoredStep[] = [];
    for (const step of animation) {
      if (step.type !== "paint") {
        steps.push(step);
        continue;
      }
      const list: [number, number, number, number, number, number][] = [];
      for (const { layer, left, top, right, bottom, pixels } of step.patches) {
        const data = await pixels;
        patches.push(data);
        list.push([layer, left, top, right, bottom, data.length]);
      }
      steps.push({ ...step, patches: list });
    }
    const json = await compress(new TextEncoder().encode(JSON.stringify(steps)));
    header["animation"] = { steps: steps.length, bytes: json.length };
    body.push(json as Uint8Array<ArrayBuffer>, ...(patches as Uint8Array<ArrayBuffer>[]));
  }
  const headerBytes = new TextEncoder().encode(JSON.stringify(header));
  const prefix = new Uint8Array(PREFIX);
  prefix.set(MAGIC);
  new DataView(prefix.buffer).setUint32(MAGIC.length, headerBytes.length, true);
  return concat([prefix, headerBytes, ...body]);
}

const isIndex = (value: unknown, end: number): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) < end;
const isColor = (value: unknown) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
const isPosition = (value: unknown) => Number.isInteger(value) && Math.abs(value as number) <= MAX_POSITION;

/** 手順を読む。`file` は手順の JSON から後ろ。描けない値があれば失敗する。 */
async function decodeSteps(file: Uint8Array, bytes: number, width: number, height: number, layerCount: number): Promise<Step[]> {
  const check = (valid: boolean) => {
    if (!valid) throw new Error("npch: invalid step");
  };
  check(isIndex(bytes, file.length + 1));
  const json = await pipe(new DecompressionStream("deflate"), [file.subarray(0, bytes)], MAX_STEPS_LENGTH);
  // 値はこの後で 1 つずつ確かめる
  const steps: StoredStep[] = JSON.parse(new TextDecoder().decode(json));
  check(Array.isArray(steps));
  const known = new Set<number>();
  let last = 0;
  let offset = bytes;
  const result = steps.map((step): Step => {
    switch (step.type) {
      case "layers":
        check(new Set(step.layers.map(([id]) => id)).size === step.layers.length);
        for (const [id, alpha, mode] of step.layers) {
          check(isIndex(id, MAX_LAYERS) && isIndex(alpha, MAX_LAYER_ALPHA + 1) && isBlendMode(mode));
          known.add(id);
        }
        last = step.layers.length;
        return step;
      case "stroke": {
        const { layer, draw, color, alpha, size, mask, points } = step;
        // 1.0.0α13 までの手順では、ツール名が半角カタカナ
        const tool = String(step.tool).normalize("NFKC");
        check(known.has(layer) && Object.prototype.hasOwnProperty.call(BRUSHES, tool) && isIndex(draw, LINE + 1) && isColor(color));
        check(isIndex(alpha, 256) && isIndex(size, 255));
        check(mask === null || (isColor(mask.color) && typeof mask.reverse === "boolean"));
        check(Array.isArray(points) && points.length >= 2 && points.length % 2 === 0 && points.every(isPosition));
        return { ...step, tool };
      }
      case "paint":
        check(step.kind === undefined || step.kind === "start" || step.kind === "merge");
        return {
          ...step,
          patches: step.patches.map(([layer, left, top, right, bottom, length]): Patch => {
            check(known.has(layer) && isIndex(right, width + 1) && isIndex(bottom, height + 1));
            check(isIndex(left, right) && isIndex(top, bottom) && isIndex(length, file.length - offset + 1));
            offset += length;
            return { layer, left, top, right, bottom, pixels: file.subarray(offset - length, offset) };
          }),
        };
      case "clear":
        return step;
      default:
        throw new Error("npch: unknown step");
    }
  });
  check(last === layerCount);
  return result;
}

/** npch を読む。壊れているか、`width`×`height` の絵でなければ失敗する。手順だけが壊れていれば省く。 */
export async function decodeNpch(file: Uint8Array, width: number, height: number): Promise<SavedLayers> {
  const invalid = () => new Error("npch: invalid file");
  if (file.length < PREFIX || MAGIC.some((byte, i) => file[i] !== byte)) throw invalid();
  const bodyStart = PREFIX + new DataView(file.buffer, file.byteOffset).getUint32(MAGIC.length, true);
  if (bodyStart > file.length) throw invalid();
  const header = JSON.parse(new TextDecoder().decode(file.subarray(PREFIX, bodyStart)));
  const { current, created, layers, layerBytes, animation } = header;
  if (header.version !== VERSION || header.width !== width || header.height !== height) throw invalid();
  if (!Array.isArray(layers) || !isIndex(current, layers.length) || !isIndex(created, Infinity)) throw invalid();
  for (const layer of layers) {
    if (typeof layer.name !== "string" || !isIndex(layer.alpha, MAX_LAYER_ALPHA + 1) || !isBlendMode(layer.mode)) throw invalid();
  }
  if (!isIndex(layerBytes, file.length - bodyStart + 1)) throw invalid();
  const size = width * height * 4;
  const stepsStart = bodyStart + layerBytes;
  const pixels = await decompress(file.subarray(bodyStart, stepsStart), size * layers.length);
  const saved: SavedLayers = {
    current,
    created,
    layers: layers.map(({ name, alpha, mode }: Layer, i: number) => ({
      name,
      alpha,
      mode,
      // 画素を 32 ビットずつ扱う処理が隣のレイヤーに触れないよう、レイヤーごとに分ける
      pixels: new Uint8ClampedArray(pixels.buffer.slice(i * size, (i + 1) * size)),
    })),
  };
  if (animation) {
    try {
      saved.animation = await decodeSteps(file.subarray(stepsStart), animation.bytes, width, height, layers.length);
    } catch {
      // レイヤーだけを使う
    }
  }
  return saved;
}
