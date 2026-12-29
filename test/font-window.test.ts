import { expect, it, vi } from "vitest";
import { createFontWindow } from "../src/font-window";
import { DEFAULT_FONT, rasterizeText } from "../src/text";

const labels = {
  title: "Font", family: "Family", sans: "Sans", serif: "Serif", monospace: "Monospace",
  bold: "Bold", italic: "Italic", vertical: "Vertical", custom: "Enter font name",
};

it("restores the chosen font after closing and reopening the panel", () => {
  const container = document.createElement("div");
  const panel = createFontWindow(container, {}, labels);
  const window = () => container.querySelector<HTMLElement>("#neo-font-window");
  const family = () => window()!.querySelector("select")!;
  const checkbox = (label: string) => [...window()!.querySelectorAll("label")]
    .find((element) => element.textContent === label)!.querySelector("input")!;

  panel.open();
  family().value = "serif";
  family().dispatchEvent(new Event("change", { bubbles: true }));
  for (const label of [labels.bold, labels.vertical]) {
    const input = checkbox(label);
    input.checked = true;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }
  window()!.querySelector(".neo-window-close")!.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
  );
  expect(window()).toBeNull();
  expect(panel.value()).toEqual({ family: "serif", bold: true, italic: false, vertical: true });

  panel.open();
  expect(family().value).toBe("serif");
  expect(checkbox(labels.bold).checked).toBe(true);
  const stored = { family: "Noto Serif CJK JP", bold: false, italic: true, vertical: false };
  panel.set(stored);
  const custom = window()!.querySelector<HTMLInputElement>('input[type="text"]')!;
  expect(custom.value).toBe(stored.family);
  expect(custom.hidden).toBe(false);
  expect(checkbox(labels.bold).checked).toBe(false);
  expect(checkbox(labels.italic).checked).toBe(true);
  window()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  expect(window()).toBeNull();
  expect(panel.value()).toEqual(stored);
});

function textContext(metrics: Record<string, readonly [number, number, number, number]>) {
  const canvas = document.createElement("canvas");
  const draw = vi.fn();
  return {
    draw,
    ctx: {
      canvas,
      font: "",
      clearRect: vi.fn(),
      measureText(text: string) {
        const [left, right, ascent, descent] = metrics[text]!;
        return {
          actualBoundingBoxLeft: left, actualBoundingBoxRight: right,
          actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent,
          fontBoundingBoxAscent: 8, fontBoundingBoxDescent: 3,
        };
      },
      fillText(this: { font: string }, text: string, x: number, y: number) { draw(text, x, y, this.font); },
      getImageData: (_x: number, _y: number, width: number, height: number) => new ImageData(width, height),
    } as unknown as CanvasRenderingContext2D,
  };
}

it("keeps the default horizontal shaping and baseline placement", () => {
  const { ctx, draw } = textContext({ fi: [0, 7, 4, 1] });
  const patch = rasterizeText(ctx, "fi", 0, 5, 10, 30, 30)!;
  expect(patch.rect).toEqual({ left: 5, top: 6, right: 12, bottom: 11 });
  expect(draw.mock.calls).toEqual([["fi", 0, 4, "7px Arial, sans-serif"]]);

  rasterizeText(ctx, "fi", 0, 5, 10, 30, 30, { ...DEFAULT_FONT, family: "Noto Serif CJK JP" });
  expect(draw).toHaveBeenLastCalledWith("fi", 0, 4, '7px "Noto Serif CJK JP", sans-serif');
});

it("clips the combined ink bounds of a vertical column and keeps combining marks together", () => {
  const { ctx, draw } = textContext({ "A\u0301": [1, 4, 3, 1], " ": [0, 0, 0, 0], B: [0, 3, 2, 2] });
  const patch = rasterizeText(ctx, "A\u0301 B", 0, 8, 1, 10, 24, {
    ...DEFAULT_FONT, family: "monospace", italic: true, bold: true, vertical: true,
  })!;
  expect(patch.rect).toEqual({ left: 7, top: 0, right: 10, bottom: 24 });
  expect([patch.mask.width, patch.mask.height]).toEqual([3, 24]);
  expect(draw.mock.calls).toEqual([
    ["A\u0301", 1, 1, "italic bold 7px monospace"],
    ["B", 1, 23, "italic bold 7px monospace"],
  ]);
});
