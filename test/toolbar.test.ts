import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

const boot = (params: Record<string, string> = {}) => {
  Neo.params = { paintbbs: params };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
};

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  boot();
});

const byId = (id: string) => document.getElementById(id) as HTMLElement;
const tool = (group: number) => byId(`neo-tool${group}`);
const draw = () => byId("neo-draw");
const mask = () => byId("neo-mask");
const toolLabels = () => [0, 1, 2, 3].map((group) => tool(group).textContent);
const selectedTools = () => [0, 1, 2, 3].filter((group) => tool(group).classList.contains("neo-selected"));
const list = () => document.querySelector<HTMLElement>(".neo-list");

const pointer = (target: EventTarget, type: string, x = 0, y = 0) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1 }));

/** ボタンを押して一覧を開き、`label` の項目（null なら一覧の外）で離す */
const choose = (button: HTMLElement, label: string | null) => {
  pointer(button, "pointerdown");
  const item = [...(list()?.children ?? [])].find((child) => child.textContent === label);
  pointer(item ?? document.body, "pointerup");
};

describe("カラーメニュー", () => {
  const color = () => byId("neo-color");
  const menuItems = () => [...document.querySelectorAll<HTMLButtonElement>(".neo-color-menu button")];
  const open = () => color().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 }));

  it("タッチで長押しして離してもカラーピッカーを開かず、選んだ項目だけを開く", () => {
    vi.useFakeTimers();
    try {
      const touch = (type: string) => color().dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch",
      }));
      touch("pointerdown");
      vi.advanceTimersByTime(550);
      touch("pointerup");
      expect(menuItems().map((item) => item.textContent)).toEqual(["カラー", "テクスチャ", "フォント", "保管ペン"]);
      expect(document.getElementById("neo-color-window")).toBeNull();
      menuItems()[1]!.click();
      expect(document.getElementById("neo-texture-window")).not.toBeNull();
      expect(menuItems()).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("長押しと判断する前に指を動かすと開かない", () => {
    vi.useFakeTimers();
    try {
      pointer(color(), "pointerdown");
      pointer(color(), "pointermove", 16);
      vi.advanceTimersByTime(550);
      pointer(color(), "pointerup", 16);
      expect(menuItems()).toHaveLength(0);
      expect(document.getElementById("neo-color-window")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("キーボードで開き、Escape で閉じてカラーにフォーカスが戻る", () => {
    color().focus();
    color().dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(document.activeElement).toBe(menuItems()[0]);
    menuItems()[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(menuItems()).toHaveLength(0);
    expect(document.activeElement).toBe(color());
  });

  it("保管ペンの登録で、別のツールから色・描画方法・A・サイズを戻せる", () => {
    tool(0).click();
    choose(draw(), "直線");
    document.querySelectorAll<HTMLElement>("#neo-palette .neo-color-tip")[4]!.click();
    document.querySelector<HTMLElement>(".neo-size-up")!.click();
    const size = document.querySelector(".neo-size-view")!.textContent;
    const alpha = document.querySelector("#neo-slider-a .neo-slider-bar")!.textContent;
    open();
    menuItems()[3]!.click();
    const slot = document.querySelector<HTMLButtonElement>("#neo-stored-pen-window .neo-pen-slot")!;
    byId("neo-store-pen").click();
    slot.click();
    tool(1).click();
    document.querySelectorAll<HTMLElement>("#neo-palette .neo-color-tip")[0]!.click();
    slot.click();
    expect(toolLabels()[0]).toBe("水彩");
    expect(selectedTools()).toEqual([0]);
    expect(draw().textContent).toBe("直線");
    expect(document.querySelector("#neo-slider-r .neo-slider-bar")!.textContent).toBe("R250");
    expect(document.querySelector("#neo-slider-a .neo-slider-bar")!.textContent).toBe(alpha);
    expect(document.querySelector(".neo-size-view")!.textContent).toBe(size);
  });
});

describe("ツールバーの表示", () => {
  it("起動直後は鉛筆・手書き・通常で、鉛筆が選択状態", () => {
    expect(byId("neo-toolbar").querySelector(".neo-window-title")?.textContent).toBe("ツールバー");
    expect(toolLabels()).toEqual(["鉛筆", "覆い焼き", "コピー", "消しゴム"]);
    expect(draw().textContent).toBe("手書き");
    expect(mask().textContent).toBe("通常");
    expect(selectedTools()).toEqual([0]);
  });
});

describe("ツールの系統と切り替え", () => {
  it.each([
    [0, ["鉛筆", "水彩", "エアブラシ", "ペン", "Ein", "モザイク"]],
    [1, ["覆い焼き", "焼き込み", "ぼかし", "ABC", "結合"]],
    [2, ["コピー", "左右反転", "上下反転", "傾け"]],
    [3, ["消しゴム", "薄消し", "四角消し", "全消し"]],
  ])("系統 %i は順に切り替わり、最後から先頭に戻る", (group, names) => {
    if (group !== 0) tool(group).click();
    const seen = [tool(group).textContent];
    for (let i = 0; i < names.length; i++) {
      tool(group).click();
      seen.push(tool(group).textContent);
    }
    expect(seen).toEqual([...names, names[0]]);
    expect(selectedTools()).toEqual([group]);
  });

  it("未選択のボタンを押すと表示はそのままで選択状態だけ移る", () => {
    tool(1).click();
    expect(tool(1).textContent).toBe("覆い焼き");
    expect(selectedTools()).toEqual([1]);
  });

  it("他の系統から戻ると前の表示のまま選択される", () => {
    tool(0).click();
    tool(1).click();
    tool(0).click();
    expect(tool(0).textContent).toBe("水彩");
    expect(selectedTools()).toEqual([0]);
  });
});

describe("描画方法", () => {
  it("ツールごとの初期値を表示する", () => {
    const seen: (string | null)[] = [];
    for (const group of [0, 1, 2, 3]) {
      if (group !== 0) tool(group).click();
      const count = [6, 5, 4, 4][group] ?? 0;
      for (let i = 0; i < count; i++) {
        seen.push(draw().textContent);
        tool(group).click();
      }
    }
    expect(seen).toEqual([
      ...["手書き", "手書き", "手書き", "曲線", "手書き", "手書き"],
      ...["手書き", "手書き", "手書き", "塗潰し", "四角"],
      ...["四角", "四角", "四角", "四角"],
      ...["手書き", "手書き", "四角", ""],
    ]);
  });

  it("一覧から選び、ツールごとに記憶する", () => {
    choose(draw(), "直線");
    expect(list()).toBeNull();
    expect(draw().textContent).toBe("直線");
    tool(0).click();
    expect(draw().textContent).toBe("手書き");
    for (let i = 0; i < 5; i++) tool(0).click();
    expect(tool(0).textContent).toBe("鉛筆");
    expect(draw().textContent).toBe("直線");
  });

  it("一覧には 9 種類が並ぶ", () => {
    pointer(draw(), "pointerdown");
    expect([...(list()?.children ?? [])].map((item) => item.textContent)).toEqual([
      "手書き", "曲線", "直線", "ベジェ", "四角", "線四角", "楕円", "線楕円", "塗潰し",
    ]);
  });

  it("一覧の外で離すと変わらない", () => {
    choose(draw(), null);
    expect(list()).toBeNull();
    expect(draw().textContent).toBe("手書き");
  });

  it("描画方法なしのツールでは一覧を開かない", () => {
    for (let i = 0; i < 4; i++) tool(3).click();
    pointer(draw(), "pointerdown");
    expect(list()).toBeNull();
  });
});

describe("タップで開く一覧", () => {
  const touch = (target: EventTarget, type: string, clientY = 0) =>
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", clientY }));
  const tap = (target: EventTarget) => {
    touch(target, "pointerdown");
    touch(target, "pointerup");
  };
  const item = (label: string) => [...list()!.children].find((element) => element.textContent === label)!;

  it("開いたままにし、項目を押すと選んで閉じる", () => {
    tap(draw());
    tap(item("直線"));
    expect(list()).toBeNull();
    expect(draw().textContent).toBe("直線");
    tap(mask());
    tap(item("逆マスク"));
    expect(mask().textContent).toBe("逆マスク");
  });

  it("指が少しずれて項目の上で離しても、開いたままにする", () => {
    touch(draw(), "pointerdown");
    touch(item("曲線"), "pointerup", 5);
    expect(list()).not.toBeNull();
    expect(draw().textContent).toBe("手書き");
  });

  it("同じボタンか外を押すと閉じ、キャンバスには描かない", () => {
    tap(mask());
    tap(mask());
    expect(list()).toBeNull();
    tap(draw());
    const pressed = vi.fn();
    const canvas = document.getElementById("neo-canvas")!;
    canvas.addEventListener("pointerdown", pressed);
    tap(canvas);
    expect(list()).toBeNull();
    expect(pressed).not.toHaveBeenCalled();
    tap(canvas);
    expect(pressed).toHaveBeenCalledOnce();
    expect(mask().textContent).toBe("通常");
  });

  it("別の一覧を開くと、前の一覧を閉じる", () => {
    tap(draw());
    tap(mask());
    expect(document.querySelectorAll(".neo-list")).toHaveLength(1);
    expect(list()!.children).toHaveLength(3);
  });

  it("一覧が開くボタンにだけ印を付ける", () => {
    const marked = () => [...document.querySelectorAll(".neo-has-list")].map((element) => element.id);
    expect(marked()).toEqual(["neo-color", "neo-draw", "neo-mask"]);
    for (let i = 0; i < 4; i++) tool(3).click();
    expect(marked()).toEqual(["neo-color", "neo-mask"]);
  });
});

describe("ボタンの画像", () => {
  const icon = (element: Element) => element.querySelector("svg")?.innerHTML ?? null;

  it("ツールを切り替えると画像も変わる", () => {
    const pencil = icon(tool(0));
    tool(0).click();
    expect(pencil).not.toBeNull();
    expect(icon(tool(0))).not.toBeNull();
    expect(icon(tool(0))).not.toBe(pencil);
  });

  it("19 ツールすべてに異なる画像がある", () => {
    const icons = new Set<string | null>();
    [6, 5, 4, 4].forEach((count, group) => {
      tool(group).click();
      for (let i = 0; i < count; i++) {
        icons.add(icon(tool(group)));
        tool(group).click();
      }
    });
    icons.delete(null);
    expect(icons.size).toBe(19);
  });

  it("描画方法の一覧の 9 項目に異なる画像がある", () => {
    expect(icon(draw())).not.toBeNull();
    pointer(draw(), "pointerdown");
    const icons = new Set([...(list()?.children ?? [])].map(icon));
    icons.delete(null);
    expect(icons.size).toBe(9);
  });

  it("描画方法なしのツールでは画像を出さない", () => {
    for (let i = 0; i < 4; i++) tool(3).click();
    expect(icon(draw())).toBeNull();
  });
});

describe("マスク", () => {
  it("右クリックで現在の色をマスクの色にし、一覧は開かない", () => {
    const color = () => document.querySelector<HTMLElement>(".neo-mask-color")!.style.backgroundColor;
    expect(color()).toBe("#000000");
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(5)")!.click();
    mask().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 2 }));
    mask().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    expect(document.querySelector(".neo-list")).toBeNull();
    document.querySelector<HTMLElement>("#neo-palette .neo-color-tip:nth-child(8)")!.click();
    expect(color()).toBe("#fa9696");
  });

  it("一覧から選び、ツールを変えても変わらない", () => {
    pointer(mask(), "pointerdown");
    expect([...(list()?.children ?? [])].map((item) => item.textContent)).toEqual(["通常", "マスク", "逆マスク"]);
    pointer(document.body, "pointerup");
    choose(mask(), "マスク");
    tool(1).click();
    expect(mask().textContent).toBe("マスク");
  });
});

