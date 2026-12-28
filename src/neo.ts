import { createView } from "./view";
import { createWindowView } from "./window-view";
import { version } from "../package.json";
import { readParams, type BootParams } from "./config";
import { createContainer } from "./container";
import { createHistory } from "./history";
import { createPainter } from "./painter";
import { createToolbar } from "./toolbar";
import { deliverTaps } from "./tap";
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

function readInitialPixels(canvas: HTMLCanvasElement, image: HTMLImageElement): ImageData {
  const scratch = document.createElement("canvas");
  scratch.width = canvas.width;
  scratch.height = canvas.height;
  const ctx = scratch.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(0, 0, scratch.width, scratch.height);
}

let loadingImage = false;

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
    const { applet, config } = Neo;
    if (!applet || loadingImage) return;
    const startDrawing = (image?: HTMLImageElement, failed = false) => {
      const container = createContainer(applet, config);
      const history = createHistory(config);
      const canvas = container.querySelector("canvas")!;
      const toggleWindow = createWindowView(container, createView(container, canvas, config));
      let initial: ImageData | undefined;
      if (image) {
        try {
          initial = readInitialPixels(canvas, image);
        } catch {
          failed = true;
        }
      }
      const upload = createUploader(canvas, config, () => Neo.handleExit);
      // バーはツールバーより先に置き、「塗潰し」は作った後のツールバーに伝える
      createTopbar(container, config, history, upload, toggleWindow, () => toolbar.startFill());
      const toolbar = createToolbar(container, config, history);
      deliverTaps(container);
      createPainter(canvas, config, toolbar, history, initial);
      Neo.applet = null;
      loadingImage = false;
      document.paintbbs = Neo;
      if (failed) window.alert("画像を読み込めませんでした。");
      window.paintBBSCallback?.("start");
    };

    const source = config["image_canvas"]?.trim();
    if (!source) return startDrawing();
    loadingImage = true;
    const image = new Image();
    image.crossOrigin = "anonymous";
    try {
      image.src = new URL(source, location.href).href;
    } catch {
      return startDrawing(undefined, true);
    }
    void image.decode().then(() => startDrawing(image), () => startDrawing(undefined, true));
  },
};
