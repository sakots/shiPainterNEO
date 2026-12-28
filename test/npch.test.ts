import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";
import { decodeNpch, encodeNpch, type SavedLayers } from "../src/npch";
import { navigation } from "../src/upload";

const saved = (): SavedLayers => ({
  current: 1,
  created: 5,
  layers: [
    { name: "下", alpha: 255, mode: "normal", pixels: new Uint8ClampedArray([250, 150, 150, 255, 255, 255, 255, 0]) },
    { name: "上", alpha: 128, mode: "multiply", pixels: new Uint8ClampedArray([1, 2, 3, 7, 128, 128, 255, 200]) },
  ],
});

describe("npch の作成と読み込み", () => {
  it("ごく薄い画素の色も含めて、そのまま戻る", async () => {
    expect(await decodeNpch(await encodeNpch(saved(), 2, 1), 2, 1)).toEqual(saved());
  });

  it("壊れたファイル、大きさの違うファイル、おかしな値は読み込まない", async () => {
    const file = await encodeNpch(saved(), 2, 1);
    await expect(decodeNpch(file, 1, 2)).rejects.toThrow();
    await expect(decodeNpch(file.slice(0, 6), 2, 1)).rejects.toThrow();
    await expect(decodeNpch(file.slice(0, -12), 2, 1)).rejects.toThrow();
    await expect(decodeNpch(new TextEncoder().encode("<!DOCTYPE html><p>404</p>"), 2, 1)).rejects.toThrow();
    for (const change of [
      (s: SavedLayers) => (s.current = 2),
      (s: SavedLayers) => (s.layers[0]!.alpha = 256),
      (s: SavedLayers) => (s.layers[0]!.mode = "constructor" as never),
      (s: SavedLayers) => (s.layers = []),
      // 見出しから決まる長さより多く展開される
      (s: SavedLayers) => (s.layers[0]!.pixels = new Uint8ClampedArray(1 << 20)),
    ]) {
      const broken = saved();
      change(broken);
      await expect(decodeNpch(await encodeNpch(broken, 2, 1), 2, 1)).rejects.toThrow();
    }
  });
});

