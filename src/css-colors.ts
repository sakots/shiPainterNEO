/** CSS で指定できる色と、その色を読むクラス（優先順）。`window_color_` は PaintBBS NEO のクラスで補う。 */
const CLASSES: Record<string, readonly string[]> = {
  color_bk: ["color_bk"],
  color_bk2: ["color_bk2"],
  color_bar: ["color_bar"],
  tool_color_button: ["tool_color_button"],
  // PaintBBS NEO 用のテーマの tool_color_button2 は暗く、選択済みに見える
  tool_color_button2: ["tool_color_button"],
  tool_color_text: ["tool_color_text"],
  tool_color_bar: ["tool_color_bar"],
  tool_color_frame: ["tool_color_frame"],
  window_color_bk: ["window_color_bk", "color_icon"],
  window_color_text: ["window_color_text", "color_text"],
  window_color_bar: ["window_color_bar", "color_bar"],
  window_color_bar_text: ["window_color_bar_text", "color_text"],
  window_color_frame: ["window_color_frame", "tool_color_frame"],
};
/** どのクラスにも指定が無いことを見分ける色 */
const UNSET = "rgb(1, 2, 3)";

/** `rgb(…)` を起動パラメータと同じ `#rrggbb` にする。半透明などはそのまま返す。 */
const toHex = (color: string): string => {
  const rgb = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color);
  return rgb ? `#${rgb.slice(1).map((value) => Number(value).toString(16).padStart(2, "0")).join("")}` : color;
};

/**
 * 起動パラメータ `config` に無い色を、掲示板の CSS の `.NEO .color_bk { color: … }` のような指定で埋める。
 * CSS の優先順位や `var()` に従うよう、要素を一時的に置いて計算後の色を読む。
 */
export function applyCssColors(config: Record<string, string>): void {
  const parent = document.createElement("div");
  parent.className = "NEO";
  parent.style.display = "none";
  parent.style.color = UNSET;
  const probe = document.createElement("div");
  parent.append(probe);
  document.body.append(parent);
  const unset = getComputedStyle(parent).color;
  const read = (className: string): string | undefined => {
    probe.className = className;
    const { color } = getComputedStyle(probe);
    return color === unset ? undefined : toHex(color);
  };
  for (const [name, classes] of Object.entries(CLASSES)) {
    if (config[name] !== undefined) continue;
    for (const className of classes) {
      const color = read(className);
      if (!color) continue;
      config[name] = color;
      break;
    }
  }
  parent.remove();
}
