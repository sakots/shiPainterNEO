import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";
import { decodeNpch, type SavedLayers } from "../src/npch";
import { navigation } from "../src/upload";

const SIZE = 20;
let shown: ImageData;
let hidden = false;
let fetchMock: ReturnType<typeof vi.fn>;
const started = vi.fn();

const canvas = () => document.querySelector<HTMLCanvasElement>("#neo-canvas")!;
const button = (label: string) =>
  [...document.querySelectorAll<HTMLButtonElement>("#neo-topbar button")].find((b) => b.textContent === label)!;
const boot = async (params: Record<string, string> = {}) => {
  started.mockClear();
  vi.mocked(window.confirm).mockClear();
  Neo.params = { paintbbs: { image_width: `${SIZE}`, image_height: `${SIZE}`, neo_send_with_formdata: "true", thumbnail_type: "animation", ...params } };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
  await vi.waitFor(() => expect(started).toHaveBeenCalledTimes(1));
  canvas().getBoundingClientRect = () => new DOMRect(0, 0, SIZE, SIZE);
};
const pointer = (type: string, x: number, y: number) =>
  canvas().dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, clientX: x, clientY: y }));
const line = (y: number) => {
  pointer("pointerdown", 2, y);
  pointer("pointermove", 15, y);
  pointer("pointerup", 15, y);
};
const drawn = (y: number, x = 8) => shown.data[(y * SIZE + x) * 4] !== 255;
/** ページを離れようとして、確認が出るか */
const asksOnLeave = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
const isSaved = () => vi.waitFor(() => expect(asksOnLeave()).toBe(false));
const hide = () => {
  hidden = true;
  document.dispatchEvent(new Event("visibilitychange"));
  hidden = false;
};
const save = async () => {
  hide();
  await isSaved();
};
const answer = (value: boolean) => vi.mocked(window.confirm).mockReturnValue(value);
const submit = async (response: Response) => {
  fetchMock.mockResolvedValue(response);
  answer(true);
  button("投稿").click();
  await vi.waitFor(() => expect(vi.mocked(navigation.go).mock.calls.length + vi.mocked(window.alert).mock.calls.length).toBe(1));
};
const sent = async (): Promise<SavedLayers> => {
  const form = fetchMock.mock.calls[0]![1].body as FormData;
  return decodeNpch(new Uint8Array(await (form.get("pch") as Blob).arrayBuffer()), SIZE, SIZE);
};

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    { putImageData: (image: ImageData) => (shown = image) } as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback) => callback(new Blob(["png"])));
  vi.spyOn(navigation, "go").mockImplementation(() => {});
  fetchMock = vi.fn(async () => new Response("", { status: 404 }));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("confirm", vi.fn(() => true));
  vi.stubGlobal("alert", vi.fn());
  window.paintBBSCallback = (value) => (value === "start" ? started() : undefined);
});
afterEach(async () => {
  // 前のテストの描画画面が、保存前のまま残らないようにする
  await save().catch(() => {});
  vi.useRealTimers();
  delete window.paintBBSCallback;
  Neo.params = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("描いて開き直すと、確認してレイヤーと取り消しの記録ごと戻す", async () => {
  await boot();
  expect(window.confirm).not.toHaveBeenCalled();
  document.querySelector<HTMLElement>("#neo-layer")!.click();
  line(5);
  line(12);
  const layer = document.querySelector("#neo-layer")!.textContent;
  await save();

  await boot();
  expect(window.confirm).toHaveBeenCalledTimes(1);
  expect(vi.mocked(window.confirm).mock.calls[0]![0]).toContain("描きかけ");
  expect(document.querySelector("#neo-layer")!.textContent).toBe(layer);
  expect([drawn(5), drawn(12)]).toEqual([true, true]);
  button("戻る").click();
  expect([drawn(5), drawn(12)]).toEqual([true, false]);

  await submit(new Response("ok"));
  expect((await sent()).animation!.filter(({ type }) => type === "stroke")).toHaveLength(1);
});

it("断ると白紙で始め、描くまでは残し、描いたら新しい絵に置き換える", async () => {
  await boot();
  line(5);
  await save();
  answer(false);
  await boot();
  expect(drawn(5)).toBe(false);
  await save();
  await boot();
  expect(window.confirm).toHaveBeenCalledTimes(1);
  line(12);
  await save();
  answer(true);
  await boot();
  expect([drawn(5), drawn(12)]).toEqual([false, true]);
});

it("描いてから数秒で保存し、線の途中では保存しない", async () => {
  await boot();
  const put = vi.spyOn(IDBObjectStore.prototype, "put");
  const realTimeout = setTimeout;
  const wait = () => new Promise((resolve) => realTimeout(resolve, 50));
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  line(5);
  expect(asksOnLeave()).toBe(true);
  pointer("pointerdown", 2, 12);
  pointer("pointermove", 9, 12);
  vi.advanceTimersByTime(3000);
  hide();
  await wait();
  expect(put).not.toHaveBeenCalled();
  pointer("pointermove", 15, 12);
  pointer("pointerup", 15, 12);
  vi.advanceTimersByTime(3000);
  await wait();
  expect(put).toHaveBeenCalledTimes(1);
  expect(asksOnLeave()).toBe(false);
  vi.useRealTimers();
  await boot();
  expect([drawn(5), drawn(12, 14)]).toEqual([true, true]);
});

it("投稿できたら消し、失敗したら残す", async () => {
  await boot();
  line(5);
  await save();
  await submit(new Response("error\nだめです"));
  await boot();
  expect(window.confirm).toHaveBeenCalledTimes(1);

  vi.mocked(window.alert).mockClear();
  line(12);
  // 保存を待たずに投稿しても、確認を出さずに移れる
  await submit(new Response("ok"));
  expect(asksOnLeave()).toBe(false);
  await boot();
  expect(window.confirm).not.toHaveBeenCalled();
  expect(drawn(5)).toBe(false);
});

it("大きさ・続きの元の絵・ページが違えば別の絵として扱い、? から後ろは見ない", async () => {
  await boot({ pch_file: "img/1.npch?1" });
  line(5);
  await save();
  await boot({ pch_file: "img/2.npch" });
  expect(window.confirm).not.toHaveBeenCalled();
  await boot();
  expect(window.confirm).not.toHaveBeenCalled();
  await boot({ pch_file: "img/1.npch", image_height: "21" });
  expect(window.confirm).not.toHaveBeenCalled();
  fetchMock.mockClear();
  await boot({ pch_file: "img/1.npch?2" });
  expect(window.confirm).toHaveBeenCalledTimes(1);
  expect(fetchMock).not.toHaveBeenCalled();
  expect(drawn(5)).toBe(true);
});

it("7 日を過ぎた保存は消す", async () => {
  await boot();
  line(5);
  await save();
  const now = Date.now();
  const clock = vi.spyOn(Date, "now").mockReturnValue(now + 8 * 24 * 60 * 60 * 1000);
  await boot();
  expect(window.confirm).not.toHaveBeenCalled();
  clock.mockRestore();
  await boot();
  expect(window.confirm).not.toHaveBeenCalled();
});

it("neo_confirm_unload なら、保存できていても投稿するまで確認する", async () => {
  await boot({ neo_confirm_unload: "true" });
  expect(asksOnLeave()).toBe(false);
  line(5);
  hide();
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(asksOnLeave()).toBe(true);
  await submit(new Response("ok"));
  expect(asksOnLeave()).toBe(false);
});

it("保存を使えないブラウザーでも起動し、閉じる前に確認する", async () => {
  vi.stubGlobal("indexedDB", { open: () => { throw new Error("denied"); } });
  await boot();
  line(5);
  hide();
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(asksOnLeave()).toBe(true);
  await submit(new Response("ok"));
  expect(navigation.go).toHaveBeenCalled();
  expect(asksOnLeave()).toBe(false);
});

describe("手数と時間の確認", () => {
  const limits = { neo_emulate_security_error: "true", security_click: "2", security_url: "short.html", url_exit: "done.html" };
  const movedTo = () => vi.mocked(navigation.go).mock.calls.map(([url]) => url.split("/").pop());

  it("手数が足りなければ送らずに移り、開き直して足した分と合わせて投稿できる", async () => {
    await boot(limits);
    line(5);
    await submit(new Response("ok"));
    expect(movedTo()).toEqual(["short.html"]);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(asksOnLeave()).toBe(false);

    vi.mocked(navigation.go).mockClear();
    await boot(limits);
    expect(drawn(5)).toBe(true);
    line(12);
    await submit(new Response("ok"));
    expect(movedTo()).toEqual(["done.html"]);
  });

  it("取り消した操作は数え、続きから描く絵の前回までの操作は数えない", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1e12);
    await boot({ ...limits, send_header_count: "true", send_header_timer: "true", send_header_image_type: "true" });
    line(5);
    line(12);
    button("戻る").click();
    const callback = window.paintBBSCallback;
    window.paintBBSCallback = (mode) => mode === "header" ? "a=1" : callback?.(mode);
    now.mockReturnValue(1e12 + 3391);
    await submit(new Response("ok"));
    expect(movedTo()).toEqual(["done.html"]);
    const form = fetchMock.mock.calls[0]![1].body as FormData;
    expect(form.get("header")).toBe("timer=3391&count=2&image_type=png&a=1");
    const file = form.get("pch") as Blob;

    vi.mocked(navigation.go).mockClear();
    fetchMock.mockResolvedValueOnce(new Response(await file.arrayBuffer()));
    await boot({ ...limits, pch_file: "1.npch" });
    line(9);
    await submit(new Response("ok"));
    expect(movedTo()).toEqual(["short.html"]);
  });

  it("時間が足りなければ断り、開き直しても引き継ぐ", async () => {
    const timer = { ...limits, security_click: "", security_timer: "60" };
    const now = vi.spyOn(Date, "now").mockReturnValue(1e12);
    await boot(timer);
    line(5);
    now.mockReturnValue(1e12 + 59_000);
    await submit(new Response("ok"));
    expect(movedTo()).toEqual(["short.html"]);

    vi.mocked(navigation.go).mockClear();
    now.mockReturnValue(1e12 + 3_600_000);
    await boot(timer);
    now.mockReturnValue(1e12 + 3_601_000);
    await submit(new Response("ok"));
    expect(movedTo()).toEqual(["done.html"]);
  });

  it.each([{ neo_emulate_security_error: "false" }, { security_url: "" }])("%o なら確かめない", async (params) => {
    await boot({ ...limits, ...params });
    line(5);
    await submit(new Response("ok"));
    expect(movedTo()).toEqual(["done.html"]);
  });
});
