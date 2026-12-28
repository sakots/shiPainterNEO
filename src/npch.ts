import { MAX_LAYER_ALPHA, type Layer } from "./layer";
import { isBlendMode } from "./layer-property";

/** 保存するレイヤーの構成。`layers` は下のレイヤーが先頭で、`pixels` は RGBA。 */
export interface SavedLayers {
  current: number;
  /** これまでに作ったレイヤーの数。次に足すレイヤーの名前に使う。 */
  created: number;
  layers: (Layer & { pixels: Uint8ClampedArray })[];
}

const MAGIC = new TextEncoder().encode("NPCH");
const VERSION = 1;
/** `NPCH` と、見出しの長さ（リトルエンディアン 32 ビット） */
const PREFIX = MAGIC.length + 4;

/** `chunks` を圧縮・展開する。結果が `limit` バイトを超えたら打ち切って失敗にする。 */
async function pipe(
  stream: CompressionStream | DecompressionStream,
  chunks: Iterable<Uint8Array | Uint8ClampedArray>,
  limit = Infinity,
): Promise<Uint8Array[]> {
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
    if (done) return parts;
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

/** レイヤーの構成を npch にする。圧縮できないブラウザーでは失敗する。 */
export async function encodeNpch(saved: SavedLayers, width: number, height: number): Promise<Uint8Array<ArrayBuffer>> {
  const { current, created } = saved;
  const layers = saved.layers.map(({ name, alpha, mode }) => ({ name, alpha, mode }));
  const header = new TextEncoder().encode(JSON.stringify({ version: VERSION, width, height, current, created, layers }));
  const prefix = new Uint8Array(PREFIX);
  prefix.set(MAGIC);
  new DataView(prefix.buffer).setUint32(MAGIC.length, header.length, true);
  const body = await pipe(new CompressionStream("deflate"), saved.layers.map(({ pixels }) => pixels));
  return concat([prefix, header, ...body]);
}

const isIndex = (value: unknown, end: number): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) < end;

/** npch を読む。壊れているか、`width`×`height` の絵でなければ失敗する。 */
export async function decodeNpch(file: Uint8Array, width: number, height: number): Promise<SavedLayers> {
  const invalid = () => new Error("npch: invalid file");
  if (file.length < PREFIX || MAGIC.some((byte, i) => file[i] !== byte)) throw invalid();
  const bodyStart = PREFIX + new DataView(file.buffer, file.byteOffset).getUint32(MAGIC.length, true);
  if (bodyStart > file.length) throw invalid();
  const header = JSON.parse(new TextDecoder().decode(file.subarray(PREFIX, bodyStart)));
  const { current, created, layers } = header;
  if (header.version !== VERSION || header.width !== width || header.height !== height) throw invalid();
  if (!Array.isArray(layers) || !isIndex(current, layers.length) || !isIndex(created, Infinity)) throw invalid();
  for (const layer of layers) {
    if (typeof layer.name !== "string" || !isIndex(layer.alpha, MAX_LAYER_ALPHA + 1) || !isBlendMode(layer.mode)) throw invalid();
  }
  const size = width * height * 4;
  const pixels = concat(await pipe(new DecompressionStream("deflate"), [file.subarray(bodyStart)], size * layers.length));
  if (pixels.length !== size * layers.length) throw invalid();
  return {
    current,
    created,
    layers: layers.map(({ name, alpha, mode }: Layer, i: number) => ({
      name,
      alpha,
      mode,
      pixels: new Uint8ClampedArray(pixels.buffer, i * size, size),
    })),
  };
}
