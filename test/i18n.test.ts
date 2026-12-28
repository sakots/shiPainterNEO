import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LANGUAGES } from "../src/i18n";
import { Neo } from "../src/neo";

const boot = (lang: string, params: Record<string, string> = {}, name = "paintbbs") => {
  document.documentElement.lang = lang;
  Neo.params = { [name]: params };
  document.body.innerHTML = `<div class="neo-applet-${name}"></div>`;
  Neo.init();
  Neo.start();
};
const pencil = () => document.querySelector("#neo-tool0")!.textContent;

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});
afterEach(() => {
  document.documentElement.removeAttribute("lang");
  Neo.params = undefined;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each([
  ["", "鉛筆", "ja"], ["ja-JP", "鉛筆", "ja"], ["en-US", "Pencil", "en"], ["zh", "铅笔", "zh-Hans"], ["zh-CN", "铅笔", "zh-Hans"],
  ["zh-TW", "鉛筆", "zh-Hant"], ["zh-Hant-HK", "鉛筆", "zh-Hant"], ["zh-Hans-HK", "铅笔", "zh-Hans"], ["ko", "연필", "ko"], ["es-MX", "Lápiz", "es"],
  ["pt_BR", "Lápis", "pt"], ["fr", "Pencil", "en"], ["constructor", "Pencil", "en"],
])("掲示板の lang が「%s」なら「%s」と表示する", (lang, label, code) => {
  boot(lang);
  expect(pencil()).toBe(label);
  expect(document.querySelector<HTMLElement>("#NEO")!.lang).toBe(code);
});

it("neo_language は掲示板の lang より優先する", () => {
  boot("ja", { neo_language: "es" });
  expect(pencil()).toBe("Lápiz");
  document.querySelector<HTMLElement>("#neo-layer")!.click();
  expect(document.querySelector("#neo-layer")!.textContent).toBe("Capa0");
});

it("起動対象に近い lang を使う", () => {
  document.documentElement.lang = "ja";
  document.body.innerHTML = '<main lang="ko"><div class="neo-applet-paintbbs"></div></main>';
  Neo.init();
  Neo.start();
  expect(pencil()).toBe("연필");
});

it("再生画面も掲示板の言語で表示する", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
  boot("en", { pch_file: "1.npch" }, "pch");
  await vi.waitFor(() => expect(document.body.textContent).toContain("The animation cannot be played."));
});

it.each(Object.entries(LANGUAGES))("%s は、番号で引く名前がすべてそろっている", (_, { tools, draws, masks, speeds }) => {
  for (const [names, count] of [[tools, 19], [draws, 9], [masks, 3], [speeds, 4]] as const) {
    expect(new Set(names).size).toBe(count);
  }
});
