import { beforeEach, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

const SIZE = 100;
let shown: ImageData;
const canvas = () => document.querySelector<HTMLCanvasElement>("#neo-canvas")!;
const pointer = (type: string, [x, y]: [number, number], passed: [number, number][] = []) => {
  const create = ([clientX, clientY]: [number, number]) =>
    new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX, clientY });
  const event = create([x, y]);
  event.getCoalescedEvents = () => [...passed.map(create), event];
  canvas().dispatchEvent(event);
};
const painted = (x: number, y: number) => shown.data[(y * SIZE + x) * 4] !== 255;

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    { putImageData: (image: ImageData) => (shown = image) } as unknown as CanvasRenderingContext2D,
  );
  Neo.params = { paintbbs: { image_width: `${SIZE}`, image_height: `${SIZE}` } };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  canvas().getBoundingClientRect = () => new DOMRect(0, 0, SIZE, SIZE);
});

it("まとめて知らされた途中の位置を通る", () => {
  pointer("pointerdown", [10, 10]);
  pointer("pointermove", [60, 60], [[10, 30], [10, 60], [30, 60]]);
  pointer("pointerup", [60, 60]);
  expect([painted(10, 40), painted(40, 60), painted(35, 35)]).toEqual([true, true, false]);
});

it("前後の位置に近い途中の位置は使わない", () => {
  pointer("pointerdown", [10, 10]);
  pointer("pointermove", [30, 10], [[14, 20], [22, 20]]);
  pointer("pointerup", [30, 10]);
  expect([painted(20, 10), painted(14, 20), painted(22, 20)]).toEqual([true, false, false]);
});
