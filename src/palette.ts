/** 既定の色。`color_N` の番号順（先頭が `color_1`）。 */
const DEFAULT_COLORS = [
  "#ffffff", "#000000",
  "#888888", "#b47575",
  "#c096c0", "#fa9696",
  "#8080ff", "#ffb6ff",
  "#e7e58d", "#25c7c9",
  "#99cb7b", "#e7962d",
  "#f9ddcf", "#fcece2",
];

/** 番号順の位置を表示順（行ごとに左が偶数番号、右が奇数番号）の位置にする。逆変換も同じ。 */
const toDisplayIndex = (index: number) => index ^ 1;

export interface Palette {
  element: HTMLElement;
  /** 現在の色を変え、選択中の色があればその色も変える */
  setCurrent(color: string): void;
  /** 選択中の色は変えずに、現在の色だけを変える */
  pickCurrent(color: string): void;
  /** 表示順の 14 色 */
  colors(): string[];
  /** 表示順の色と、その初期色を置き換える。正しくない色は元のまま残す。 */
  setColors(next: readonly string[]): void;
}

/** `#rrggbb` か */
export const isHexColor = (color: string) => /^#[0-9a-f]{6}$/i.test(color);

/** ツールバーに置くパレットを作る。`onSelect` はクリックで色を選んだときに呼ぶ。 */
export function createPalette(config: Record<string, string>, onSelect: (color: string) => void): Palette {
  const initial = DEFAULT_COLORS.map((color, index) => config[`color_${index + 1}`] ?? color);
  const colors = [...initial];
  let current = "#000000";
  let selected = -1;

  const palette = document.createElement("div");
  palette.id = "neo-palette";
  const frameColor = config["tool_color_frame"] ?? "#000000";
  const tips = colors.map((_, displayIndex) => {
    const tip = document.createElement("div");
    tip.className = "neo-color-tip";
    tip.style.borderColor = frameColor;
    const index = toDisplayIndex(displayIndex);
    tip.addEventListener("click", (event) => {
      if (event.shiftKey) {
        colors[index] = initial[index]!;
      } else {
        current = colors[index]!;
        selected = index;
        onSelect(current);
      }
      render();
    });
    tip.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      colors[index] = current;
      render();
    });
    return tip;
  });
  palette.append(...tips);

  const render = () => {
    tips.forEach((tip, displayIndex) => {
      const index = toDisplayIndex(displayIndex);
      tip.style.backgroundColor = colors[index]!;
      tip.classList.toggle("neo-selected", index === selected);
    });
  };

  render();
  return {
    element: palette,
    setCurrent(color) {
      current = color;
      if (selected >= 0) colors[selected] = color;
      render();
    },
    pickCurrent(color) {
      current = color;
    },
    colors: () => tips.map((_, displayIndex) => colors[toDisplayIndex(displayIndex)]!),
    setColors(next) {
      next.slice(0, tips.length).forEach((color, displayIndex) => {
        if (!isHexColor(color)) return;
        const index = toDisplayIndex(displayIndex);
        colors[index] = initial[index] = color.toLowerCase();
      });
      // 現在の色は変えないので、続けてスライダーを動かしても入れ替えた色を上書きさせない
      selected = -1;
      render();
    },
  };
}
