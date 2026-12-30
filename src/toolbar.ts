import { COLOR_ICON, createIcon, DRAW_ICONS, TOOL_ICONS } from "./icons";
import { attachColorMenu } from "./color-menu";
import { createColorWindow } from "./color-window";
import { createFontWindow } from "./font-window";
import { hsbToRgb, rgbToHsb } from "./hsb";
import type { History } from "./history";
import { messages } from "./i18n";
import { createLayers, type Layers } from "./layer";
import { createPalette, type Palette } from "./palette";
import { createSize } from "./size";
import { createSlider } from "./slider";
import { loadPens, savePen, type StoredPen } from "./pen-storage";
import { createStoredPens } from "./stored-pen";
import { MAX_MOVE } from "./tap";
import type { FontStyle } from "./text";
import { createTextureWindow } from "./texture-window";
import {
  AIRBRUSH, BLUR, BURN, CLEAR, COPY, DODGE, EIN, ERASER, FLIP_HORIZONTAL, FLIP_VERTICAL, MERGE, MOSAIC, PEN, PENCIL,
  RECT_ERASER, ROTATE, SOFT_ERASER, TEXT, WATER,
} from "./tools";
import { createWindow } from "./window";

/** ボタンの中身をラベルと画像（あれば）にする */
const setContent = (button: HTMLElement, label: string, icon: string | undefined) => {
  button.textContent = label;
  if (icon) button.append(createIcon(icon));
};

/**
 * `draw` は描画方法（`FREEHAND`〜`FILL`）の初期値。null は描画方法なし。
 * `alpha` は不透明度（0〜255）、`size` はサイズ（0〜`maxSize`）。
 */
export interface Tool {
  /** `src/tools.ts` の番号 */
  id: number;
  draw: number | null;
  alpha: number;
  size: number;
  maxSize: number;
}

export const FREEHAND = 0;
export const CURVE = 1;
export const LINE = 2;
export const BEZIER = 3;
export const RECT = 4;
export const RECT_OUTLINE = 5;
export const OVAL = 6;
export const OVAL_OUTLINE = 7;
export const FILL = 8;

/** 図形の線幅の上限。筆の先は、ツールごとの上限までしか無い */
const SHAPE_MAX_SIZE = 254;
/** 初めから図形を使うツールの、筆の先の上限 */
const BRUSH_MAX_SIZE = 22;

const TOOL_GROUPS: readonly (readonly Tool[])[] = [
  [
    { id: PENCIL, draw: FREEHAND, alpha: 255, size: 0, maxSize: 22 },
    { id: WATER, draw: FREEHAND, alpha: 180, size: 12, maxSize: 17 },
    { id: AIRBRUSH, draw: FREEHAND, alpha: 64, size: 12, maxSize: 17 },
    { id: PEN, draw: CURVE, alpha: 120, size: 1, maxSize: 31 },
    { id: EIN, draw: FREEHAND, alpha: 164, size: 0, maxSize: 7 },
    { id: MOSAIC, draw: FREEHAND, alpha: 50, size: 0, maxSize: 22 },
  ],
  [
    { id: DODGE, draw: FREEHAND, alpha: 64, size: 12, maxSize: 17 },
    { id: BURN, draw: FREEHAND, alpha: 64, size: 12, maxSize: 17 },
    { id: BLUR, draw: FREEHAND, alpha: 128, size: 10, maxSize: 22 },
    { id: TEXT, draw: FILL, alpha: 255, size: 10, maxSize: 254 },
    { id: MERGE, draw: RECT, alpha: 255, size: 0, maxSize: 254 },
  ],
  [
    { id: COPY, draw: RECT, alpha: 255, size: 0, maxSize: 22 },
    { id: FLIP_HORIZONTAL, draw: RECT, alpha: 255, size: 0, maxSize: 254 },
    { id: FLIP_VERTICAL, draw: RECT, alpha: 255, size: 0, maxSize: 254 },
    { id: ROTATE, draw: RECT, alpha: 255, size: 0, maxSize: 254 },
  ],
  [
    { id: ERASER, draw: FREEHAND, alpha: 255, size: 13, maxSize: 22 },
    { id: SOFT_ERASER, draw: FREEHAND, alpha: 255, size: 13, maxSize: 17 },
    { id: RECT_ERASER, draw: RECT, alpha: 255, size: 0, maxSize: 254 },
    { id: CLEAR, draw: null, alpha: 255, size: 0, maxSize: 22 },
  ],
];