describe("投稿と再開", () => {
  let shown: ImageData;
  let fetchMock: ReturnType<typeof vi.fn>;
  const pixel = (x: number) => Array.from(shown.data.slice(x * 4, x * 4 + 3));
  const button = (label: string) =>
    [...document.querySelectorAll<HTMLButtonElement>("#neo-topbar button")].find((b) => b.textContent === label)!;
  const started = vi.fn();
  const boot = async (params: Record<string, string>) => {
    started.mockClear();
    window.paintBBSCallback = (value) => (value === "start" ? started() : undefined);
    Neo.params = { paintbbs: { image_width: "2", image_height: "1", url_save: "save.cgi", neo_send_with_formdata: "true", ...params } };
    document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
    Neo.init();
    Neo.start();
    await vi.waitFor(() => expect(started).toHaveBeenCalledTimes(1));
  };
  const serve = (file: Uint8Array | null) =>
    fetchMock.mockImplementation(async () => (file ? new Response(file as BodyInit) : new Response("", { status: 404 })));

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
      return (this.id === "neo-canvas" ? { putImageData: (image: ImageData) => (shown = image) } : {
        drawImage() {},
        getImageData: () => new ImageData(new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 0, 0]), 2, 1),
      }) as unknown as CanvasRenderingContext2D;
    });
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback) => callback(new Blob(["png"])));
    vi.spyOn(HTMLImageElement.prototype, "decode").mockResolvedValue(undefined);
    vi.spyOn(navigation, "go").mockImplementation(() => {});
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("confirm", vi.fn(() => true));
    vi.stubGlobal("alert", vi.fn());
  });
  afterEach(() => {
    delete window.paintBBSCallback;
    Neo.params = undefined;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("復元したレイヤーを投稿すると、同じ構成のファイルが送られる", async () => {
    serve(await encodeNpch(saved(), 2, 1));
    await boot({ pch_file: "img/1.npch", image_canvas: "img/1.png", thumbnail_type: "animation", neo_record_steps: "false" });
    expect(fetchMock.mock.calls[0]![0]).toBe(new URL("img/1.npch", location.href).href);
    // 右の画素: 白に (128,128,255)・不透明度 200/255 を乗算、レイヤーの不透明度 128/255
    expect(pixel(1)).toEqual([206, 206, 255]);
    expect(document.querySelector("#neo-layer")!.textContent).toBe("上");
    expect(window.alert).not.toHaveBeenCalled();

    fetchMock.mockResolvedValue(new Response("ok"));
    button("投稿").click();
    await vi.waitFor(() => expect(navigation.go).toHaveBeenCalled());
    const form = fetchMock.mock.calls[1]![1].body as FormData;
    const sent = new Uint8Array(await (form.get("pch") as Blob).arrayBuffer());
    expect(await decodeNpch(sent, 2, 1)).toEqual(saved());
  });

  it("読み込めなければ知らせて、image_canvas の絵で起動する", async () => {
    for (const file of [null, new Uint8Array([1, 2, 3])]) {
      vi.mocked(window.alert).mockClear();
      serve(file);
      await boot({ pch_file: "1.npch", image_canvas: "1.png" });
      expect(window.alert).toHaveBeenCalledTimes(1);
      expect(pixel(0)).toEqual([255, 0, 0]);
      expect(document.querySelector("#neo-layer")!.textContent).toBe("レイヤー0");
    }
  });

  it("既定の形式では、PNG の後ろに長さとファイルを続ける", async () => {
    await boot({ thumbnail_type: "animation", neo_send_with_formdata: "false" });
    fetchMock.mockResolvedValue(new Response("ok"));
    button("投稿").click();
    await vi.waitFor(() => expect(navigation.go).toHaveBeenCalled());
    const body = new Uint8Array(await (fetchMock.mock.calls[0]![1].body as Blob).arrayBuffer());
    const head = "S0000000000000003\r\npng";
    expect(new TextDecoder().decode(body.slice(0, head.length))).toBe(head);
    const file = body.slice(head.length + 8);
    expect(new TextDecoder().decode(body.slice(head.length, head.length + 8))).toBe(String(file.length).padStart(8, "0"));
    expect((await decodeNpch(file, 2, 1)).layers).toHaveLength(2);
  });

  it("上限を超えるか圧縮できないときは確認し、断ると送らず、了承すると絵だけを送る", async () => {
    for (const setUp of [
      () => boot({ thumbnail_type: "animation", neo_max_pch: "0.00001" }),
      async () => {
        vi.stubGlobal("CompressionStream", undefined);
        await boot({ thumbnail_type: "animation" });
      },
    ]) {
      fetchMock.mockReset().mockResolvedValue(new Response("ok"));
      vi.mocked(window.confirm).mockReset().mockReturnValueOnce(true).mockReturnValueOnce(false).mockReturnValue(true);
      await setUp();
      button("投稿").click();
      await vi.waitFor(() => expect(window.confirm).toHaveBeenCalledTimes(2));
      await vi.waitFor(() => expect(button("投稿").disabled).toBe(false));
      expect(fetchMock).not.toHaveBeenCalled();
      button("投稿").click();
      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
      expect((fetchMock.mock.calls[0]![1].body as FormData).has("pch")).toBe(false);
    }
  });
});

it("復元した上のレイヤーを塗潰しても、下のレイヤーは変わらない", async () => {
  const layer = (name: string, color: number[]) =>
    ({ name, alpha: 255, mode: "normal" as const, pixels: new Uint8ClampedArray([...color, ...color]) });
  const file = await encodeNpch({ current: 1, created: 2, layers: [layer("下", [9, 9, 9, 255]), layer("上", [8, 8, 8, 255])] }, 2, 1);
  const { layers } = await decodeNpch(file, 2, 1);
  new Uint32Array(layers[1]!.pixels.buffer).fill(0);
  expect(Array.from(layers[0]!.pixels)).toEqual([9, 9, 9, 255, 9, 9, 9, 255]);
});
