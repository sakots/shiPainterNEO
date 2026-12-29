import { expect, it } from "vitest";
import { createTextureStencil } from "../src/texture";

it("指定した割合だけ描ける濃度順のトーンを作る", () => {
  const stencil = createTextureStencil(20, 20);
  expect(stencil(0)).toBeUndefined();
  [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95].forEach((percent, index) => {
    const mask = stencil(index + 1)!;
    expect([...new Set(mask)].sort()).toEqual([0, 1]);
    expect(mask.filter((locked) => locked === 0)).toHaveLength((400 * percent) / 100);
  });
});

it("描画面の大きさによらず同じ起点から縦横に模様を繰り返す", () => {
  const large = createTextureStencil(47, 43);
  const tile = createTextureStencil(20, 20);
  const corner = createTextureStencil(7, 3);
  for (let id = 1; id <= 16; id++) {
    const expected = tile(id)!;
    expect([...new Set(expected)].sort()).toEqual([0, 1]);
    expect(large(id)).toEqual(Uint8Array.from({ length: 47 * 43 }, (_, i) =>
      expected[(Math.floor(i / 47) % 20) * 20 + ((i % 47) % 20)]!,
    ));
    expect(corner(id)).toEqual(Uint8Array.from({ length: 7 * 3 }, (_, i) =>
      expected[Math.floor(i / 7) * 20 + (i % 7)]!,
    ));
  }
  expect(tile(12)).not.toEqual(tile(13));
  expect(tile(13)).not.toEqual(tile(14));
  expect(tile(12)).not.toEqual(tile(14));
});

it("縦縞は列ごと、横縞は行ごとに 2 ピクセルずつ描く", () => {
  const stencil = createTextureStencil(6, 5);
  expect([...stencil(15)!]).toEqual(Array.from({ length: 5 }, () => [0, 0, 1, 1, 0, 0]).flat());
  expect([...stencil(16)!]).toEqual([0, 0, 1, 1, 0].flatMap((locked) => Array<number>(6).fill(locked)));
});

it("最後のテクスチャだけを再利用し、返したマスクは書き換えない", () => {
  const stencil = createTextureStencil(31, 23);
  const first = stencil(2)!;
  const original = first.slice();
  expect(stencil(0)).toBeUndefined();
  expect(stencil(2)).toBe(first);
  expect(stencil(10)).not.toEqual(original);
  const again = stencil(2);
  expect(again).not.toBe(first);
  expect(again).toEqual(original);
  expect(first).toEqual(original);
});
