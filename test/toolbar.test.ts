import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";
import { nextTool } from "./next-tool";

const boot = (params: Record<string, string> = {}) => {
  Neo.params = { paintbbs: params };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
};

beforeEach(() => {
  localStorage.clear();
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
      expect(menuItems().map((item) => item.textContent)).toEqual(["カラー", "テクスチャ", "フォント"]);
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
});

describe("保管ペン", () => {
  const slots = () => [...document.querySelectorAll<HTMLElement>("#neo-size + #neo-stored-pens > .neo-pen-slot")];
  const store = (slot: HTMLElement) => slot.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 }));
  const swatch = (n: number) => document.querySelectorAll<HTMLElement>("#neo-palette .neo-color-tip")[n]!.click();
  const bar = (name: string) => document.querySelector(`#neo-slider-${name} .neo-slider-bar`)!.textContent;
  const size = () => document.querySelector(".neo-size-view")!.textContent;

  it("初めから鉛筆と 2 つの消しゴムがあり、消しゴムでは色とマスクを変えない", () => {
    expect(slots().map((slot) => slot.textContent)).toEqual(["0", "4", "9"]);
    expect(document.querySelector("#neo-stored-pens")!.nextElementSibling!.id).toBe("neo-layer");
    swatch(4);
    choose(mask(), "マスク");
    for (const [index, value] of [[1, "4"], [2, "9"]] as const) {
      slots()[index]!.click();
      expect(tool(3).textContent).toBe("消しゴム");
      expect(selectedTools()).toEqual([3]);
      expect(size()).toBe(value);
      expect(bar("r")).toBe("R250");
    }
    slots()[0]!.click();
    expect(selectedTools()).toEqual([0]);
    expect([tool(0).textContent, size(), bar("r"), mask().textContent]).toEqual(["鉛筆", "0", "R0", "マスク"]);
  });

  it("右クリックで登録し、押すとツール・色・描画方法・A・サイズ・マスクを戻す", () => {
    choose(tool(0), "水彩");
    choose(draw(), "直線");
    choose(mask(), "逆マスク");
    swatch(4);
    document.querySelector<HTMLElement>(".neo-size-up")!.click();
    const before = [size(), bar("a")];
    const slot = slots()[2]!;
    store(slot);
    expect(slot.textContent).toBe(before[0]);
    expect(slot.style.backgroundColor).toBe("#fa9696");
    expect(selectedTools()).toEqual([0]);
    choose(tool(0), "鉛筆");
    choose(mask(), "通常");
    tool(1).click();
    swatch(0);
    slot.click();
    expect(toolLabels()[0]).toBe("水彩");
    expect(selectedTools()).toEqual([0]);
    expect([draw().textContent, mask().textContent, bar("r"), size(), bar("a")]).toEqual(["直線", "逆マスク", "R250", ...before]);
  });

  it("指で長押しすると登録し、短いタップや動かした指では登録しない", () => {
    vi.useFakeTimers();
    try {
      const slot = slots()[2]!;
      const touch = (type: string, clientX = 0) =>
        slot.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", clientX }));
      swatch(4);
      touch("pointerdown");
      vi.advanceTimersByTime(300);
      touch("pointerup");
      vi.advanceTimersByTime(500);
      expect(tool(3).classList.contains("neo-selected")).toBe(true);
      tool(0).click();
      touch("pointerdown");
      touch("pointermove", 30);
      vi.advanceTimersByTime(600);
      touch("pointerup", 30);
      expect(slot.textContent).toBe("9");
      touch("pointerdown");
      vi.advanceTimersByTime(600);
      expect(slot.style.backgroundColor).toBe("#fa9696");
      touch("pointerup");
      expect(selectedTools()).toEqual([0]);
      expect([slot.textContent, size(), bar("r")]).toEqual(["0", "0", "R250"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("▼で追加の枠を開き、＋を押して登録し、呼び出すと閉じる", () => {
    const more = byId("neo-pen-more");
    const extra = () => [...document.querySelectorAll<HTMLElement>(".neo-pen-list > .neo-pen-slot")];
    pointer(more, "pointerdown");
    pointer(more, "pointerup");
    expect(extra().map((slot) => slot.textContent)).toEqual(Array(12).fill("＋"));
    choose(tool(0), "ペン");
    // 別の一覧を開くと閉じる
    expect(extra()).toHaveLength(0);
    swatch(4);
    pointer(more, "pointerdown");
    pointer(more, "pointerup");
    extra()[7]!.click();
    expect(extra()).toHaveLength(0);
    pointer(more, "pointerdown");
    pointer(more, "pointerup");
    expect(extra()[7]!.textContent).toBe("1");
    store(extra()[8]!);
    expect(extra()[8]!.textContent).toBe("1");
    pointer(more, "pointerdown");
    expect(extra()).toHaveLength(0);
    slots()[0]!.click();
    // 押したまま選んで離す
    pointer(more, "pointerdown");
    pointer(extra()[7]!, "pointerup");
    expect(extra()).toHaveLength(0);
    expect([tool(0).textContent, size(), bar("r")]).toEqual(["ペン", "1", "R250"]);
  });

  describe("保存", () => {
    const KEY = "shi-painter-neo-pens-1";
    const openMore = () => pointer(byId("neo-pen-more"), "pointerdown");
    const extra = (index: number) => document.querySelectorAll<HTMLElement>(".neo-pen-list > .neo-pen-slot")[index]!;

    it("開き直しても登録が残り、Shift+クリックで最初の状態に戻る", () => {
      choose(tool(0), "ペン");
      choose(draw(), "線四角");
      swatch(4);
      store(slots()[1]!);
      openMore();
      extra(11).click();
      boot();
      expect(slots().map((slot) => slot.textContent)).toEqual(["0", "1", "9"]);
      openMore();
      expect(extra(10).textContent).toBe("＋");
      extra(11).click();
      expect([tool(0).textContent, draw().textContent, bar("r")]).toEqual(["ペン", "線四角", "R250"]);
      slots()[1]!.dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true }));
      expect(slots()[1]!.textContent).toBe("4");
      boot();
      expect(slots()[1]!.textContent).toBe("4");
      openMore();
      expect(extra(11).textContent).toBe("1");
    });

    it.each([[0, 6], [1, 5], [2, 4], [3, 4]])("系統 %i のどのツールも、登録して開き直した後に使える", (group, count) => {
      if (group !== 0) tool(group).click();
      const pens = [];
      for (let index = 0; index < count; index++) {
        if (index === 1 && draw().textContent) choose(draw(), "線楕円");
        pens.push([tool(group).textContent, draw().textContent, size(), bar("a")]);
        openMore();
        extra(index).click();
        nextTool(tool(group));
      }
      boot();
      for (const [index, pen] of pens.entries()) {
        slots()[group === 0 ? 1 : 0]!.click();
        openMore();
        extra(index).click();
        expect(selectedTools()).toEqual([group]);
        expect([tool(group).textContent, draw().textContent, size(), bar("a")]).toEqual(pen);
      }
    });

    it("ほかのタブで登録した枠を消さない", () => {
      store(slots()[0]!);
      const mine = localStorage.getItem(KEY)!;
      const other = JSON.parse(mine)[0];
      localStorage.setItem(KEY, JSON.stringify([null, null, { ...other, tool: { ...other.tool, size: 7 } }]));
      store(slots()[0]!);
      boot();
      expect(slots()[2]!.textContent).toBe("7");
    });

    it("使えない値の枠だけを最初の状態にする", () => {
      choose(tool(0), "水彩");
      store(slots()[0]!);
      const good = JSON.parse(localStorage.getItem(KEY)!)[0];
      const bad = [
        { ...good, tool: { ...good.tool, id: 99 } }, { ...good, tool: { ...good.tool, size: 200, maxSize: 254 } },
        { ...good, tool: { ...good.tool, alpha: "1" } }, { ...good, rgb: [1, 2] }, { ...good, extras: { ...good.extras, maskColor: "red" } },
        { ...good, extras: { ...good.extras, font: null } }, 3, "x", [],
      ];
      localStorage.setItem(KEY, JSON.stringify([good, null, null, ...bad, good]));
      boot();
      expect(slots()[0]!.textContent).toBe("12");
      openMore();
      expect(bad.map((_, index) => extra(index).textContent)).toEqual(bad.map(() => "＋"));
      expect(extra(bad.length).textContent).toBe("12");
      for (const broken of ["{", "null", "5"]) {
        localStorage.setItem(KEY, broken);
        boot();
        expect(slots().map((slot) => slot.textContent)).toEqual(["0", "4", "9"]);
      }
    });

    it("保存を禁じたブラウザでも起動し、開いている間は使える", () => {
      const deny = () => {
        throw new DOMException("denied", "SecurityError");
      };
      vi.spyOn(window, "localStorage", "get").mockImplementation(deny);
      try {
        boot();
        choose(tool(0), "水彩");
        store(slots()[0]!);
        expect(slots()[0]!.textContent).toBe("12");
      } finally {
        vi.mocked(Object.getOwnPropertyDescriptor(window, "localStorage")!.get!).mockRestore();
      }
    });
  });

  it("▼を押した指が少しずれて枠の上で離れても、開いたままで登録も呼び出しもしない", () => {
    const more = byId("neo-pen-more");
    const last = () => document.querySelector<HTMLElement>(".neo-pen-list > .neo-pen-slot:last-child")!;
    const touch = (target: EventTarget, type: string, clientY = 0) =>
      target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: "touch", clientY }));
    touch(more, "pointerdown");
    touch(last(), "pointerup", -9);
    expect(last().textContent).toBe("＋");
    last().click();
    expect(list()).toBeNull();
    touch(more, "pointerdown");
    touch(last(), "pointerup", -9);
    expect(last().textContent).toBe("0");
  });

  it("押したまま空の枠の上で離しても、登録しない", () => {
    pointer(byId("neo-pen-more"), "pointerdown");
    const first = document.querySelector<HTMLElement>(".neo-pen-list > .neo-pen-slot")!;
    pointer(first, "pointerup", 0, -90);
    expect(first.textContent).toBe("＋");
  });

  it("追加の枠は、キャンバスを押すと描かずに閉じる", () => {
    const pressed = vi.fn();
    const canvas = byId("neo-canvas");
    canvas.addEventListener("pointerdown", pressed);
    pointer(byId("neo-pen-more"), "pointerdown");
    pointer(byId("neo-pen-more"), "pointerup");
    pointer(canvas, "pointerdown");
    expect(list()).toBeNull();
    expect(pressed).not.toHaveBeenCalled();
  });

  it("消しゴム系を登録すると白で示し、後でサイズを変えても登録した値に戻る", () => {
    tool(3).click();
    choose(tool(3), "薄消し");
    store(slots()[0]!);
    expect(slots()[0]!.style.backgroundColor).toBe("#ffffff");
    document.querySelector<HTMLElement>(".neo-size-up")!.click();
    expect(size()).toBe("12");
    slots()[0]!.click();
    expect([tool(3).textContent, size()]).toEqual(["薄消し", "13"]);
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
  ])("系統 %i は、選択中のボタンの一覧から選ぶ", (group, names) => {
    if (group !== 0) tool(group).click();
    pointer(tool(group), "pointerdown");
    expect([...list()!.children].map((item) => item.textContent)).toEqual(names);
    pointer(document.body, "pointerup");
    expect(tool(group).textContent).toBe(names[0]);
    for (const name of [...names].reverse()) {
      choose(tool(group), name);
      expect(list()).toBeNull();
      expect(tool(group).textContent).toBe(name);
      expect(selectedTools()).toEqual([group]);
    }
  });

  it("未選択のボタンを押すと、一覧を開かず選択状態だけ移る", () => {
    pointer(tool(1), "pointerdown");
    expect(list()).toBeNull();
    pointer(tool(1), "pointerup");
    tool(1).click();
    expect(list()).toBeNull();
    expect(tool(1).textContent).toBe("覆い焼き");
    expect(selectedTools()).toEqual([1]);
  });

  it("他の系統から戻ると前の表示のまま選択される", () => {
    nextTool(tool(0));
    nextTool(tool(1));
    nextTool(tool(0));
    expect(tool(0).textContent).toBe("水彩");
    expect(selectedTools()).toEqual([0]);
  });
});