/** 番号 `id` のツールの、起動時の設定 */
export const baseTool = (id: number): Tool | undefined => TOOL_GROUPS.flat().find((tool) => tool.id === id);

/** 描画方法に `draw` を選んだときのサイズの上限。`base` はツールの起動時の設定。 */
export const maxSizeFor = ({ id, maxSize }: Tool, draw: number | null): number => {
  // ABC のサイズは文字の大きさで、描画方法によらない
  if (id === TEXT || draw === null) return maxSize;
  if (draw >= RECT && draw <= OVAL_OUTLINE) return SHAPE_MAX_SIZE;
  return maxSize === SHAPE_MAX_SIZE ? BRUSH_MAX_SIZE : maxSize;
};

const toHexColor = (rgb: readonly number[]) => `#${rgb.map((value) => value.toString(16).padStart(2, "0")).join("")}`;

export interface Toolbar {
  /** 選択中のツール */
  tool(): Readonly<Tool>;
  /** 現在の色（`#rrggbb`） */
  color(): string;
  texture(): number;
  font(): FontStyle;
  /** パレットは変えずに、現在の色を (r, g, b) にする */
  pickColor(r: number, g: number, b: number): void;
  /** 現在の色と、パレットで選択中の色を `#rrggbb` にする */
  setColor(color: string): void;
  palette: Pick<Palette, "colors" | "setColors">;
  layers: Layers;
  onToolChange?: () => void;
  /** 上端の「塗潰し」で、ツールを切り替えるか描画方法を選ぶまで塗りつぶす状態にする */
  startFill(): void;
  /** 上端の「塗潰し」で塗りつぶす状態か */
  filling(): boolean;
  /** 通常なら null。`reverse` ならマスクの色の画素だけを、そうでなければそれ以外を変えてよい。 */
  mask(): { color: string; reverse: boolean } | null;
}

