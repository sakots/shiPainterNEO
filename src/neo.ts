import { createAutosave, draftKey, loadDraft, type Autosave, type Draft, type Work } from "./autosave";
import { createView } from "./view";
import { createWindowView } from "./window-view";
import { version } from "../package.json";
import { readParams, type BootParams } from "./config";
import { canvasSize, createContainer } from "./container";
import { applyCssColors } from "./css-colors";
import { createHistory, historyLimit } from "./history";
import { language, messages, selectLanguage } from "./i18n";
import { decodeNpch, type SavedLayers } from "./npch";
import { createPainter } from "./painter";
import { isHexColor } from "./palette";
import { restoreOperations, type RestoredOperation } from "./restore-history";
import { createRightButton } from "./right-button";
import { createToolbar, type Toolbar } from "./toolbar";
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
  /** パレットの 14 色を、表示順の改行区切りで返す */
  getColors(): string;
  /** `getColors()` と同じ書式でパレットを入れ替える */
  setColors(colors: string): void;
  /** 現在の色を `#rrggbb` にする */
  setColor(color: string): void;
  /** ページが描画画面の大きさを変えた後に、中を置き直す */
  resizeCanvas(): void;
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
  /** 描きかけの絵の、保存したときまでの手数と時間 */
  work?: Work | undefined;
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

/** 描きかけの保存があり、続きから描くと答えたら、それを返す */
async function loadUnfinished(key: string): Promise<Draft | undefined> {
  const draft = await loadDraft(key).catch(() => undefined);
  if (!draft) return undefined;
  const date = new Date(draft.savedAt).toLocaleString(language(), { dateStyle: "medium", timeStyle: "short" });
  return window.confirm(messages().confirmDraft(date)) ? draft : undefined;
}

/** 描きかけの保存、レイヤーのファイル、静止画の順に、使えるものを読む */
async function loadInitial(config: Record<string, string>, key: string, layerFile?: string, imageFile?: string): Promise<Initial> {
  const { width, height } = canvasSize(config);
  const errors: string[] = [];
  /** 描き直せない手順なら、取り消しの記録だけを省く */
  const operationsOf = (content: SavedLayers) => restoreOperations(content, width, height, historyLimit(config)).catch(() => []);
  const unfinished = await loadUnfinished(key);
  if (unfinished) {
    const { content, work } = unfinished;
    return { content, operations: await operationsOf(content), work, errors };
  }
  if (layerFile) {
    try {
      const content = await loadLayers(layerFile, width, height);
      return { content, operations: await operationsOf(content), errors };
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
/** 開いている描画画面のツールバーと、中を置き直す関数 */
let opened: { toolbar: Toolbar; layout(): void } | undefined;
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
    const key = draftKey(config);
    const startDrawing = ({ content, operations, work: previous = { count: 0, time: 0 }, errors }: Initial) => {
      const startedAt = Date.now() - previous.time;
      const container = createContainer(applet, config);
      const history = createHistory(config);
      const canvas = container.querySelector("canvas")!;
      const windowView = createWindowView(container, createView(container, canvas, config));
      const work = (): Work => ({ count: history.count, time: Date.now() - startedAt });
      const upload = createUploader(canvas, config, () => painter.snapshot(), work, () => Neo.handleExit, () => autosave);
      // バーはツールバーより先に置き、「塗潰し」は作った後のツールバーに伝える
      createTopbar(container, config, history, upload, windowView.toggle, () => toolbar.startFill());
      const toolbar = createToolbar(container, config, history);
      const placeRightButton = createRightButton(container, config);
      deliverTaps(container);
      const painter = createPainter(canvas, config, toolbar, history, content, operations);
      // 前回までの操作も履歴に積まれるので、数え直す
      history.count = previous.count;
      const autosave: Autosave = createAutosave(key, painter.snapshot, work, painter.isDrawing, config["neo_confirm_unload"] === "true");
      history.onChange = autosave.touch;
      const showLayers = toolbar.layers.onChange;
      toolbar.layers.onChange = () => {
        showLayers();
        autosave.touch();
      };
      Neo.applet = null;
      opened = {
        toolbar,
        layout() {
          windowView.layout();
          placeRightButton();
        },
      };
      loading = false;
      document.paintbbs = Neo;
      if (errors.length > 0) window.alert(errors.join("\n"));
      window.paintBBSCallback?.("start");
    };

    const layerFile = config["pch_file"]?.trim();
    const imageFile = config["image_canvas"]?.trim();
    if (!layerFile && !imageFile && typeof indexedDB === "undefined") return startDrawing({ errors: [] });
    loading = true;
    void loadInitial(config, key, layerFile, imageFile).then(startDrawing);
  },

  getColors: () => opened?.toolbar.palette.colors().join("\n") ?? "",
  setColors(colors) {
    opened?.toolbar.palette.setColors(colors.split(/\r?\n/));
  },
  setColor(color) {
    if (isHexColor(color)) opened?.toolbar.setColor(color);
  },
  resizeCanvas: () => opened?.layout(),
};
