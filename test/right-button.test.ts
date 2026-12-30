import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

let shown: ImageData | undefined;
const query = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const right = () => document.getElementById("neo-right") as HTMLButtonElement | null;
const tip = (n: number) => query(`#neo-palette .neo-color-tip:nth-child(${n})`);
/** 押して離し、ブラウザと同じく最後に click を送る */
const press = (target: HTMLElement, x = 0, y = 0) => {
  for (const type of ["pointerdown", "pointerup"]) {
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1 }));
  }
  target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
};
const pixel = (x: number, y: number) => {
  const index = (y * 300 + x) * 4;
  return shown ? [...shown.data.slice(index, index + 3)] : [255, 255, 255];
};
const fire = (target: HTMLElement, type: string, x = 0, y = 0) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1 }));
const labels = () => [...document.querySelectorAll(".neo-slider-bar")].slice(0, 3).map((bar) => bar.textContent);

const boot = (touch: number, params: Record<string, string> = {}) => {
  Object.defineProperty(navigator, "maxTouchPoints", { value: touch, configurable: true });
  Neo.params = { paintbbs: params };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  query("#neo-canvas").getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
};

beforeEach(() => {
  shown = undefined;
  // happy-dom には無い
  vi.stubGlobal("visualViewport", Object.assign(new EventTarget(), { offsetLeft: 0, offsetTop: 0, width: 400, height: 700 }));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
    return {
      putImageData: (image: ImageData) => {
        if (this.id === "neo-canvas") shown = image;
      },
    } as unknown as CanvasRenderingContext2D;
  });
  boot(5);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (navigator as { maxTouchPoints?: number }).maxTouchPoints;
});

describe("「右」ボタン", () => {
  it("タッチできる端末か、指定したときだけ表示する", () => {
    expect(right()?.textContent).toBe("右");
    boot(0);
    expect(right()).toBeNull();
    boot(0, { neo_show_right_button: "true" });
    expect(right()).not.toBeNull();
  });

  it("次の 1 回だけキャンバスの色を拾い、その後は描く", () => {
    press(tip(5));
    press(query("#neo-canvas"), 20, 20);
    press(tip(8));
    press(right()!);
    expect(right()!.getAttribute("aria-pressed")).toBe("true");
    press(query("#neo-canvas"), 20, 20);
    expect(labels()).toEqual(["R250", "G150", "B150"]);
    expect(right()!.getAttribute("aria-pressed")).toBe("false");
    press(query("#neo-canvas"), 50, 50);
    expect(pixel(50, 50)).toEqual([250, 150, 150]);
  });

  it("パレット、マスク、スライダー、レイヤーの行で、右クリックの動作だけをする", () => {
    press(tip(5));
    press(right()!);
    press(tip(8));
    expect(tip(8).style.backgroundColor).toBe("#fa9696");
    expect(tip(5).classList.contains("neo-selected")).toBe(true);

    press(right()!);
    press(query("#neo-mask"));
    expect(query(".neo-mask-color").style.backgroundColor).toBe("#fa9696");
    expect(document.querySelector(".neo-list")).toBeNull();

    press(right()!);
    press(query("#neo-slider-a .neo-slider-bar"));
    expect(labels()[0]).toMatch(/^H/);
    expect(query("#neo-slider-a").textContent).toBe("A255");

    press(right()!);
    press(query(".neo-pen-slot:nth-child(3)"));
    expect(query(".neo-pen-slot:nth-child(3)").style.backgroundColor).toBe("#fa9696");
    expect(query("#neo-tool0").classList.contains("neo-selected")).toBe(true);

    press(right()!);
    press(query("#neo-layer"));
    expect(query("#neo-layer").classList.contains("neo-hidden")).toBe(true);
    expect(document.getElementById("neo-layer-window")).toBeNull();
  });

  it("click が届く前に次を押しても間に合い、キーボードでも押せる", () => {
    press(tip(5));
    for (const type of ["pointerdown", "pointerup"]) right()!.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1 }));
    press(tip(8));
    expect(tip(8).style.backgroundColor).toBe("#fa9696");
    right()!.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    expect(right()!.getAttribute("aria-pressed")).toBe("true");
  });

  it("ほかのボタンは普段どおりに働いて解除し、もう一度押しても解除する", () => {
    press(right()!);
    press(query("#neo-tool3"));
    expect(query("#neo-tool3").classList.contains("neo-selected")).toBe(true);
    expect(right()!.getAttribute("aria-pressed")).toBe("false");
    press(right()!);
    press(right()!);
    expect(right()!.getAttribute("aria-pressed")).toBe("false");
  });

  it("押し続けたときのブラウザのメニューで、二重に働かない", () => {
    press(right()!);
    const bar = query("#neo-slider-a .neo-slider-bar");
    bar.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 }));
    bar.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    bar.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1 }));
    expect(labels()[0]).toMatch(/^H/);
  });

  it("中断されても解除せず、もう一度押すと効く", () => {
    press(tip(5));
    press(right()!);
    fire(tip(8), "pointerdown");
    fire(tip(8), "pointercancel");
    expect(right()!.getAttribute("aria-pressed")).toBe("true");
    press(tip(8));
    expect(tip(8).style.backgroundColor).toBe("#fa9696");
    expect(right()!.getAttribute("aria-pressed")).toBe("false");
  });

  it("見えている画面の右端に置き、描画画面の右端が見えていればその外側に置く", () => {
    const viewport = Object.assign(new EventTarget(), { offsetLeft: 100, offsetTop: 50, width: 400, height: 700 });
    vi.stubGlobal("visualViewport", viewport);
    boot(5);
    let edge = 558;
    query("#neo-container").getBoundingClientRect = () => new DOMRect(8, 0, edge - 8, 500);
    Object.defineProperties(right()!, { offsetWidth: { value: 44 }, offsetHeight: { value: 44 } });
    viewport.dispatchEvent(new Event("resize"));
    expect(right()!.style.left).toBe("456px");
    edge = 300;
    viewport.dispatchEvent(new Event("scroll"));
    expect(right()!.style.left).toBe("300px");
  });

  it("上下にドラッグすると画面の中で動き、押したことにならない", () => {
    Object.defineProperties(right()!, { offsetWidth: { value: 44 }, offsetHeight: { value: 44 } });
    const drag = (y: number) => {
      fire(right()!, "pointerdown", 380, 300);
      fire(right()!, "pointermove", 380, y);
      fire(right()!, "pointerup", 380, y);
    };
    drag(-900);
    expect(right()!.style.top).toBe("0px");
    drag(5000);
    expect(right()!.style.top).toBe("656px");
    expect(right()!.getAttribute("aria-pressed")).toBe("false");
    drag(305);
    expect(right()!.style.top).toBe("656px");
    expect(right()!.getAttribute("aria-pressed")).toBe("true");
  });
});
