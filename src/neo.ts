import { createView } from "./view";
import { createWindowView } from "./window-view";
import { version } from "../package.json";
import { readParams, type BootParams } from "./config";
import { canvasSize, createContainer } from "./container";
import { applyCssColors } from "./css-colors";
import { createHistory, historyLimit } from "./history";
import { messages, selectLanguage } from "./i18n";
import { decodeNpch, type SavedLayers } from "./npch";
import { createPainter } from "./painter";
import { restoreOperations, type RestoredOperation } from "./restore-history";
import { createRightButton } from "./right-button";
import { createToolbar } from "./toolbar";
import { deliverTaps } from "./tap";
import { createTopbar } from "./topbar";
import { createUploader } from "./upload";
import { createViewer } from "./viewer";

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

/** 描画画面と再生画面の起動対象の名前。先に見つかった方で起動する。 */
const APPLET_NAMES = ["paintbbs", "pch"] as const;
const findApplet = (name: string) =>
  document.querySelector<HTMLElement>(`applet[name="${name}"], applet-dummy[name="${name}"], .neo-applet-${name}`);

/** 起動時に置く絵と、読み込めなかったときに知らせる文 */
interface Initial {
  content?: SavedLayers | ImageData;
  /** 前回までの、取り消せる操作 */
  operations?: RestoredOperation[];
  errors: string[];
}

const resolveUrl = (path: string) => new URL(path, location.href).href;

async function loadLayers(path: string, width: number, height: number): Promise<SavedLayers> {
  const response = await fetch(resolveUrl(path));
  if (!response.ok) throw new Error(`npch: ${response.status}`);
  return decodeNpch(new Uint8Array(await response.arrayBuffer()), width, height);
}

async function loadImage(path: string, width: number, height: number): Promise<ImageData> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = resolveUrl(path);
  await image.decode();
  const scratch = document.createElement("canvas");
  Object.assign(scratch, { width, height });
  const ctx = scratch.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(0, 0, width, height);
}

/** レイヤーのファイルを読み、無いか読めなければ静止画を読む */
async function loadInitial(config: Record<string, string>, layerFile?: string, imageFile?: string): Promise<Initial> {
  const { width, height } = canvasSize(config);
  const errors: string[] = [];
  if (layerFile) {
    try {
      const content = await loadLayers(layerFile, width, height);
      // 描き直せない手順なら、取り消しの記録だけを省く
      const operations = await restoreOperations(content, width, height, historyLimit(config)).catch(() => []);
      return { content, operations, errors };
    } catch {
      errors.push(messages().layersFailed);
    }
  }
  if (imageFile) {
    try {
      return { content: await loadImage(imageFile, width, height), errors };
    } catch {
      errors.push(messages().imageFailed);
    }
  }
  return { errors };
}

let loading = false;
/** 起動対象の名前 */
let appletName: (typeof APPLET_NAMES)[number] = "paintbbs";

export const Neo: NeoApi = {
  version,
  config: {},
  params: undefined,
  param: undefined,
  applet: null,

  init() {
    for (const name of APPLET_NAMES) {
      const applet = findApplet(name);
      if (!applet) continue;
      appletName = name;
      Neo.applet = applet;
      Neo.config = readParams(applet, Neo.params ?? Neo.param, name);
      applyCssColors(Neo.config);
      selectLanguage(Neo.config, applet);
      return true;
    }
    return false;
  },

  start() {
    const { applet, config } = Neo;
    if (!applet || loading) return;
    if (appletName === "pch") {
      const { width, height } = canvasSize(config);
      createViewer(applet, config, loadLayers(config["pch_file"]?.trim() ?? "", width, height));
      Neo.applet = null;
      return;
    }
    const startDrawing = ({ content, operations, errors }: Initial) => {
      const container = createContainer(applet, config);
      const history = createHistory(config);
      const canvas = container.querySelector("canvas")!;
      const toggleWindow = createWindowView(container, createView(container, canvas, config));
      const upload = createUploader(canvas, config, () => snapshot(), () => Neo.handleExit);
      // バーはツールバーより先に置き、「塗潰し」は作った後のツールバーに伝える
      createTopbar(container, config, history, upload, toggleWindow, () => toolbar.startFill());
      const toolbar = createToolbar(container, config, history);
      createRightButton(container, config);
      deliverTaps(container);
      const snapshot = createPainter(canvas, config, toolbar, history, content, operations);
      Neo.applet = null;
      loading = false;
      document.paintbbs = Neo;
      if (errors.length > 0) window.alert(errors.join("\n"));
      window.paintBBSCallback?.("start");
    };

    const layerFile = config["pch_file"]?.trim();
    const imageFile = config["image_canvas"]?.trim();
    if (!layerFile && !imageFile) return startDrawing({ errors: [] });
    loading = true;
    void loadInitial(config, layerFile, imageFile).then(startDrawing);
  },
};
