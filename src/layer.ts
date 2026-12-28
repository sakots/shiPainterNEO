import { trackPointer } from "./drag";
import type { History } from "./history";
import { messages } from "./i18n";
import { openLayerProperty, type BlendMode } from "./layer-property";
import { createWindow, keepInside } from "./window";

/** レイヤーの不透明度の最大値。Java 版と同じ 256 段階で持つ。 */
export const MAX_LAYER_ALPHA = 255;

export interface Layer {
  name: string;
  /** 不透明度（0〜255）。0 は非表示。 */
  alpha: number;
  mode: BlendMode;
}

export interface Layers {
  /** ツールバーに置くレイヤーの行 */
  row: HTMLElement;
  /** 下のレイヤーが先頭 */
  list: readonly Layer[];
  current(): Layer;
  /** 並び以外の保存する状態。`created` は作ったレイヤーの数。 */
  state(): { current: number; created: number };
  /** 起動時に、レイヤーを保存した構成に置き換える */
  restore(restored: Layer[], state: { current: number; created: number }): void;
  /** レイヤーを並べ替える。下が先頭。 */
  arrange(order: readonly Layer[]): void;
  /** 不透明度・表示・追加・削除のたびに呼ぶ */
  onChange: () => void;
  /** メニューの「可視レイヤーの結合」が了承されたら呼ぶ */
  onMergeVisible: () => void;
  /** レイヤーの不透明度・合成方法を外から変えた後に、一覧の表示を合わせる */
  refresh(): void;
  /** `layer` の絵を縮小して `canvas` に描く */
  drawPreview: (layer: Layer, canvas: HTMLCanvasElement) => void;
  /** 名前のドラッグの「結合」で、`source` を `target` にまとめる */
  onMergeLayers: (source: Layer, target: Layer) => void;
}

/** プレビューの大きさ（ドット） */
const PREVIEW_SIZE = 56;

/**
 * レイヤーの状態を持ち、ツールバーに置くレイヤーの行を返す。
 * 行を初めてクリックしたら、`container` にレイヤーウインドウを置く。
 */
