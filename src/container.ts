import { version } from "../package.json";
import { language } from "./i18n";

const toInt = (value: string | null | undefined, fallback: number): number =>
  parseInt(value ?? "", 10) || fallback;

/** キャンバスの大きさ */
export const canvasSize = (config: Record<string, string>) => ({
  width: toInt(config["image_width"], 300),
  height: toInt(config["image_height"], 300),
});

/** `1.0.0-alpha.2` を `1.0.0α2` のようにする */
export const versionLabel = (value: string): string =>
  value.replace(/-alpha\.?/, "α").replace(/-beta\.?/, "β");

/** 起動対象を、キャンバスの入った描画画面に置き換える。描画画面を返す。 */
export function createContainer(applet: HTMLElement, config: Record<string, string>): HTMLElement {
  const container = document.createElement("div");
  container.id = "neo-container";
  container.style.width = `${toInt(applet.dataset["width"] ?? applet.getAttribute("width"), 450)}px`;
  container.style.height = `${toInt(applet.dataset["height"] ?? applet.getAttribute("height"), 470)}px`;
  container.style.backgroundColor = config["color_bk"] ?? "#ccccff";
  container.style.setProperty("--neo-grid", config["color_bk2"] ?? "#bbbbff");

  const canvas = document.createElement("canvas");
  canvas.id = "neo-canvas";
  Object.assign(canvas, canvasSize(config));

  const neo = document.createElement("div");
  neo.id = "NEO";
  neo.className = "NEO";
  neo.lang = language();
  // ウインドウと上端のバーの色。CSS から使う
  neo.style.setProperty("--neo-bk", config["window_color_bk"] ?? "#cfcfff");
  neo.style.setProperty("--neo-text", config["window_color_text"] ?? "#505078");
  const label = document.createElement("a");
  label.href = "https://oekakibbs.moe";
  // 描いている絵から離れないよう、新しいタブで開く
  label.target = "_blank";
  label.rel = "noopener";
  label.id = "neo-version";
  label.textContent = `${language() === "ja" ? "しぃペインター" : "ShiPainter"}NEO ${versionLabel(version)}`;
  container.append(canvas, label);
  neo.append(container);
  applet.replaceWith(neo);
  return container;
}
