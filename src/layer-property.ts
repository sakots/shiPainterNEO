import { createWindow } from "./window";

export type BlendMode = "normal" | "multiply" | "reverse";

const BLEND_MODES: readonly [BlendMode, string][] = [
  ["normal", "ノーマル"],
  ["multiply", "乗算"],
  ["reverse", "反転"],
];

export const isBlendMode = (value: unknown): value is BlendMode => BLEND_MODES.some(([mode]) => mode === value);

/** 描画画面の中央にレイヤーのプロパティのダイアログを開く。「了解」で `onApply` を呼ぶ。 */
export function openLayerProperty(
  container: HTMLElement,
  config: Record<string, string>,
  layer: { name: string; mode: BlendMode },
  onApply: (name: string, mode: BlendMode) => void,
): void {
  const dialog = createWindow("neo-layer-property", "プロパティ", config, () => dialog.remove());
  dialog.style.backgroundColor = config["window_color_bk"] ?? "#cfcfff";
  dialog.style.color = config["window_color_text"] ?? "#505078";
  dialog.style.borderColor = config["window_color_frame"] ?? "#000000";

  const name = document.createElement("input");
  name.value = layer.name;
  const mode = document.createElement("select");
  for (const [value, label] of BLEND_MODES) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    mode.append(option);
  }
  mode.value = layer.mode;
  const ok = document.createElement("button");
  ok.type = "button";
  ok.className = "neo-dialog-ok";
  ok.textContent = "了解";
  ok.addEventListener("click", () => {
    onApply(name.value, mode.value as BlendMode);
    dialog.remove();
  });

  const body = document.createElement("div");
  body.className = "neo-dialog-body";
  body.append(name, mode, ok);
  dialog.append(body);
  container.append(dialog);
  dialog.style.left = `${(container.clientWidth - dialog.offsetWidth) / 2}px`;
  dialog.style.top = `${(container.clientHeight - dialog.offsetHeight) / 2}px`;
}
