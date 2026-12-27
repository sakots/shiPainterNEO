/** Ein の絵柄。押す位置からの左上の位置と、不透明度（0〜1）。 */
export interface Texture {
  left: number;
  top: number;
  width: number;
  height: number;
  alpha: Float32Array;
}

/** 最も濃い所の不透明度（Java 版で A255 の黒を 1 回押した変化量 61 に合わせる） */
const MAX_ALPHA = 61 / 255;

/** 決まった種から 0 以上 1 未満の値を順に返す乱数 */
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

type Painter = (width: number, height: number, next: () => number) => Float32Array;

/** 柔らかい丸をいくつか重ねた雲。濃さにむらを付ける。 */
const cloud: Painter = (width, height, next) => {
  const puffs = Array.from({ length: 12 }, () => {
    const angle = next() * Math.PI * 2;
    const distance = Math.sqrt(next()) * 0.6;
    return {
      x: width * (0.5 + Math.cos(angle) * distance * 0.5),
      y: height * (0.5 + Math.sin(angle) * distance * 0.45),
      r: height * (0.16 + next() * 0.14),
    };
  });
  const out = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let density = 0;
      for (const puff of puffs) {
        const d = Math.hypot(x + 0.5 - puff.x, y + 0.5 - puff.y) / puff.r;
        if (d < 1) density += (1 - d * d) ** 2;
      }
      out[y * width + x] = Math.min(1, density) ** 1.3 * (0.4 + 0.6 * next());
    }
  }
  return out;
};

/** 円の中に小さな点を散らした模様。中心ほど点が多い。 */
const speckle: Painter = (width, height, next) => {
  const out = new Float32Array(width * height);
  const radius = Math.min(width, height) / 2 - 1;
  for (let i = 0; i < (width * height) / 10; i++) {
    const angle = next() * Math.PI * 2;
    const distance = radius * next() ** 0.8;
    const cx = width / 2 + Math.cos(angle) * distance;
    const cy = height / 2 + Math.sin(angle) * distance;
    const r = 0.6 + next() * 0.8;
    const strength = 0.3 + next() * 0.7;
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(height - 1, Math.floor(cy + r)); y++) {
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(width - 1, Math.floor(cx + r)); x++) {
        const cover = Math.max(0, 1 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / (r + 0.5));
        const index = y * width + x;
        out[index] = Math.max(out[index]!, cover * strength);
      }
    }
  }
  return out;
};

/** 縁が少し波打つ、ぼかした丸 */
const blob: Painter = (width, height, next) => {
  const out = new Float32Array(width * height);
  const radius = Math.min(width, height) / 2 - 1;
  const phase1 = next() * Math.PI * 2;
  const phase2 = next() * Math.PI * 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x + 0.5 - width / 2;
      const dy = y + 0.5 - height / 2;
      const angle = Math.atan2(dy, dx);
      const edge = radius * (1 - 0.03 + 0.02 * Math.sin(7 * angle + phase1) + 0.015 * Math.sin(13 * angle + phase2));
      const inside = Math.min(1, Math.max(0, (edge - Math.hypot(dx, dy)) / (radius * 0.3)));
      out[y * width + x] = inside * (0.85 + 0.15 * next());
    }
  }
  return out;
};

/** 5 枚の花びらの輪郭。花びらの中はうっすら塗る。 */
const flower: Painter = (width, height, next) => {
  const out = new Float32Array(width * height);
  const size = Math.min(width, height);
  const turn = next() * Math.PI * 2;
  const line = 0.4 + size / 100;
  const petals = Array.from({ length: 5 }, (_, i) => {
    const angle = turn + (i * Math.PI * 2) / 5;
    const distance = size * (0.14 + next() * 0.03);
    return {
      x: width / 2 + Math.cos(angle) * distance,
      y: height / 2 + Math.sin(angle) * distance,
      cos: Math.cos(angle),
      sin: Math.sin(angle),
      a: size * (0.14 + next() * 0.03),
      b: size * (0.08 + next() * 0.02),
    };
  });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let value = 0;
      for (const petal of petals) {
        const dx = x + 0.5 - petal.x;
        const dy = y + 0.5 - petal.y;
        const u = (dx * petal.cos + dy * petal.sin) / petal.a;
        const v = (-dx * petal.sin + dy * petal.cos) / petal.b;
        const q = Math.hypot(u, v);
        const outline = Math.exp(-((((q - 1) * petal.b) / line) ** 2));
        value = Math.max(value, outline, q < 1 ? 0.1 : 0);
      }
      out[y * width + x] = value;
    }
  }
  return out;
};

/** サイズごとの [作り方, 幅, 高さ] */
const KINDS: readonly (readonly [Painter, number, number])[] = [
  [cloud, 64, 48],
  [cloud, 40, 30],
  [speckle, 56, 56],
  [speckle, 32, 32],
  [blob, 30, 30],
  [blob, 56, 56],
  [flower, 30, 30],
  [flower, 60, 60],
];

const textures = new Map<number, Texture>();

/** サイズ `size` の絵柄。初めて使うときに作る。 */
export const einTexture = (size: number): Texture => {
  let texture = textures.get(size);
  if (!texture) {
    const [paint, width, height] = KINDS[size]!;
    const alpha = paint(width, height, random(size + 1));
    let max = 0;
    for (const value of alpha) max = Math.max(max, value);
    for (let i = 0; i < alpha.length; i++) alpha[i] = (alpha[i]! / max) * MAX_ALPHA;
    texture = { left: -Math.floor(width / 2), top: -Math.floor(height / 2), width, height, alpha };
    textures.set(size, texture);
  }
  return texture;
};
