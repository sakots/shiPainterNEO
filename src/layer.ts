import { createWindow } from "./window";

const MAX_ALPHA = 100;

/**
 * レイヤーの状態を持ち、ツールバーに置くレイヤーの行を返す。
 * 行を初めてクリックしたら、`container` にレイヤーウインドウを置く。
 */
export function createLayers(config: Record<string, string>, container: HTMLElement): HTMLElement {
  const count = Math.max(0, parseInt(config["layer_count"] ?? "", 10) || 0) || 2;
  // レイヤーごとの不透明度（%）。0 は非表示。
  const alphas = Array.from({ length: count }, () => MAX_ALPHA);
  let current = 0;
  let win: HTMLElement | null = null;
  let items: { item: HTMLElement; bar: HTMLElement }[] = [];

  const label = (layer: number) => `ﾚｲﾔｰ${layer}`;
  const toggleVisible = (layer: number) => {
    alphas[layer] = alphas[layer] === 0 ? MAX_ALPHA : 0;
    render();
  };

  const row = document.createElement("div");
  row.id = "neo-layer";
  row.className = "neo-layer";
  row.style.backgroundColor = config["tool_color_bar"] ?? "#ddddff";
  row.style.color = config["tool_color_text"] ?? "#773333";
  row.style.borderColor = config["tool_color_frame"] ?? "#000000";

  const render = () => {
    row.textContent = label(current);
    row.classList.toggle("neo-hidden", alphas[current] === 0);
    items.forEach(({ item, bar }, layer) => {
      const alpha = alphas[layer]!;
      item.classList.toggle("neo-selected", layer === current);
      item.classList.toggle("neo-hidden", alpha === 0);
      bar.textContent = `${alpha}%`;
      bar.style.background = `linear-gradient(to right, #000000 ${alpha}%, transparent ${alpha}%)`;
    });
  };

  const createLayerWindow = () => {
    const layerWindow = createWindow("neo-layer-window", "レイヤー", config, () => {
      layerWindow.hidden = true;
    });
    layerWindow.style.backgroundColor = config["window_color_bk"] ?? "#cfcfff";
    layerWindow.style.color = config["window_color_text"] ?? "#505078";
    const frameColor = config["window_color_frame"] ?? "#000000";
    layerWindow.style.borderColor = frameColor;

    items = alphas.map((_, layer) => {
      const item = document.createElement("div");
      item.className = "neo-layer-item";
      item.style.borderColor = frameColor;
      const name = document.createElement("div");
      name.className = "neo-layer-name";
      name.textContent = label(layer);
      const bar = document.createElement("div");
      bar.className = "neo-layer-alpha";
      const visible = document.createElement("div");
      visible.className = "neo-layer-visible";
      item.append(name, bar, visible);

      name.addEventListener("click", () => {
        current = layer;
        render();
      });
      visible.addEventListener("click", () => toggleVisible(layer));
      const fromPosition = (event: PointerEvent) => {
        const rect = bar.getBoundingClientRect();
        const alpha = Math.round(((event.clientX - rect.left) / rect.width) * MAX_ALPHA);
        alphas[layer] = Math.min(MAX_ALPHA, Math.max(0, alpha));
        render();
      };
      bar.addEventListener("pointerdown", (event) => {
        bar.setPointerCapture(event.pointerId);
        current = layer;
        fromPosition(event);
        bar.addEventListener("pointermove", fromPosition);
        bar.addEventListener("pointerup", () => bar.removeEventListener("pointermove", fromPosition), { once: true });
      });
      return { item, bar };
    });
    // 番号の大きいレイヤーを上に並べる
    layerWindow.append(...[...items].reverse().map(({ item }) => item));
    container.append(layerWindow);
    return layerWindow;
  };

  row.addEventListener("click", () => {
    if (!win) {
      win = createLayerWindow();
    } else {
      current = (current + 1) % count;
      win.hidden = false;
    }
    render();
  });
  row.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    toggleVisible(current);
  });

  render();
  return row;
}
