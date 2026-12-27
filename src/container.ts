const toInt = (value: string | null | undefined, fallback: number): number =>
  parseInt(value ?? "", 10) || fallback;

/** 起動対象を描画画面に置き換え、キャンバスを中央に置く。描画画面を返す。 */
export function createContainer(applet: HTMLElement, config: Record<string, string>): HTMLElement {
  const container = document.createElement("div");
  container.id = "neo-container";
  container.style.width = `${toInt(applet.dataset["width"] ?? applet.getAttribute("width"), 450)}px`;
  container.style.height = `${toInt(applet.dataset["height"] ?? applet.getAttribute("height"), 470)}px`;
  container.style.backgroundColor = config["color_bk"] ?? "#ccccff";

  const canvas = document.createElement("canvas");
  canvas.id = "neo-canvas";
  canvas.width = toInt(config["image_width"], 300);
  canvas.height = toInt(config["image_height"], 300);

  const neo = document.createElement("div");
  neo.id = "NEO";
  neo.className = "NEO";
  container.append(canvas);
  neo.append(container);
  applet.replaceWith(neo);
  return container;
}