/** 描画画面にツールバーウインドウを置く。 */
export function createToolbar(container: HTMLElement, config: Record<string, string>, history: History): Toolbar {
  // ツールごとに描画方法を記憶するため、定義を複製して持つ
  const groups: Tool[][] = TOOL_GROUPS.map((tools) => tools.map((tool) => ({ ...tool })));
  const shown = groups.map(() => 0);
  let selected = 0;
  let mask = 0;
  let maskColor = "#000000";
  let filling = false;
  const currentTool = (): Tool => groups[selected]![shown[selected]!]!;

  const textColor = config["tool_color_text"] ?? "#773333";
  const frameColor = config["tool_color_frame"] ?? "#000000";
  const buttonColor = config["tool_color_button"] ?? "#e8dfae";
  const button2Color = config["tool_color_button2"] ?? "#f8daaa";

  const toolbar = createWindow("neo-toolbar", messages().toolbar, config);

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
    createButton(buttonColor, `neo-tool${group}`),
  );
  const colorButton = createButton(buttonColor, "neo-color");
  setContent(colorButton, messages().color, COLOR_ICON);
  colorButton.classList.add("neo-has-list");
  const drawButton = createButton(button2Color, "neo-draw");
  const maskButton = createButton(button2Color, "neo-mask");
  maskButton.classList.add("neo-has-list");
  const maskStrip = document.createElement("div");
  maskStrip.className = "neo-mask-color";
  // 上の 3 本は現在の色の R・G・B か H・S・B、A は選択中のツールの不透明度
  const rgb = [0, 0, 0];
  const hsb = [0, 0, 0];
  let hsbMode = false;
  const toHex = () => toHexColor(rgb);
  const showColor = () => {
    colorSliders.forEach((slider, index) => slider.setValue((hsbMode ? hsb : rgb)[index]!));
  };
  const setHexColor = (color: string) => {
    for (let index = 0; index < 3; index++) rgb[index] = parseInt(color.slice(1 + index * 2, 3 + index * 2), 16);
    hsb.splice(0, 3, ...rgbToHsb(rgb[0]!, rgb[1]!, rgb[2]!));
    showColor();
  };
  const palette = createPalette(config, setHexColor);
  const RGB_LABELS = [["R", "#fa9696"], ["G", "#82f238"], ["B", "#8080ff"]] as const;
  const HSB_LABELS = [["H", "#ff00ff"], ["S", "#00ffff"], ["B", "#ffffff"]] as const;
  const colorSliders = RGB_LABELS.map(([name, fillColor], index) =>
    createSlider(name, fillColor, config, 0, (value) => {
      if (hsbMode) {
        hsb[index] = value;
        rgb.splice(0, 3, ...hsbToRgb(hsb[0]!, hsb[1]!, hsb[2]!));
      } else {
        rgb[index] = value;
      }
      palette.setCurrent(toHex());
    }),
  );
  const setColor = (r: number, g: number, b: number) => {
    rgb.splice(0, 3, r, g, b);
    hsb.splice(0, 3, ...rgbToHsb(r, g, b));
    showColor();
  };
  const colorWindow = createColorWindow(
    container,
    config,
    () => [rgb[0]!, rgb[1]!, rgb[2]!],
    (color) => {
      setColor(color[0]!, color[1]!, color[2]!);
      palette.setCurrent(toHex());
    },
  );
  const textureWindow = createTextureWindow(container, config, messages().texture);
  const fontWindow = createFontWindow(container, config, messages().font);
  /** スライダーの右クリックで、上の 3 本を R・G・B と H・S・B で切り替える */
  const toggleHsb = (event: MouseEvent) => {
    event.preventDefault();
    hsbMode = !hsbMode;
    if (hsbMode) hsb.splice(0, 3, ...rgbToHsb(rgb[0]!, rgb[1]!, rgb[2]!));
    colorSliders.forEach((slider, index) => {
      const [name, fillColor] = (hsbMode ? HSB_LABELS : RGB_LABELS)[index]!;
      slider.setLabel(name, fillColor);
    });
    showColor();
  };
  const alphaSlider = createSlider("A", "#c0c0c0", config, currentTool().alpha, (value) => {
    currentTool().alpha = value;
  });
  for (const slider of [...colorSliders, alphaSlider]) slider.element.addEventListener("contextmenu", toggleHsb);
  const size = createSize(config, (value) => {
    currentTool().size = value;
  });
  const layers = createLayers(config, container, history);
  toolbar.append(
    ...toolButtons,
    colorButton,
    drawButton,
    maskButton,
    palette.element,
    ...colorSliders.map((slider) => slider.element),
    alphaSlider.element,
    size.element,
    layers.row,
  );

  const render = () => {
    toolButtons.forEach((button, group) => {
      const { id } = groups[group]![shown[group]!]!;
      setContent(button, messages().tools[id]!, TOOL_ICONS[id]);
      button.classList.toggle("neo-selected", group === selected);
    });
    const draw = filling ? FILL : currentTool().draw;
    setContent(drawButton, draw === null ? "" : messages().draws[draw]!, draw === null ? undefined : DRAW_ICONS[draw]);
    drawButton.classList.toggle("neo-has-list", currentTool().draw !== null);
    maskButton.textContent = messages().masks[mask]!;
    maskStrip.style.backgroundColor = maskColor;
    maskButton.append(maskStrip);
    alphaSlider.setValue(currentTool().alpha);
    size.setValue(currentTool().size, currentTool().maxSize);
  };

  const controls: Toolbar = {
    tool: currentTool,
    color: toHex,
    texture: textureWindow.value,
    font: fontWindow.value,
    pickColor(r, g, b) {
      setColor(r, g, b);
      palette.pickCurrent(toHex());
    },
    setColor(color) {
      setHexColor(color);
      palette.setCurrent(toHex());
    },
    palette,
    layers,
    startFill() {
      filling = true;
      render();
    },
    filling: () => filling,
    mask: () => (mask === 0 ? null : { color: maskColor, reverse: mask === 2 }),
  };
  const selectTool = (group: number, index: number) => {
    selected = group;
    shown[group] = index;
    filling = false;
    render();
    controls.onToolChange?.();
  };
  const eraserGroup = groups.findIndex((tools) => tools.some(({ id }) => id === ERASER));
  const initialPen = (group: number, size: number): StoredPen => ({
    tool: { ...TOOL_GROUPS[group]![0]!, size },
    ...(group === eraserGroup ? {} : { rgb: [0, 0, 0] as const }),
  });
  size.element.after(createStoredPens<StoredPen>(config, messages().storedPen, {
    // PaintBBS NEO の初期値と同じ太さ（1・5・10 ドット）
    initial: [initialPen(0, 0), initialPen(eraserGroup, 4), initialPen(eraserGroup, 9)],
    saved: loadPens(),
    save: savePen,
    face: ({ tool, rgb }) => ({
      size: tool.size,
      label: messages().tools[tool.id]!,
      color: rgb ? toHexColor(rgb) : "#ffffff",
    }),
    capture: () => ({
      tool: { ...currentTool() },
      ...(selected === eraserGroup ? {} : { rgb: [rgb[0]!, rgb[1]!, rgb[2]!] as const }),
      extras: { mask, maskColor, filling, texture: textureWindow.value(), font: { ...fontWindow.value() } },
    }),
    restore({ tool, rgb, extras }) {
      const group = groups.findIndex((tools) => tools.some(({ id }) => id === tool.id));
      const index = groups[group]!.findIndex(({ id }) => id === tool.id);
      Object.assign(groups[group]![index]!, tool);
      if (rgb) controls.pickColor(...rgb);
      if (extras) {
        ({ mask, maskColor } = extras);
        textureWindow.set(extras.texture);
        fontWindow.set(extras.font);
      }
      selectTool(group, index);
      filling = extras?.filling ?? false;
      render();
    },
  }));
  attachColorMenu(colorButton, [
    { label: messages().color, open: colorWindow.open },
    { label: messages().texture.title, open: textureWindow.open },
    { label: messages().font.title, open: fontWindow.open },
  ]);

  // ボタンを押すと一覧を開く。押したまま選んで離すか、ボタンの上で離してから項目を押す
  const openList = (
    down: PointerEvent,
    button: HTMLElement,
    color: string,
    labels: readonly string[],
    icons: (string | undefined)[],
    choose: (index: number) => void,
  ) => {
    const list = document.createElement("div");
    list.className = "neo-list";
    list.style.top = `${button.offsetTop + button.offsetHeight}px`;
    labels.forEach((label, index) => {
      const item = createButton(color);
      setContent(item, label, icons[index]);
      list.append(item);
    });
    toolbar.append(list);
    const listening = new AbortController();
    const close = () => {
      listening.abort();
      list.remove();
    };
    let pressed: PointerEvent | undefined;
    const press = (event: PointerEvent) => {
      event.preventDefault();
      pressed = event;
      // タッチの暗黙キャプチャを外し、離した位置の要素に pointerup が届くようにする
      (event.target as Element).releasePointerCapture(event.pointerId);
    };
    press(down);
    // 一覧の外でも押したり離したりするので、文書全体で、各部品より先に受ける
    const options = { capture: true, signal: listening.signal };
    document.addEventListener("pointerdown", (event) => {
      if (pressed) return;
      const target = event.target as Element;
      if (list.contains(target)) return press(event);
      close();
      // 閉じるために押しただけなので、開き直したり描いたりしない
      if (!button.contains(target) && target.id !== "neo-canvas") return;
      event.stopPropagation();
      event.preventDefault();
    }, options);
    document.addEventListener("pointerup", (event) => {
      if (event.pointerId !== pressed?.pointerId) return;
      const start = pressed;
      pressed = undefined;
      const target = event.target as Node;
      if (start === down) {
        const distance = Math.max(Math.abs(event.clientX - start.clientX), Math.abs(event.clientY - start.clientY));
        // 一覧はすぐ下に開くので、タップの指が少しずれても項目を選んだことにしない
        if (button.contains(target) || (event.pointerType === "touch" && distance <= MAX_MOVE)) return;
      }
      close();
      const index = [...list.children].findIndex((item) => item.contains(target));
      if (index < 0) return;
      choose(index);
      render();
    }, { signal: listening.signal });
    document.addEventListener("pointercancel", (event) => {
      if (event.pointerId === pressed?.pointerId) close();
    }, options);
  };

  toolButtons.forEach((button, group) => {
    button.classList.add("neo-has-list");
    // 未選択なら表示中のツールをすぐ選び、選択中なら一覧を開く
    button.addEventListener("click", () => {
      if (group !== selected) selectTool(group, shown[group]!);
    });
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || group !== selected) return;
      const ids = groups[group]!.map(({ id }) => id);
      openList(event, button, buttonColor, ids.map((id) => messages().tools[id]!), ids.map((id) => TOOL_ICONS[id]), (index) => {
        selectTool(group, index);
      });
    });
  });
  drawButton.addEventListener("pointerdown", (event) => {
    const tool = currentTool();
    if (tool.draw === null) return;
    openList(event, drawButton, button2Color, messages().draws, DRAW_ICONS, (index) => {
      tool.draw = index;
      tool.maxSize = maxSizeFor(baseTool(tool.id)!, index);
      tool.size = Math.min(tool.size, tool.maxSize);
      filling = false;
    });
  });
  maskButton.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    maskColor = toHex();
    render();
  });
  maskButton.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    openList(event, maskButton, button2Color, messages().masks, [], (index) => {
      mask = index;
    });
  });

  render();
  container.append(toolbar);
  return controls;
}
