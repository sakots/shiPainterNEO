import { version } from "../package.json";
import { language } from "./i18n";

const toInt = (value: string | null | undefined, fallback: number): number =>
  parseInt(value ?? "", 10) || fallback;

/** キャンバスの大きさ */
export const canvasSize = (config: Record<string, string>) => ({
  width: toInt(config["image_width"], 300),
  height: toInt(config["image_height"], 300),
});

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
  const versionLabel = document.createElement("div");
  versionLabel.id = "neo-version";
  versionLabel.textContent = `ShiPainterNEO ${version.replace(/-alpha\.?/, "α")}`;
  versionLabel.style.backgroundColor = config["window_color_bk"] ?? "#cfcfff";
  versionLabel.style.color = config["window_color_text"] ?? "#505078";
  container.append(canvas, versionLabel);
  neo.append(container);
  applet.replaceWith(neo);
  return container;
}