describe("描画方法", () => {
  it("ツールごとの初期値を表示する", () => {
    const seen: (string | null)[] = [];
    for (const group of [0, 1, 2, 3]) {
      if (group !== 0) nextTool(tool(group));
      const count = [6, 5, 4, 4][group] ?? 0;
      for (let i = 0; i < count; i++) {
        seen.push(draw().textContent);
        nextTool(tool(group));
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
    nextTool(tool(0));
    expect(draw().textContent).toBe("手書き");
    for (let i = 0; i < 5; i++) nextTool(tool(0));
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
    for (let i = 0; i < 4; i++) nextTool(tool(3));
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

  it("ツールは 1 回目のタップで選び、2 回目で一覧を開き、項目のタップで替える", () => {
    tap(tool(3));
    expect(selectedTools()).toEqual([3]);
    expect(list()).toBeNull();
    tap(tool(3));
    expect(tool(3).textContent).toBe("消しゴム");
    tap(item("四角消し"));
    expect(list()).toBeNull();
    expect(tool(3).textContent).toBe("四角消し");
    tap(tool(3));
    tap(tool(3));
    expect(list()).toBeNull();
    expect(tool(3).textContent).toBe("四角消し");
  });

  it("ツールの一覧を開いたまま別のツールを押すと、閉じてそのツールを選ぶ", () => {
    tap(tool(0));
    expect(list()).not.toBeNull();
    tap(tool(2));
    expect(list()).toBeNull();
    expect(selectedTools()).toEqual([2]);
    expect(toolLabels()).toEqual(["鉛筆", "覆い焼き", "コピー", "消しゴム"]);
  });

  it("別の一覧を開くと、前の一覧を閉じる", () => {
    tap(draw());
    tap(mask());
    expect(document.querySelectorAll(".neo-list")).toHaveLength(1);
    expect(list()!.children).toHaveLength(3);
  });

  it("一覧が開くボタンにだけ印を付ける", () => {
    const marked = () => [...document.querySelectorAll(".neo-has-list")].map((element) => element.id);
    const tools = ["neo-tool0", "neo-tool1", "neo-tool2", "neo-tool3"];
    expect(marked()).toEqual([...tools, "neo-color", "neo-draw", "neo-mask"]);
    for (let i = 0; i < 4; i++) nextTool(tool(3));
    expect(marked()).toEqual([...tools, "neo-color", "neo-mask"]);
  });
});

describe("ボタンの画像", () => {
  const icon = (element: Element) => element.querySelector("svg")?.innerHTML ?? null;

  it("ツールを切り替えると画像も変わる", () => {
    const pencil = icon(tool(0));
    nextTool(tool(0));
    expect(pencil).not.toBeNull();
    expect(icon(tool(0))).not.toBeNull();
    expect(icon(tool(0))).not.toBe(pencil);
  });

  it("19 ツールすべてに異なる画像がある", () => {
    const icons = new Set<string | null>();
    [6, 5, 4, 4].forEach((count, group) => {
      nextTool(tool(group));
      for (let i = 0; i < count; i++) {
        icons.add(icon(tool(group)));
        nextTool(tool(group));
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
    for (let i = 0; i < 4; i++) nextTool(tool(3));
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
    nextTool(tool(1));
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
