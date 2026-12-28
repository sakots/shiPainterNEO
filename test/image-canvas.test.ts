import { afterEach, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

function start(fails = false) {
  let shown: ImageData | undefined;
  const drawImage = vi.fn();
  const decode = vi.spyOn(HTMLImageElement.prototype, "decode");
  if (fails) decode.mockRejectedValue(new Error("invalid image"));
  else decode.mockResolvedValue(undefined);
  vi.stubGlobal("alert", vi.fn());
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    return (this.id === "neo-canvas" ? {
      putImageData(image: ImageData) { shown = image; },
    } : {
      drawImage,
      getImageData: () => new ImageData(new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 0, 0]), 2, 1),
    }) as unknown as CanvasRenderingContext2D;
  });
  const pixel = (x: number) => Array.from(shown!.data.slice(x * 4, x * 4 + 3));
  const started = vi.fn(() => pixel(0));
  window.paintBBSCallback = started;
  document.body.innerHTML = `<applet-dummy name="paintbbs"><param name="image_width" value="2"><param name="image_height" value="1"><param name="image_canvas" value="./saved.png"></applet-dummy>`;
  Neo.init();
  Neo.start();
  return { pixel, started, drawImage };
}

afterEach(() => {
  delete window.paintBBSCallback;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("開始通知までに画像を表示し、描画の取り消しで初期画像を残す", async () => {
  const { pixel, started, drawImage } = start();
  Neo.start();
  await vi.waitFor(() => expect(started).toHaveReturnedWith([255, 0, 0]));
  expect(started).toHaveBeenCalledTimes(1);
  const [image, ...geometry] = drawImage.mock.calls[0]!;
  expect(image.src).toBe(new URL("./saved.png", location.href).href);
  expect(geometry).toEqual([0, 0]);
  expect(pixel(1)).toEqual([255, 255, 255]);
  const canvas = document.querySelector("canvas")!;
  canvas.getBoundingClientRect = () => new DOMRect(0, 0, 2, 1);
  for (const type of ["pointerdown", "pointerup"]) {
    canvas.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: 1 }));
  }
  expect(pixel(1)).toEqual([0, 0, 0]);
  [...document.querySelectorAll("button")].find((button) => button.textContent === "戻る")!.click();
  expect(pixel(0)).toEqual([255, 0, 0]);
  expect(pixel(1)).toEqual([255, 255, 255]);
});

it("画像をデコードできなければ通知し、空のキャンバスで起動する", async () => {
  const { started } = start(true);
  await vi.waitFor(() => expect(started).toHaveReturnedWith([255, 255, 255]));
  expect(window.alert).toHaveBeenCalledWith("画像を読み込めませんでした。");
});
