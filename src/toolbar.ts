import { createIcon, DRAW_ICONS, TOOL_ICONS } from "./icons";
import { createLayerRow } from "./layer";
import { createPalette } from "./palette";
import { createSize } from "./size";
import { createSlider } from "./slider";

/** ボタンの中身をラベルと画像（あれば）にする */
const setContent = (button: HTMLElement, label: string, icon: string | undefined) => {
  button.textContent = label;
  if (icon) button.append(createIcon(icon));
};

const DRAW_METHODS = ["手書", "曲線", "直線", "Bz曲", "四角", "線四", "楕円", "線楕", "塗潰"];
const MASK_MODES = ["通常", "ﾏｽｸ", "逆ﾏｽｸ"];

/**
 * `draw` は DRAW_METHODS の初期インデックス。null は描画方法なし。
 * `alpha` は不透明度（0〜255）、`size` はサイズ（0〜`maxSize`）。
 */
interface Tool {
  name: string;
  draw: number | null;
  alpha: number;
  size: number;
  maxSize: number;
}

const FREEHAND = 0;
const CURVE = 1;
const RECT = 4;
const FILL = 8;

const TOOL_GROUPS: readonly (readonly Tool[])[] = [
  [
    { name: "鉛筆", draw: FREEHAND, alpha: 255, size: 0, maxSize: 22 },
    { name: "水彩", draw: FREEHAND, alpha: 180, size: 12, maxSize: 17 },
    { name: "ｴｱﾌﾞﾗｼ", draw: FREEHAND, alpha: 64, size: 12, maxSize: 17 },
    { name: "ペン", draw: CURVE, alpha: 120, size: 1, maxSize: 31 },
    { name: "Ein", draw: FREEHAND, alpha: 164, size: 0, maxSize: 7 },
    { name: "ﾓｻﾞｲｸ", draw: FREEHAND, alpha: 50, size: 0, maxSize: 22 },
  ],
  [
    { name: "覆焼", draw: FREEHAND, alpha: 64, size: 12, maxSize: 17 },
    { name: "焼込", draw: FREEHAND, alpha: 64, size: 12, maxSize: 17 },
    { name: "暈し", draw: FREEHAND, alpha: 128, size: 10, maxSize: 22 },
    { name: "ABC", draw: FILL, alpha: 255, size: 10, maxSize: 254 },
    { name: "結合", draw: RECT, alpha: 255, size: 0, maxSize: 254 },
  ],
  [
    { name: "コピ", draw: null, alpha: 255, size: 0, maxSize: 22 },
    { name: "左右", draw: RECT, alpha: 255, size: 0, maxSize: 254 },
    { name: "上下", draw: RECT, alpha: 255, size: 0, maxSize: 254 },
    { name: "傾け", draw: RECT, alpha: 255, size: 0, maxSize: 254 },
  ],
  [
    { name: "消し", draw: FREEHAND, alpha: 255, size: 13, maxSize: 22 },
    { name: "薄消", draw: FREEHAND, alpha: 255, size: 13, maxSize: 17 },
    { name: "四角消", draw: RECT, alpha: 255, size: 0, maxSize: 254 },
    { name: "全消", draw: null, alpha: 255, size: 0, maxSize: 22 },
  ],
];

