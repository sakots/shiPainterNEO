import { DEFAULT_FONT, type FontStyle } from "./text";
import { createWindow, keepInside } from "./window";

interface FontLabels {
  title: string;
  family: string;
  sans: string;
  serif: string;
  monospace: string;
  custom: string;
  bold: string;
  italic: string;
  vertical: string;
}

export interface FontWindow {
  open(): void;
  value(): FontStyle;
  set(style: FontStyle): void;
}

interface FontWindowView {
  element: HTMLElement;
  family: HTMLSelectElement;
  showStyle(): void;
}

export function createFontWindow(container: HTMLElement, config: Record<string, string>, labels: FontLabels): FontWindow {
  let style = { ...DEFAULT_FONT };
  let view: FontWindowView | undefined;
  let previousFocus: HTMLElement | null = null;

  function create(): FontWindowView {
    const close = () => {
      const restoreFocus = element.contains(document.activeElement);
      element.remove();
      if (restoreFocus && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
      previousFocus = null;
    };
    const element = createWindow("neo-font-window", labels.title, config, close);
    element.classList.add("neo-color-tool-window");
    element.style.backgroundColor = config["window_color_bk"] ?? "#cfcfff";
    const closeButton = element.querySelector<HTMLElement>(".neo-window-close")!;
    closeButton.setAttribute("role", "button");
    closeButton.tabIndex = 0;
    closeButton.addEventListener("keydown", (event) => {
      if (event.key === " ") event.preventDefault();
      if (event.key === "Enter") {
        event.preventDefault();
        close();
      }
    });
    closeButton.addEventListener("keyup", (event) => {
      if (event.key !== " ") return;
      event.preventDefault();
      close();
    });
    element.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      close();
    });

    const content = document.createElement("div");
    content.className = "neo-color-tool-content";
    const familyLabel = document.createElement("label");
    const family = document.createElement("select");
    const appendOption = (value: string, label: string) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      family.append(option);
      return option;
    };
    appendOption(DEFAULT_FONT.family, labels.sans);
    appendOption("serif", labels.serif);
    appendOption("monospace", labels.monospace);
    appendOption("", labels.custom);
    const custom = document.createElement("input");
    custom.type = "text";
    custom.autocomplete = "off";
    custom.setAttribute("aria-label", labels.custom);
    custom.addEventListener("input", () => { style.family = custom.value.trim() || DEFAULT_FONT.family; });
    family.addEventListener("change", () => {
      custom.hidden = family.value !== "";
      style.family = family.value || custom.value.trim() || DEFAULT_FONT.family;
    });
    familyLabel.append(labels.family, family);
    content.append(familyLabel, custom);

    const checkboxes = (["bold", "italic", "vertical"] as const).map((key) => {
      const input = document.createElement("input");
      input.type = "checkbox";
      input.addEventListener("change", () => { style[key] = input.checked; });
      const label = document.createElement("label");
      label.append(input, labels[key]);
      content.append(label);
      return { key, input };
    });
    element.append(content);

    return {
      element, family,
      showStyle() {
        family.value = style.family;
        custom.hidden = family.selectedIndex >= 0;
        if (!custom.hidden) {
          family.value = "";
          custom.value = style.family;
        }
        for (const { key, input } of checkboxes) input.checked = style[key];
      },
    };
  }

  return {
    open() {
      view ??= create();
      if (view.element.parentElement) return;
      const focused = document.activeElement;
      previousFocus = focused instanceof HTMLElement ? focused : null;
      view.showStyle();
      container.append(view.element);
      keepInside(view.element);
      view.family.focus({ preventScroll: true });
    },
    value(): FontStyle {
      return { ...style };
    },
    set(next: FontStyle): void {
      style = { ...next };
      view?.showStyle();
    },
  };
}
