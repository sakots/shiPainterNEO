import { createTextureStencil, TEXTURE_PERIOD, TEXTURE_TONES } from "./texture";
import { createWindow, keepInside } from "./window";

interface TextureLabels {
  title: string;
  none: string;
  diagonal: string;
  crosshatch: string;
  dots: string;
  vertical: string;
  horizontal: string;
}

export interface TextureWindow {
  open(): void;
  value(): number;
  set(id: number): void;
}

function preview(mask: Uint8Array | undefined): HTMLElement {
  const swatch = document.createElement("span");
  swatch.className = "neo-texture-preview";
  swatch.setAttribute("aria-hidden", "true");
  let path = "";
  if (mask) {
    for (let y = 0; y < TEXTURE_PERIOD; y++) {
      const row = y * TEXTURE_PERIOD;
      for (let x = 0; x < TEXTURE_PERIOD; x++) {
        if (mask[row + x] !== 0) continue;
        const start = x;
        while (x + 1 < TEXTURE_PERIOD && mask[row + x + 1] === 0) x++;
        const length = x - start + 1;
        path += `M${start} ${y}h${length}v1h-${length}z`;
      }
    }
  }
  swatch.innerHTML = `<svg width="${TEXTURE_PERIOD}" height="${TEXTURE_PERIOD}" viewBox="0 0 ${TEXTURE_PERIOD} ${TEXTURE_PERIOD}" shape-rendering="crispEdges">
    <rect width="100%" height="100%" fill="${mask ? "#fff" : "#000"}"/>
    <path d="${path}" fill="#000"/>
  </svg>`;
  return swatch;
}

export function createTextureWindow(
  container: HTMLElement,
  config: Record<string, string>,
  labels: TextureLabels,
): TextureWindow {
  const names = [
    labels.none, ...TEXTURE_TONES.map((tone) => `${tone}%`),
    labels.diagonal, labels.crosshatch, labels.dots, labels.vertical, labels.horizontal,
  ];
  let selected = 0;
  let win: HTMLElement | undefined;
  let options: HTMLButtonElement[] | undefined;

  const set = (id: number) => {
    if (id === selected || names[id] === undefined) return;
    options?.[selected]?.setAttribute("aria-pressed", "false");
    selected = id;
    options?.[selected]?.setAttribute("aria-pressed", "true");
  };

  const create = () => {
    const element = createWindow("neo-texture-window", labels.title, config, () => element.remove());
    element.classList.add("neo-color-tool-window");
    element.style.backgroundColor = config["window_color_bk"] ?? "#cfcfff";
    element.style.color = config["window_color_text"] ?? "#505078";
    const content = document.createElement("div");
    content.className = "neo-color-tool-content";
    const stencil = createTextureStencil(TEXTURE_PERIOD, TEXTURE_PERIOD);
    options = names.map((name, id) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "neo-texture-option";
      button.value = String(id);
      button.setAttribute("aria-pressed", String(id === selected));
      button.append(preview(stencil(id)), name);
      button.addEventListener("click", () => set(id));
      return button;
    });
    content.append(...options);
    element.append(content);
    return element;
  };

  return {
    open() {
      win ??= create();
      if (win.parentElement) return;
      container.append(win);
      keepInside(win);
    },
    value: () => selected,
    set,
  };
}