/** 描画画面にツールバーウインドウを置く。 */
export function createToolbar(container: HTMLElement, config: Record<string, string>): void {
  // ツールごとに描画方法を記憶するため、定義を複製して持つ
  const groups: Tool[][] = TOOL_GROUPS.map((tools) => tools.map((tool) => ({ ...tool })));
  const shown = groups.map(() => 0);
  let selected = 0;
  let mask = 0;
  const currentTool = (): Tool => groups[selected]![shown[selected]!]!;

  const textColor = config["tool_color_text"] ?? "#773333";
  const frameColor = config["tool_color_frame"] ?? "#000000";
  const button2Color = config["tool_color_button2"] ?? "#f8daaa";

  const toolbar = document.createElement("div");
  toolbar.id = "neo-toolbar";
  toolbar.className = "neo-window";

  const title = document.createElement("div");
  title.className = "neo-window-title";
  title.textContent = "ツールバー";
  title.style.backgroundColor = config["window_color_bar"] ?? "#6666ff";
  title.style.color = config["window_color_bar_text"] ?? "#ffffff";
  toolbar.append(title);

  const createButton = (backgroundColor: string, id?: string): HTMLElement => {
    const button = document.createElement("div");
    if (id) button.id = id;
    button.className = "neo-tool-button";
    button.style.backgroundColor = backgroundColor;
    button.style.color = textColor;
    button.style.borderColor = frameColor;
    return button;
  };
  const toolButtons = groups.map((_, group) =>
    createButton(config["tool_color_button"] ?? "#e8dfae", `neo-tool${group}`),
  );
  const drawButton = createButton(button2Color, "neo-draw");
  const maskButton = createButton(button2Color, "neo-mask");
  // R・G・B は現在の色、A は選択中のツールの不透明度
  const rgb = [0, 0, 0];
  const toHex = () => `#${rgb.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
  const palette = createPalette(config, (color) => {
    rgbSliders.forEach((slider, index) => {
      rgb[index] = parseInt(color.slice(1 + index * 2, 3 + index * 2), 16);
      slider.setValue(rgb[index]!);
    });
    size.setColor(color);
  });
  const rgbSliders = (
    [
      ["R", "#fa9696"],
      ["G", "#82f238"],
      ["B", "#8080ff"],
    ] as const
  ).map(([name, fillColor], index) =>
    createSlider(name, fillColor, config, 0, (value) => {
      rgb[index] = value;
      palette.setCurrent(toHex());
      size.setColor(toHex());
    }),
  );
  const alphaSlider = createSlider("A", "#c0c0c0", config, currentTool().alpha, (value) => {
    currentTool().alpha = value;
  });
  const size = createSize(config, (value) => {
    currentTool().size = value;
  });
  size.setColor(toHex());
  toolbar.append(
    ...toolButtons,
    drawButton,
    maskButton,
    palette.element,
    ...rgbSliders.map((slider) => slider.element),
    alphaSlider.element,
    size.element,
    createLayerRow(config),
  );

  const render = () => {
    toolButtons.forEach((button, group) => {
      const name = groups[group]![shown[group]!]!.name;
      setContent(button, name, TOOL_ICONS[name]);
      button.classList.toggle("neo-selected", group === selected);
    });
    const draw = currentTool().draw;
    setContent(drawButton, draw === null ? "" : DRAW_METHODS[draw]!, draw === null ? undefined : DRAW_ICONS[draw]);
    maskButton.textContent = MASK_MODES[mask]!;
    alphaSlider.setValue(currentTool().alpha);
    size.setValue(currentTool().size, currentTool().maxSize);
  };

  toolButtons.forEach((button, group) => {
    button.addEventListener("click", () => {
      if (group === selected) shown[group] = (shown[group]! + 1) % groups[group]!.length;
      selected = group;
      render();
    });
  });

  // 押している間だけ一覧を開き、離した項目を選ぶ
  const openList = (
    event: PointerEvent,
    button: HTMLElement,
    labels: string[],
    icons: (string | undefined)[],
    choose: (index: number) => void,
  ) => {
    event.preventDefault();
    // タッチの暗黙キャプチャを外し、離した位置の要素に pointerup が届くようにする
    button.releasePointerCapture(event.pointerId);
    const list = document.createElement("div");
    list.className = "neo-list";
    list.style.top = `${button.offsetTop + button.offsetHeight}px`;
    labels.forEach((label, index) => {
      const item = createButton(button2Color);
      setContent(item, label, icons[index]);
      list.append(item);
    });
    toolbar.append(list);
    document.addEventListener(
      "pointerup",
      (up) => {
        list.remove();
        const index = [...list.children].findIndex((item) => item === up.target);
        if (index < 0) return;
        choose(index);
        render();
      },
      { once: true },
    );
  };

  drawButton.addEventListener("pointerdown", (event) => {
    const tool = currentTool();
    if (tool.draw === null) return;
    openList(event, drawButton, DRAW_METHODS, DRAW_ICONS, (index) => {
      tool.draw = index;
    });
  });
  maskButton.addEventListener("pointerdown", (event) => {
    openList(event, maskButton, MASK_MODES, [], (index) => {
      mask = index;
    });
  });

  title.addEventListener("pointerdown", (down) => {
    title.setPointerCapture(down.pointerId);
    const offsetX = down.clientX - toolbar.offsetLeft;
    const offsetY = down.clientY - toolbar.offsetTop;
    const move = (event: PointerEvent) => {
      toolbar.style.left = `${event.clientX - offsetX}px`;
      toolbar.style.top = `${event.clientY - offsetY}px`;
      toolbar.style.right = "auto";
    };
    title.addEventListener("pointermove", move);
    title.addEventListener("pointerup", () => title.removeEventListener("pointermove", move), { once: true });
  });

  render();
  container.append(toolbar);
}
