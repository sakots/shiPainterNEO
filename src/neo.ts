import { version } from "../package.json";
import { readParams, type BootParams } from "./config";
import { createContainer } from "./container";
import { createHistory } from "./history";
import { createPainter } from "./painter";
import { createToolbar } from "./toolbar";
import { createTopbar } from "./topbar";
import { createUploader } from "./upload";

export interface NeoApi {
  version: string;
  /** 起動パラメータ（値はすべて文字列） */
  config: Record<string, string>;
  /** ページから設定する起動パラメータ。`param` はその別名。 */
  params: BootParams | undefined;
  param: BootParams | undefined;
  /** `init()` が見つけた起動対象 */
  applet: HTMLElement | null;
  /** ページが設定すると、投稿できた後にページを移る代わりに呼ぶ */
  handleExit?: (() => void) | undefined;
  init(): boolean;
  start(): void;
}

declare global {
  interface Window {
    Neo: NeoApi;
    paintBBSCallback?: (value: string) => unknown;
  }
  interface Document {
    neo: NeoApi;
    paintbbs?: NeoApi;
  }
}

const APPLET_SELECTOR =
  'applet[name="paintbbs"], applet-dummy[name="paintbbs"], .neo-applet-paintbbs';

export const Neo: NeoApi = {
  version,
  config: {},
  params: undefined,
  param: undefined,
  applet: null,

  init() {
    const applet = document.querySelector<HTMLElement>(APPLET_SELECTOR);
    if (!applet) return false;
    Neo.applet = applet;
    Neo.config = readParams(applet, Neo.params ?? Neo.param);
    return true;
  },

  start() {
    if (!Neo.applet) return;
    const container = createContainer(Neo.applet, Neo.config);
    const history = createHistory(Neo.config);
    const canvas = container.querySelector("canvas")!;
    const upload = createUploader(canvas, Neo.config, () => Neo.handleExit);
    // バーはツールバーより先に置き、「塗潰し」は作った後のツールバーに伝える
    createTopbar(container, Neo.config, history, upload, () => toolbar.startFill());
    const toolbar = createToolbar(container, Neo.config, history);
    createPainter(canvas, Neo.config, toolbar, history);
    Neo.applet = null;
    document.paintbbs = Neo;
    window.paintBBSCallback?.("start");
  },
};
