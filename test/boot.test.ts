import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";

/** キャンバスに書き込まれた画像 */
let shown: ImageData | null;
/** 書き込まれた画像の色の種類（`#rrggbb`） */
const shownColors = () => {
  const colors = new Set<string>();
  const data = shown!.data;
  for (let i = 0; i < data.length; i += 4) {
    colors.add(`#${[...data.slice(i, i + 3)].map((value) => value.toString(16).padStart(2, "0")).join("")}`);
  }
  return [...colors];
};

beforeEach(() => {
  shown = null;
  const ctx = {
    putImageData(image: ImageData) {
      shown = image;
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D,
  );
  Neo.params = undefined;
  Neo.param = undefined;
  document.body.innerHTML = "";
});

afterEach(() => {
  vi.restoreAllMocks();
  delete window.paintBBSCallback;
  delete document.paintbbs;
});

const boot = (html: string) => {
  document.body.innerHTML = html;
  expect(Neo.init()).toBe(true);
  Neo.start();
};

const container = () => document.getElementById("neo-container") as HTMLElement;
const canvas = () => document.getElementById("neo-canvas") as HTMLCanvasElement;

describe("起動対象の検出", () => {
  it("applet-dummy タグを検出する", () => {
    document.body.innerHTML = '<applet-dummy name="paintbbs"></applet-dummy>';
    expect(Neo.init()).toBe(true);
  });

  it("applet タグを検出する", () => {
    document.body.innerHTML = '<applet name="paintbbs"></applet>';
    expect(Neo.init()).toBe(true);
  });

  it("クラス指定の要素を検出する", () => {
    document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
    expect(Neo.init()).toBe(true);
  });

  it("起動対象が無ければ false を返しページを変更しない", () => {
    const html = '<applet-dummy name="other"></applet-dummy><div class="neo-applet"></div>';
    document.body.innerHTML = html;
    expect(Neo.init()).toBe(false);
    expect(document.body.innerHTML).toBe(html);
  });
});

describe("起動パラメータの読み込み", () => {
  it("param タグから読み込む", () => {
    document.body.innerHTML =
      '<applet-dummy name="paintbbs"><param name="image_width" value="400"></applet-dummy>';
    Neo.init();
    expect(Neo.config["image_width"]).toBe("400");
  });

  it("Neo.params を優先する", () => {
    document.body.innerHTML =
      '<applet-dummy name="paintbbs"><param name="image_width" value="400"></applet-dummy>';
    Neo.params = { paintbbs: { image_width: 200 } };
    Neo.init();
    expect(Neo.config["image_width"]).toBe("200");
  });

  it("Neo.param も使える", () => {
    document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
    Neo.param = { paintbbs: { image_height: 250 } };
    Neo.init();
    expect(Neo.config["image_height"]).toBe("250");
  });

  it("5 桁の色指定を 6 桁にする", () => {
    document.body.innerHTML =
      '<applet-dummy name="paintbbs"><param name="color_bk" value="#12345"></applet-dummy>';
    Neo.init();
    expect(Neo.config["color_bk"]).toBe("#012345");
  });

  it("真偽値を小文字にする", () => {
    Neo.params = { paintbbs: { neo_confirm_unload: "TRUE", poo: false } };
    document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
    Neo.init();
    expect(Neo.config["neo_confirm_unload"]).toBe("true");
    expect(Neo.config["poo"]).toBe("false");
  });
});

describe("アプレットサイズ", () => {
  it("width / height 属性から決める", () => {
    boot('<applet-dummy name="paintbbs" width="520" height="460"></applet-dummy>');
    expect(container().style.width).toBe("520px");
    expect(container().style.height).toBe("460px");
  });

  it("data 属性を優先する", () => {
    boot('<applet-dummy name="paintbbs" width="520" height="460" data-width="600"></applet-dummy>');
    expect(container().style.width).toBe("600px");
    expect(container().style.height).toBe("460px");
  });

  it("指定が無ければ 450×470", () => {
    boot('<div class="neo-applet-paintbbs"></div>');
    expect(container().style.width).toBe("450px");
    expect(container().style.height).toBe("470px");
  });
});

describe("キャンバスの生成", () => {
  it("指定サイズのキャンバスを image_bkcolor で塗る", () => {
    boot(
      '<applet-dummy name="paintbbs">' +
        '<param name="image_width" value="400">' +
        '<param name="image_height" value="250">' +
        '<param name="image_bkcolor" value="#ffeedd">' +
        "</applet-dummy>",
    );
    expect(canvas().width).toBe(400);
    expect(canvas().height).toBe(250);
    expect([shown?.width, shown?.height]).toEqual([400, 250]);
    expect(shownColors()).toEqual(["#ffeedd"]);
  });

  it("指定が無ければ白い 300×300", () => {
    boot('<div class="neo-applet-paintbbs"></div>');
    expect(canvas().width).toBe(300);
    expect(canvas().height).toBe(300);
    expect([shown?.width, shown?.height]).toEqual([300, 300]);
    expect(shownColors()).toEqual(["#ffffff"]);
  });

  it("キャンバスは描画画面の中にある", () => {
    boot('<div class="neo-applet-paintbbs"></div>');
    expect(container().contains(canvas())).toBe(true);
  });
});

describe("起動対象の置き換え", () => {
  it("起動対象の位置に描画画面を置き、起動対象を取り除く", () => {
    boot('<p id="before"></p><applet-dummy name="paintbbs"></applet-dummy><p id="after"></p>');
    expect(document.querySelector("applet-dummy")).toBeNull();
    const neo = document.getElementById("NEO");
    expect(neo?.previousElementSibling?.id).toBe("before");
    expect(neo?.nextElementSibling?.id).toBe("after");
  });

  it("背景色は color_bk", () => {
    boot('<applet-dummy name="paintbbs"><param name="color_bk" value="#aabbcc"></applet-dummy>');
    expect(container().style.backgroundColor).toBe("#aabbcc");
  });

  it("格子の色は color_bk2、無ければ #bbbbff", () => {
    const grid = () => document.getElementById("neo-container")!.style.getPropertyValue("--neo-grid");
    boot('<applet-dummy name="paintbbs"><param name="color_bk2" value="#556677"></applet-dummy>');
    expect(grid()).toBe("#556677");
    boot('<applet-dummy name="paintbbs"></applet-dummy>');
    expect(grid()).toBe("#bbbbff");
  });

  it("color_bk が無ければ #ccccff", () => {
    boot('<div class="neo-applet-paintbbs"></div>');
    expect(container().style.backgroundColor).toBe("#ccccff");
  });
});

describe("開始通知", () => {
  it("paintBBSCallback('start') を呼び document.paintbbs に Neo を設定する", () => {
    const callback = vi.fn();
    window.paintBBSCallback = callback;
    boot('<applet-dummy name="paintbbs"></applet-dummy>');
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith("start");
    expect(document.paintbbs).toBe(Neo);
  });
});
