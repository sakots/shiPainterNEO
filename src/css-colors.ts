/** CSS のクラスで指定できる色と、指定が無いときに使う PaintBBS NEO のクラス */
const CLASSES: Record<string, string | undefined> = {
  color_bk: undefined,
  color_bk2: undefined,
  color_bar: undefined,
  tool_color_button: undefined,
  tool_color_button2: undefined,
  tool_color_text: undefined,
  tool_color_bar: undefined,
  tool_color_frame: undefined,
  window_color_bk: "color_icon",
  window_color_text: "color_text",
  window_color_bar: "color_bar",
  window_color_bar_text: "color_text",
  window_color_frame: "tool_color_frame",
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
  const read = (className: string | undefined): string | undefined => {
    if (!className) return undefined;
    probe.className = className;
    const { color } = getComputedStyle(probe);
    return color === unset ? undefined : toHex(color);
  };
  for (const [name, fallback] of Object.entries(CLASSES)) {
    const color = config[name] ?? read(name) ?? read(fallback);
    if (color) config[name] = color;
  }
  parent.remove();
}
