import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

const boot = (params: Record<string, string> = {}) => {
  Neo.params = { paintbbs: params };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  // レイヤーウインドウを開く
  row().click();
};

/** ブラウザの確認ダイアログの答えを決める */
const answer = (ok: boolean) => {
  const confirm = vi.fn(() => ok);
  vi.stubGlobal("confirm", confirm);
  return confirm;
};

beforeEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  boot();
});

const row = () => document.getElementById("neo-layer") as HTMLElement;
const win = () => document.getElementById("neo-layer-window") as HTMLElement;
const menuButton = () => win().querySelector<HTMLElement>(".neo-layer-menu")!;
const menuList = () => win().querySelector<HTMLElement>(".neo-list");
const menuLabels = () => [...(menuList()?.children ?? [])].map((item) => item.textContent);
const names = () => [...win().querySelectorAll(".neo-layer-name")].map((element) => element.textContent);
const selected = () => win().querySelector(".neo-layer-item.neo-selected .neo-layer-name")?.textContent;
const select = (name: string) =>
  [...win().querySelectorAll<HTMLElement>(".neo-layer-name")].find((element) => element.textContent === name)!.click();
/** メニューを開いて `label` の項目を実行する */
const run = (label: string) => {
  menuButton().click();
  [...menuList()!.children].find((item) => item.textContent === label)!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
};
const dialog = () => document.getElementById("neo-layer-property");
const nameInput = () => dialog()!.querySelector("input")!;
const modeSelect = () => dialog()!.querySelector("select")!;

describe("メニューの開閉", () => {
  it("メニューボタンで項目・区切り線・プレビュー表示の一覧を開く", () => {
    expect(menuButton().textContent).toBe("メニュー");
    menuButton().click();
    expect(menuLabels()).toEqual(["新規レイヤー", "削除", "可視レイヤーの結合", "プロパティ", "", "プレビュー表示"]);
  });

  it("一覧の外を押すと閉じ、レイヤーは変わらない", () => {
    menuButton().click();
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    expect(menuList()).toBeNull();
    expect(names()).toEqual(["ﾚｲﾔｰ1", "ﾚｲﾔｰ0"]);
  });

  it("項目を実行すると閉じる", () => {
    run("新規レイヤー");
    expect(menuList()).toBeNull();
  });
});

describe("新規レイヤー", () => {
  it("一番上に通し番号の名前で追加し、選択は変えない", () => {
    run("新規レイヤー");
    run("新規レイヤー");
    expect(names()).toEqual(["ﾚｲﾔｰ3", "ﾚｲﾔｰ2", "ﾚｲﾔｰ1", "ﾚｲﾔｰ0"]);
    expect(selected()).toBe("ﾚｲﾔｰ0");
    expect(win().querySelector(".neo-layer-alpha")?.textContent).toBe("100%");
  });

  it("削除の後も同じ名前を作らない", () => {
    answer(true);
    run("新規レイヤー");
    select("ﾚｲﾔｰ2");
    run("削除");
    run("新規レイヤー");
    expect(names()).toEqual(["ﾚｲﾔｰ3", "ﾚｲﾔｰ1", "ﾚｲﾔｰ0"]);
  });
});

describe("削除", () => {
  it("確認して選択中のレイヤーを消し、同じ位置のレイヤーを選ぶ", () => {
    const confirm = answer(true);
    run("新規レイヤー");
    run("新規レイヤー");
    select("ﾚｲﾔｰ2");
    run("削除");
    expect(confirm).toHaveBeenCalledWith("ﾚｲﾔｰ2を削除しますか？");
    expect(names()).toEqual(["ﾚｲﾔｰ3", "ﾚｲﾔｰ1", "ﾚｲﾔｰ0"]);
    expect(selected()).toBe("ﾚｲﾔｰ3");
    expect(row().textContent).toBe("ﾚｲﾔｰ3");
  });

  it("一番上を消すとその下を選ぶ", () => {
    answer(true);
    select("ﾚｲﾔｰ1");
    run("削除");
    expect(names()).toEqual(["ﾚｲﾔｰ0"]);
    expect(selected()).toBe("ﾚｲﾔｰ0");
  });

  it("確認を取り消すと変わらない", () => {
    answer(false);
    run("削除");
    expect(names()).toEqual(["ﾚｲﾔｰ1", "ﾚｲﾔｰ0"]);
  });

  it("1 枚しか無いときは確認も出さない", () => {
    boot({ layer_count: "1" });
    const confirm = answer(true);
    run("削除");
    expect(confirm).not.toHaveBeenCalled();
    expect(names()).toEqual(["ﾚｲﾔｰ0"]);
  });

  it("消した後もレイヤーの行で切り替えられる", () => {
    answer(true);
    run("新規レイヤー");
    run("削除");
    row().click();
    expect([row().textContent, selected()]).toEqual(["ﾚｲﾔｰ2", "ﾚｲﾔｰ2"]);
    row().click();
    expect([row().textContent, selected()]).toEqual(["ﾚｲﾔｰ1", "ﾚｲﾔｰ1"]);
  });
});

describe("プロパティ", () => {
  it("名前と合成方法を了解で変え、開き直すと入っている", () => {
    run("プロパティ");
    expect(nameInput().value).toBe("ﾚｲﾔｰ0");
    expect([...modeSelect().options].map((option) => option.text)).toEqual(["ノーマル", "乗算", "反転"]);
    expect(modeSelect().selectedOptions[0]?.text).toBe("ノーマル");
    nameInput().value = "下書き";
    modeSelect().value = "multiply";
    dialog()!.querySelector<HTMLElement>(".neo-dialog-ok")!.click();
    expect(dialog()).toBeNull();
    expect(names()).toEqual(["ﾚｲﾔｰ1", "下書き"]);
    expect(row().textContent).toBe("下書き");
    run("プロパティ");
    expect([nameInput().value, modeSelect().selectedOptions[0]?.text]).toEqual(["下書き", "乗算"]);
  });

  it("× で閉じると変わらない", () => {
    run("プロパティ");
    nameInput().value = "下書き";
    dialog()!.querySelector<HTMLElement>(".neo-window-close")!.click();
    expect(dialog()).toBeNull();
    expect(names()).toEqual(["ﾚｲﾔｰ1", "ﾚｲﾔｰ0"]);
  });
});
