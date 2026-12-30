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

const row = () => document.getElementById("neo-layer") as HTMLElement;
const hidden = () => row().classList.contains("neo-hidden");
/** クリックを `count` 回して、そのたびの表示を返す */
const clickRow = (count: number) =>
  Array.from({ length: count }, () => {
    row().click();
    return row().textContent;
  });
/** 右クリックし、ブラウザのメニューが止められたかを返す */
const rightClick = () => !row().dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));

describe("レイヤーの行の表示", () => {
  it("保管ペンの下にあり、起動直後は レイヤー0 で斜線は無い", () => {
    expect(document.getElementById("neo-stored-pens")?.nextElementSibling).toBe(row());
    expect(row().textContent).toBe("レイヤー0");
    expect(hidden()).toBe(false);
  });
});

describe("レイヤーの数と切り替え", () => {
  it("初めてのクリックでは切り替えず、以後は既定の 2 枚で切り替える", () => {
    expect(clickRow(3)).toEqual(["レイヤー0", "レイヤー1", "レイヤー0"]);
  });

  it("layer_count で枚数を決める", () => {
    boot({ layer_count: "3" });
    expect(clickRow(4)).toEqual(["レイヤー0", "レイヤー1", "レイヤー2", "レイヤー0"]);
  });

  it.each(["0", "abc"])("layer_count が %s なら 2 枚", (count) => {
    boot({ layer_count: count });
    expect(clickRow(3)).toEqual(["レイヤー0", "レイヤー1", "レイヤー0"]);
  });
});

describe("表示・非表示の切り替え", () => {
  it("右クリックで斜線を引き、もう一度で消す", () => {
    expect(rightClick()).toBe(true);
    expect(hidden()).toBe(true);
    rightClick();
    expect(hidden()).toBe(false);
  });

  it("レイヤーごとに記憶する", () => {
    rightClick();
    clickRow(2);
    expect(hidden()).toBe(false);
    row().click();
    expect(hidden()).toBe(true);
  });
});