export function createLayers(config: Record<string, string>, container: HTMLElement, history: History): Layers {
  const count = Math.max(0, parseInt(config["layer_count"] ?? "", 10) || 0) || 2;
  // 下のレイヤーが先頭
  const layers: Layer[] = [];
  // 作ったレイヤーの通し番号。名前に使う。
  let created = 0;
  const addLayer = () => layers.push({ name: `${messages().layer}${created++}`, alpha: MAX_LAYER_ALPHA, mode: "normal" });
  for (let i = 0; i < count; i++) addLayer();
  let current = 0;
  let win: HTMLElement | null = null;
  let list: HTMLElement | null = null;
  let items: { item: HTMLElement; name: HTMLElement; bar: HTMLElement }[] = [];
  // 名前にポインタを乗せたときのプレビュー
  let usePreview = true;
  const preview = document.createElement("canvas");
  preview.className = "neo-layer-preview";
  preview.width = PREVIEW_SIZE;
  preview.height = PREVIEW_SIZE;
  preview.hidden = true;

  const setAlpha = (layer: Layer, alpha: number) => {
    layer.alpha = alpha;
    render();
    result.onChange();
  };
  /** 不透明度の変更を取り消せるように記録する */
  const recordAlpha = (layer: Layer, before: number) => {
    const after = layer.alpha;
    if (before === after) return;
    history.push({ undo: () => setAlpha(layer, before), redo: () => setAlpha(layer, after) });
  };
  const toggleVisible = (layer: Layer) => {
    const before = layer.alpha;
    setAlpha(layer, before === 0 ? MAX_LAYER_ALPHA : 0);
    recordAlpha(layer, before);
  };

  const row = document.createElement("div");
  row.id = "neo-layer";
  row.className = "neo-layer";
  row.style.backgroundColor = config["tool_color_bar"] ?? "#ddddff";
  row.style.color = config["tool_color_text"] ?? "#773333";
  row.style.borderColor = config["tool_color_frame"] ?? "#000000";
  const frameColor = config["window_color_frame"] ?? "#000000";

  const render = () => {
    row.textContent = layers[current]!.name;
    row.classList.toggle("neo-hidden", layers[current]!.alpha === 0);
    items.forEach(({ item, name, bar }, index) => {
      const { alpha } = layers[index]!;
      item.classList.toggle("neo-selected", index === current);
      item.classList.toggle("neo-hidden", alpha === 0);
      name.textContent = layers[index]!.name;
      // 表示は Java 版と同じく百分率を切り捨てる
      bar.textContent = `${Math.floor((alpha * 100) / MAX_LAYER_ALPHA)}%`;
      const filled = (alpha / MAX_LAYER_ALPHA) * 100;
      bar.style.background = `linear-gradient(to right, #000000 ${filled}%, transparent ${filled}%)`;
    });
  };

  const createItem = (layer: Layer) => {
    const item = document.createElement("div");
    item.className = "neo-layer-item";
    item.style.borderColor = frameColor;
    const name = document.createElement("div");
    name.className = "neo-layer-name";
    const bar = document.createElement("div");
    bar.className = "neo-layer-alpha";
    const visible = document.createElement("div");
    visible.className = "neo-layer-visible";
    item.append(name, bar, visible);

    name.addEventListener("click", () => {
      preview.hidden = true;
      current = layers.indexOf(layer);
      render();
    });
    name.addEventListener("pointerenter", () => {
      if (!usePreview) return;
      result.drawPreview(layer, preview);
      preview.hidden = false;
    });
    name.addEventListener("pointerleave", () => {
      preview.hidden = true;
    });
    // 名前を押したまま動かすと行が付いて動き、別の行で離すと「移動」「結合」を選べる
    name.addEventListener("pointerdown", (down) => {
      if (down.button !== 0) return;
      let dragging = false;
      const move = (event: PointerEvent) => {
        const dy = event.clientY - down.clientY;
        dragging ||= Math.abs(dy) > 2;
        if (dragging) item.style.transform = `translateY(${dy}px)`;
      };
      trackPointer(name, down, move, (up) => {
        item.style.transform = "";
        if (!dragging || up.type === "pointercancel") return;
        const target = items.find(({ item: row }) => {
          const rect = row.getBoundingClientRect();
          return up.clientY >= rect.top && up.clientY < rect.bottom;
        });
        const targetLayer = target ? layers[items.indexOf(target)]! : undefined;
        if (targetLayer && targetLayer !== layer) openDropMenu(layer, targetLayer, up);
      });
    });
    visible.addEventListener("click", () => toggleVisible(layer));
    const fromPosition = (event: PointerEvent) => {
      const rect = bar.getBoundingClientRect();
      const alpha = Math.floor(((event.clientX - rect.left) / rect.width) * MAX_LAYER_ALPHA);
      setAlpha(layer, Math.min(MAX_LAYER_ALPHA, Math.max(0, alpha)));
    };
    bar.addEventListener("pointerdown", (event) => {
      const before = layer.alpha;
      current = layers.indexOf(layer);
      fromPosition(event);
      trackPointer(bar, event, fromPosition, () => recordAlpha(layer, before));
    });
    return { item, name, bar };
  };

  const arrange = (order: readonly Layer[]) => {
    layers.splice(0, layers.length, ...order);
    if (list) rebuild();
    else render();
    result.onChange();
  };
  /** `source` を `target` の位置へ移し、移したレイヤーを選ぶ。並びは 1 回で取り消せる。 */
  const shiftLayer = (source: Layer, target: Layer) => {
    const before = [...layers];
    const to = layers.indexOf(target);
    layers.splice(layers.indexOf(source), 1);
    layers.splice(to, 0, source);
    const after = [...layers];
    current = to;
    arrange(after);
    history.push({ undo: () => arrange(before), redo: () => arrange(after) });
  };
  /** 名前を離した位置に「移動」「結合」の一覧を開く */
  const openDropMenu = (source: Layer, target: Layer, at: PointerEvent) => {
    const layerWindow = win!;
    const menu = document.createElement("div");
    menu.className = "neo-list neo-layer-drop";
    const bounds = layerWindow.getBoundingClientRect();
    menu.style.left = `${at.clientX - bounds.left}px`;
    menu.style.top = `${at.clientY - bounds.top}px`;
    const close = (event: PointerEvent) => {
      if (event.target instanceof Node && menu.contains(event.target)) return;
      menu.remove();
      document.removeEventListener("pointerdown", close);
    };
    for (const [label, action] of [
      [messages().moveLayer, () => shiftLayer(source, target)],
      [messages().mergeLayers, () => {
        result.onMergeLayers(source, target);
        current = layers.indexOf(target);
        render();
      }],
    ] as const) {
      const item = document.createElement("div");
      item.className = "neo-menu-item";
      item.textContent = label;
      item.addEventListener("click", () => {
        menu.remove();
        document.removeEventListener("pointerdown", close);
        action();
      });
      menu.append(item);
    }
    layerWindow.append(menu);
    document.addEventListener("pointerdown", close);
  };

  /** レイヤーの増減に合わせて一覧の行を作り直す */
  const rebuild = () => {
    items = layers.map(createItem);
    // 上のレイヤーを上に並べる
    list!.replaceChildren(...[...items].reverse().map(({ item }) => item));
    render();
    if (win) keepInside(win);
  };

  const MENU: [string, () => void][] = [
    [
      messages().newLayer,
      () => {
        addLayer();
        rebuild();
        history.clear();
        result.onChange();
      },
    ],
    [
      messages().deleteLayer,
      () => {
        if (layers.length < 2 || !window.confirm(messages().confirmDelete(layers[current]!.name))) return;
        layers.splice(current, 1);
        current = Math.min(current, layers.length - 1);
        rebuild();
        history.clear();
        result.onChange();
      },
    ],
    [
      messages().mergeVisible,
      () => {
        if (window.confirm(messages().confirmMerge)) result.onMergeVisible();
      },
    ],
    [
      messages().property,
      () => {
        const layer = layers[current]!;
        openLayerProperty(container, config, layer, (name, mode) => {
          layer.name = name;
          layer.mode = mode;
          render();
          result.onChange();
        });
      },
    ],
  ];

  const createMenuButton = (layerWindow: HTMLElement) => {
    const button = document.createElement("div");
    button.className = "neo-layer-menu";
    button.textContent = messages().menu;
    button.addEventListener("click", () => {
      const menu = document.createElement("div");
      menu.className = "neo-list";
      menu.style.top = `${button.offsetTop + button.offsetHeight}px`;
      const close = (event: PointerEvent) => {
        if (event.target instanceof Node && menu.contains(event.target)) return;
        menu.remove();
        document.removeEventListener("pointerdown", close);
      };
      const addItem = (content: (item: HTMLElement) => void, action: () => void) => {
        const item = document.createElement("div");
        item.className = "neo-menu-item";
        content(item);
        item.addEventListener("click", () => {
          menu.remove();
          document.removeEventListener("pointerdown", close);
          action();
        });
        menu.append(item);
      };
      for (const [label, action] of MENU) addItem((item) => (item.textContent = label), action);
      const separator = document.createElement("div");
      separator.className = "neo-menu-separator";
      menu.append(separator);
      addItem(
        (item) => {
          const check = document.createElement("input");
          check.type = "checkbox";
          check.checked = usePreview;
          item.append(check, messages().preview);
        },
        () => {
          usePreview = !usePreview;
        },
      );
      layerWindow.append(menu);
      document.addEventListener("pointerdown", close);
    });
    return button;
  };

  const createLayerWindow = () => {
    const layerWindow = createWindow("neo-layer-window", messages().layer, config, () => {
      layerWindow.hidden = true;
    });
    layerWindow.style.backgroundColor = config["window_color_bk"] ?? "#cfcfff";
    layerWindow.style.color = config["window_color_text"] ?? "#505078";
    list = document.createElement("div");
    layerWindow.append(createMenuButton(layerWindow), list, preview);
    container.append(layerWindow);
    rebuild();
    return layerWindow;
  };

  row.addEventListener("click", () => {
    if (!win) {
      win = createLayerWindow();
    } else {
      current = (current + 1) % layers.length;
      win.hidden = false;
      keepInside(win);
    }
    render();
  });
  row.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    toggleVisible(layers[current]!);
  });

  const result: Layers = {
    row,
    list: layers,
    current: () => layers[current]!,
    state: () => ({ current, created }),
    restore(restored, state) {
      layers.splice(0, layers.length, ...restored);
      ({ current, created } = state);
      render();
    },
    arrange,
    onChange: () => {},
    onMergeVisible: () => {},
    refresh: () => render(),
    drawPreview: () => {},
    onMergeLayers: () => {},
  };
  render();
  return result;
}
