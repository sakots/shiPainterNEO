import { messages } from "./i18n";
import { createWindow } from "./window";

export type BlendMode = "normal" | "multiply" | "reverse";

const BLEND_MODES: readonly BlendMode[] = ["normal", "multiply", "reverse"];

export const isBlendMode = (value: unknown): value is BlendMode => BLEND_MODES.some((mode) => mode === value);

/** 描画画面の中央にレイヤーのプロパティのダイアログを開く。「了解」で `onApply` を呼ぶ。 */
export function openLayerProperty(
  container: HTMLElement,
  config: Record<string, string>,
  layer: { name: string; mode: BlendMode },
  onApply: (name: string, mode: BlendMode) => void,
): void {
  const dialog = createWindow("neo-layer-property", messages().property, config, () => dialog.remove());
  dialog.style.backgroundColor = config["window_color_bk"] ?? "#cfcfff";
  dialog.style.color = config["window_color_text"] ?? "#505078";

  const name = document.createElement("input");
  name.value = layer.name;
  const mode = document.createElement("select");
  for (const value of BLEND_MODES) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = messages().blends[value];
    mode.append(option);
  }
  mode.value = layer.mode;
  const ok = document.createElement("button");
  ok.type = "button";
  ok.className = "neo-dialog-ok";
  ok.textContent = messages().ok;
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
