import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { messages } from "../src/i18n";
import { decodeNpch } from "../src/npch";
import { restoreOperations } from "../src/restore-history";

const read = (name: string) => decodeNpch(new Uint8Array(readFileSync(`test/fixtures/${name}.npch`)), 160, 120);
const sha256 = async (data: Uint8ClampedArray) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", data as BufferSource))].map((byte) => byte.toString(16).padStart(2, "0")).join("");

// 投稿済みの絵を後の版でも開けるように、見本のファイルと期待する値は変えない
it.each([
  ["version-1", [1, 3], [
    ["レイヤー0", 178, "multiply", "def64d9b99f0d79dfa439eeb153b610929a373d3d561b2cb644ad4113adb82c5"],
    ["レイヤー1", 255, "normal", "ea43bc3ff9a11f9a4c767eb00f1c626771a62f7573b9718a5a34a9000c3b7bcd"],
    ["レイヤー2", 255, "normal", "ab253c600224a41bf96be31db1904e1b5af5b88b90c9824e6bdce3d0137057bb"],
  ], 27],
  // 画像からの開始、レイヤーの追加・削除・移動、全種類のテクスチャ、マスク、ベジェ、縦書きの文字、レイヤー全体の反転
  ["version-1-beta.8", [2, 4], [
    ["レイヤー3", 152, "multiply", "2f59e35adef6f27207eccd0d5f3c795da64fd1b9b514064e5328c168ee3d0626"],
    ["レイヤー0", 255, "normal", "ccb2aa4d4be2aa7952d50340820b1605305da18b6f3e76db7dda65e9bb4b566a"],
    ["レイヤー1", 255, "reverse", "dc02efbf343171f3007b82fe6f162ce65b87212795e62edf8e67a01c04292eb5"],
  ], 32],
  // 全消しとレイヤーの結合。前の操作の結果を隠すので、別の見本にする
  ["version-1-beta.8-merge", [1, 2], [
    ["レイヤー0", 255, "normal", "ab253c600224a41bf96be31db1904e1b5af5b88b90c9824e6bdce3d0137057bb"],
    ["レイヤー1", 255, "normal", "426c55568c87782e48337db721ee839a7da5494859c9add325f0d5c8c8ecc9ad"],
  ], 9],
])("%s.npch から、レイヤーを元のまま読み、手順を同じ画素に描き直せる", async (name, state, layers, operations) => {
  const saved = await read(name);
  expect([saved.current, saved.created]).toEqual(state);
  expect(await Promise.all(saved.layers.map(async ({ name, alpha, mode, pixels }) => [name, alpha, mode, await sha256(pixels)]))).toEqual(layers);
  // 描き直した絵が保存した画素と違えば、1 つも返らない
  expect(await restoreOperations(saved, 160, 120, 89)).toHaveLength(operations);
});

it("記録したツールの番号の割り当てが変わらない", async () => {
  const { animation } = await read("version-1");
  const tools = animation!.flatMap((step) => (step.type === "stroke" ? messages().tools[step.tool] : []));
  expect([...new Set(tools)]).toEqual([
    "鉛筆", "水彩", "エアブラシ", "ペン", "Ein", "モザイク", "覆い焼き", "焼き込み", "ぼかし", "消しゴム", "薄消し", "四角消し",
  ]);
});