describe("ウインドウの移動", () => {
  it("タイトルをドラッグした量だけ移動する", () => {
    const container = document.getElementById("neo-container")!;
    vi.spyOn(container, "clientWidth", "get").mockReturnValue(500);
    vi.spyOn(container, "clientHeight", "get").mockReturnValue(500);
    const toolbar = byId("neo-toolbar");
    const title = toolbar.querySelector(".neo-window-title") as HTMLElement;
    const left = toolbar.offsetLeft;
    const top = toolbar.offsetTop;
    pointer(title, "pointerdown", 100, 100);
    pointer(title, "pointermove", 130, 150);
    pointer(title, "pointerup", 130, 150);
    expect(toolbar.style.left).toBe(`${left + 30}px`);
    expect(toolbar.style.top).toBe(`${top + 50}px`);
    pointer(title, "pointermove", 200, 200);
    expect(toolbar.style.left).toBe(`${left + 30}px`);
  });
});

describe("ツールバーの配色", () => {
  it("既定の配色", () => {
    expect(tool(0).style.backgroundColor).toBe("#e8dfae");
    expect(draw().style.backgroundColor).toBe("#f8daaa");
    expect(mask().style.color).toBe("#773333");
    expect(tool(3).style.borderColor).toBe("#000000");
    const title = byId("neo-toolbar").querySelector(".neo-window-title") as HTMLElement;
    expect(title.style.backgroundColor).toBe("#6666ff");
    expect(title.style.color).toBe("#ffffff");
  });

  it("パラメータで配色を変える", () => {
    boot({
      tool_color_button: "#123456",
      tool_color_button2: "#234567",
      tool_color_text: "#345678",
      tool_color_frame: "#456789",
      window_color_bar: "#56789a",
      window_color_bar_text: "#6789ab",
    });
    expect(tool(0).style.backgroundColor).toBe("#123456");
    expect(mask().style.backgroundColor).toBe("#234567");
    expect(tool(1).style.color).toBe("#345678");
    expect(draw().style.borderColor).toBe("#456789");
    const title = byId("neo-toolbar").querySelector(".neo-window-title") as HTMLElement;
    expect(title.style.backgroundColor).toBe("#56789a");
    expect(title.style.color).toBe("#6789ab");
  });
});

describe("操作の中断", () => {
  const bars = { "A のスライダー": "#neo-slider-a .neo-slider-bar", サイズ: ".neo-size-view" };

  it.each(Object.entries(bars))("%s は中断された後に動かしても変わらない", (_, selector) => {
    const bar = document.querySelector<HTMLElement>(selector)!;
    bar.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
    const fire = (type: string, at: number) =>
      bar.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: at, clientY: at, pointerId: 1 }));
    fire("pointerdown", 50);
    const value = bar.textContent;
    fire("pointercancel", 0);
    fire("pointermove", 90);
    expect(bar.textContent).toBe(value);
  });

  it("開いた一覧は選ばずに閉じる", () => {
    mask().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 }));
    document.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 1 }));
    expect(document.querySelector(".neo-list")).toBeNull();
    expect(mask().textContent).toBe("通常");
  });
});
