import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { messages } from "../src/i18n";
import { decodeNpch } from "../src/npch";
import { restoreOperations } from "../src/restore-history";

const sha256 = async (data: Uint8ClampedArray) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", data as BufferSource))].map((byte) => byte.toString(16).padStart(2, "0")).join("");

// 投稿済みの絵を後の版でも開けるように、見本のファイルと期待する値は変えない
it("形式 1 の npch から、レイヤーを元のまま読み、すべての手順を描き直せる", async () => {
  const saved = await decodeNpch(new Uint8Array(readFileSync("test/fixtures/version-1.npch")), 160, 120);
  expect([saved.current, saved.created]).toEqual([1, 3]);
  expect(await Promise.all(saved.layers.map(async ({ name, alpha, mode, pixels }) => [name, alpha, mode, await sha256(pixels)]))).toEqual([
    ["レイヤー0", 178, "multiply", "def64d9b99f0d79dfa439eeb153b610929a373d3d561b2cb644ad4113adb82c5"],
    ["レイヤー1", 255, "normal", "ea43bc3ff9a11f9a4c767eb00f1c626771a62f7573b9718a5a34a9000c3b7bcd"],
    ["レイヤー2", 255, "normal", "ab253c600224a41bf96be31db1904e1b5af5b88b90c9824e6bdce3d0137057bb"],
  ]);
  // 番号の割り当てが変わると、別のツールで再生される
  const tools = saved.animation!.flatMap((step) => (step.type === "stroke" ? messages().tools[step.tool] : []));
  expect([...new Set(tools)]).toEqual([
    "鉛筆", "水彩", "エアブラシ", "ペン", "Ein", "モザイク", "覆い焼き", "焼き込み", "ぼかし", "消しゴム", "薄消し", "四角消し",
  ]);
  await expect(restoreOperations(saved, 160, 120, 89)).resolves.toBeDefined();
});
