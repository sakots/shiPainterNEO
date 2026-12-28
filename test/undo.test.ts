import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

/** キャンバスに書き込まれた最後の画像 */
let shown: ImageData | null = null;

const canvas = () => document.getElementById("neo-canvas") as HTMLCanvasElement;
const boot = (params: Record<string, string> = {}) => {
  Neo.params = { paintbbs: { image_width: "300", image_height: "300", ...params } };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  // spyOn は継承元の HTMLElement.prototype を置き換えてしまうため、要素に直接持たせる
  canvas().getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
};

beforeEach(() => {
  shown = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  const context = {
    putImageData: (image: ImageData) => {
      shown = image;
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as unknown as CanvasRenderingContext2D);
  // レイヤーの不透明度のバーは左端 0・幅 100
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 20));
  boot();
});

const pointer = (target: EventTarget, type: string, x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1 }));
/** y の高さに横線を引く */
const line = (y: number) => {
  pointer(canvas(), "pointerdown", 10, y);
  pointer(canvas(), "pointermove", 50, y);
  pointer(canvas(), "pointerup", 50, y);
};
/** y の横線が表示されているか */
const drawn = (y: number) => shown !== null && shown.data[(y * 300 + 20) * 4] === 0;
const lines = (...ys: number[]) => ys.filter(drawn);
const button = (label: string) =>
  [...document.querySelectorAll<HTMLElement>("#neo-topbar button")].find((element) => element.textContent === label)!;
const undo = () => button("戻る").click();
const redo = () => button("進む").click();
const key = (key: string, options: KeyboardEventInit = {}, target: EventTarget = document.body) =>
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...options }));
const row = () => document.getElementById("neo-layer") as HTMLElement;
const item = (name: string) =>
  [...document.querySelectorAll<HTMLElement>(".neo-layer-item")].find(
    (element) => element.querySelector(".neo-layer-name")?.textContent === name,
  )!;
const alpha = (name: string) => item(name).querySelector(".neo-layer-alpha")!.textContent;
const selectLayer = (name: string) => item(name).querySelector<HTMLElement>(".neo-layer-name")!.click();

describe("上端のバー", () => {
  it("「投稿」「窓」「進む」「戻る」「塗潰し」をこの順で並べる", () => {
    expect([...document.querySelectorAll("#neo-topbar button")].map((element) => element.textContent)).toEqual([
      "投稿",
      "窓",
      "進む",
      "戻る",
      "塗潰し",
    ]);
  });
});

describe("取り消しとやり直し", () => {
  it("戻る 2 回と進む 1 回で 2 本になる", () => {
    line(10);
    line(20);
    line(30);
    undo();
    undo();
    redo();
    expect(lines(10, 20, 30)).toEqual([10, 20]);
  });

  it.each([
    [{ key: "z", ctrlKey: true }, { key: "y", ctrlKey: true }],
    [{ key: "u", ctrlKey: true }, { key: "z", ctrlKey: true, altKey: true }],
  ])("キーボード %o で取り消し、%o でやり直す", (undoKey, redoKey) => {
    line(10);
    key(undoKey.key, undoKey);
    expect(lines(10)).toEqual([]);
    key(redoKey.key, redoKey);
    expect(lines(10)).toEqual([10]);
  });

  it("修飾キー無しや入力欄のフォーカス中は取り消さない", () => {
    line(10);
    key("z");
    const input = document.createElement("input");
    document.body.append(input);
    key("z", { ctrlKey: true }, input);
    expect(lines(10)).toEqual([10]);
  });

  it("取り消した後に描くと、やり直せない", () => {
    line(10);
    line(20);
    undo();
    line(30);
    redo();
    expect(lines(10, 20, 30)).toEqual([10, 30]);
  });

  it("取り消す操作が無ければ何もしない", () => {
    line(10);
    undo();
    undo();
    redo();
    redo();
    expect(lines(10)).toEqual([10]);
  });
});

describe("取り消せる操作", () => {
  beforeEach(() => row().click());

  it("選択中でないレイヤーへの線も取り消し、選択は変えない", () => {
    line(10);
    selectLayer("レイヤー1");
    line(20);
    selectLayer("レイヤー0");
    undo();
    expect(lines(10, 20)).toEqual([10]);
    expect(row().textContent).toBe("レイヤー0");
  });

  it("不透明度の変更を取り消し、線は残す", () => {
    line(10);
    const bar = item("レイヤー0").querySelector<HTMLElement>(".neo-layer-alpha")!;
    pointer(bar, "pointerdown", 30, 5);
    pointer(bar, "pointermove", 48, 5);
    pointer(bar, "pointerup", 48, 5);
    undo();
    expect(alpha("レイヤー0")).toBe("100%");
    expect(lines(10)).toEqual([10]);
  });

  it("表示の丸とレイヤーの行の右クリックを取り消す", () => {
    item("レイヤー0").querySelector<HTMLElement>(".neo-layer-visible")!.click();
    undo();
    expect(alpha("レイヤー0")).toBe("100%");
    row().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    undo();
    expect(alpha("レイヤー0")).toBe("100%");
    redo();
    expect(alpha("レイヤー0")).toBe("0%");
  });

  it("レイヤーの選択は取り消さない", () => {
    line(10);
    selectLayer("レイヤー1");
    undo();
    expect(row().textContent).toBe("レイヤー1");
    expect(lines(10)).toEqual([]);
  });
});

describe("記録を消す操作", () => {
  it.each(["新規レイヤー", "削除"])("%s の後は取り消せない", (label) => {
    vi.stubGlobal("confirm", () => true);
    line(10);
    row().click();
    document.querySelector<HTMLElement>(".neo-layer-menu")!.click();
    [...document.querySelectorAll<HTMLElement>(".neo-menu-item")].find((element) => element.textContent === label)!.click();
    undo();
    expect(lines(10)).toEqual(label === "削除" ? [] : [10]);
    // 削除では線ごとレイヤーが消えるので、記録が消えたことはやり直せないことで確かめる
    redo();
    expect(lines(10)).toEqual(label === "削除" ? [] : [10]);
  });
});

describe("取り消せる回数", () => {
  it("undo=5, undo_in_mg=1 では 4 回まで", () => {
    boot({ undo: "5", undo_in_mg: "1" });
    const ys = [10, 20, 30, 40, 50, 60, 70, 80, 90];
    ys.forEach(line);
    ys.forEach(() => undo());
    expect(lines(...ys)).toEqual([10, 20, 30, 40, 50]);
  });

  it("既定では 89 回まで", () => {
    const ys = Array.from({ length: 91 }, (_, index) => 2 + index * 3);
    ys.forEach(line);
    ys.forEach(() => undo());
    expect(lines(...ys)).toEqual([2, 5]);
  });
});
