import { beforeEach, describe, expect, it, vi } from "vitest";
import { Neo } from "../src/neo";
import { navigation } from "../src/upload";

const PNG = new Uint8Array([137, 80, 78, 71]);
const submitButton = () => document.querySelector<HTMLButtonElement>("#neo-topbar button:nth-child(1)")!;
let fetchMock: ReturnType<typeof vi.fn>;
let go: ReturnType<typeof vi.spyOn>;

/** 起動パラメータを決めて起動する */
const boot = (params: Record<string, string> = {}) => {
  Neo.params = { paintbbs: { url_save: "save.cgi", url_exit: "exit.html", ...params } };
  document.body.innerHTML = '<div class="neo-applet-paintbbs"></div>';
  Neo.init();
  Neo.start();
};
/** 応答を決め、「投稿」を押して、ページを移るか結果を表示するまで待つ */
const submit = async (response: Response = new Response("ok")) => {
  fetchMock.mockResolvedValue(response);
  submitButton().click();
  await vi.waitFor(() => {
    const exited = vi.isMockFunction(Neo.handleExit) && vi.mocked(Neo.handleExit).mock.calls.length > 0;
    expect(exited || go.mock.calls.length > 0 || vi.mocked(window.alert).mock.calls.length > 0).toBe(true);
  });
};
const sentBody = async () => new Uint8Array(await (fetchMock.mock.calls[0]![1].body as Blob).arrayBuffer());
const bytes = (text: string) => new TextEncoder().encode(text);

beforeEach(() => {
  vi.restoreAllMocks();
  (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL("http://example.com/bbs/paint.html");
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    putImageData() {},
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback, type) => {
    callback(new Blob([PNG], { type: type! }));
  });
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("confirm", vi.fn(() => true));
  vi.stubGlobal("alert", vi.fn());
  go = vi.spyOn(navigation, "go").mockImplementation(() => {});
  delete window.paintBBSCallback;
  Neo.handleExit = undefined;
});

describe("投稿の確認", () => {
  it("確認を断ると送らない", () => {
    boot();
    vi.mocked(window.confirm).mockReturnValue(false);
    submitButton().click();
    expect(window.confirm).toHaveBeenCalledWith("絵を投稿しますか？");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("paintBBSCallback(\"check\") が true なら確認を出さずに送り、false なら送らない", async () => {
    boot();
    window.paintBBSCallback = (value) => (value === "check" ? "true" : undefined);
    await submit();
    expect(window.confirm).not.toHaveBeenCalled();

    boot();
    fetchMock.mockClear();
    window.paintBBSCallback = (value) => (value === "check" ? "false" : undefined);
    submitButton().click();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("送信中は「投稿」を押せない", () => {
    boot();
    // 応答が返らないまま送信中にしておく（対象は ES2020 なので Promise.withResolvers は使えない）
    fetchMock.mockReturnValue(new Promise<Response>(() => {}));
    submitButton().click();
    submitButton().click();
    expect(submitButton().disabled).toBe(true);
    return vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });
});

describe("送信の形式", () => {
  it("Java 版と同じ形式で url_save に送る", async () => {
    boot({ send_header: "foo=1&bar=2" });
    await submit();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("http://example.com/bbs/save.cgi");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "X-Requested-With": "PaintBBS" });
    expect(HTMLCanvasElement.prototype.toBlob).toHaveBeenCalledWith(expect.any(Function), "image/png");
    expect(await sentBody()).toEqual(new Uint8Array([...bytes("S00000011foo=1&bar=200000004\r\n"), ...PNG]));
  });

  it("header_magic と send_header_image_type に従う", async () => {
    boot({ send_header: "a=1", send_header_image_type: "true", header_magic: "P" });
    await submit();
    expect(await sentBody()).toEqual(new Uint8Array([...bytes("P00000018image_type=png&a=100000004\r\n"), ...PNG]));
  });

  it("paintBBSCallback(\"header\") の文字列を send_header より優先する", async () => {
    boot({ send_header: "a=1" });
    window.paintBBSCallback = (value) => (value === "header" ? "b=2" : undefined);
    await submit();
    expect(await sentBody()).toEqual(new Uint8Array([...bytes("S00000003b=200000004\r\n"), ...PNG]));
  });

  it.each([
    [{ send_header_count: "true", send_header_timer: "false" }, "count=0&"],
    [{ send_header_count: "false", send_header_timer: "true" }, "timer=3391&"],
  ])("拡張ヘッダに有効にした項目だけを付ける (%j)", async (flags, header) => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1e12);
    boot(flags);
    vi.mocked(window.confirm).mockImplementation(() => {
      now.mockReturnValue(1e12 + 3391);
      return true;
    });
    await submit();
    const size = String(bytes(header).length).padStart(8, "0");
    expect(await sentBody()).toEqual(new Uint8Array([...bytes(`S${size}${header}00000004\r\n`), ...PNG]));
  });

  it("neo_send_with_formdata なら FormData で送る", async () => {
    boot({ send_header: "a=1", neo_send_with_formdata: "true" });
    await submit();
    const form = fetchMock.mock.calls[0]![1].body as FormData;
    expect(form.get("header")).toBe("a=1");
    const picture = form.get("picture") as File;
    expect(new Uint8Array(await picture.arrayBuffer())).toEqual(PNG);
  });
});

describe("応答の扱い", () => {
  it("成功したら url_exit に移る", async () => {
    boot();
    await submit();
    expect(go).toHaveBeenCalledWith("http://example.com/bbs/exit.html");
  });

  it("url_exit が無ければ finish.cgi に移る", async () => {
    boot({ url_exit: "" });
    await submit();
    expect(go).toHaveBeenCalledWith("http://example.com/bbs/finish.cgi");
  });

  it("URL: で始まる応答ならその URL に移る", async () => {
    boot();
    await submit(new Response("URL:done.html?x=1"));
    expect(go).toHaveBeenCalledWith("http://example.com/bbs/done.html?x=1");
  });

  it("Neo.handleExit があれば移らずにそれを呼ぶ", async () => {
    boot();
    Neo.handleExit = vi.fn();
    await submit();
    expect(Neo.handleExit).toHaveBeenCalled();
    expect(go).not.toHaveBeenCalled();
  });

  it("error の応答は表示して描画画面に残り、また押せる", async () => {
    boot();
    await submit(new Response("error\nだめです"));
    expect(window.alert).toHaveBeenCalledWith("だめです");
    expect(go).not.toHaveBeenCalled();
    expect(submitButton().disabled).toBe(false);
  });

  it("HTTP のエラーと、ok で無い応答（neo_validate_exact_ok_text_in_response）は失敗とする", async () => {
    boot();
    await submit(new Response("ng", { status: 500 }));
    expect(window.alert).toHaveBeenCalledWith("投稿に失敗しました。");

    boot({ neo_validate_exact_ok_text_in_response: "true" });
    vi.mocked(window.alert).mockClear();
    fetchMock.mockClear();
    await submit(new Response("done"));
    expect(window.alert).toHaveBeenCalledWith("投稿に失敗しました。");
    expect(go).not.toHaveBeenCalled();
    expect(submitButton().disabled).toBe(false);
  });
});
