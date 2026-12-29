import { createWindow, keepInside } from "./window";

const SLOTS = 8;

/** 右クリックでも登録モードでも、同じ枠に現在の設定を保存する。 */
export function createStoredPenWindow<Pen extends { color: string; label: string }>(
  container: HTMLElement,
  config: Record<string, string>,
  labels: { title: string; save: string; empty: string },
  capture: () => Pen,
  restore: (pen: Pen) => void,
): { open(): void } {
  let win: HTMLElement | undefined;
  let saveButton: HTMLButtonElement;
  let saving = false;
  const slots: (Pen | undefined)[] = [];
  const mode = (value: boolean) => {
    saving = value;
    saveButton.setAttribute("aria-pressed", String(value));
  };

  const create = () => {
    const panel = createWindow("neo-stored-pen-window", labels.title, config, () => {
      mode(false);
      panel.remove();
    });
    panel.classList.add("neo-color-tool-window");
    const content = document.createElement("div");
    content.className = "neo-color-tool-content";
    saveButton = document.createElement("button");
    saveButton.id = "neo-store-pen";
    saveButton.type = "button";
    saveButton.textContent = labels.save;
    mode(false);
    saveButton.addEventListener("click", () => mode(!saving));
    const grid = document.createElement("div");
    grid.className = "neo-pen-slots";
    for (let index = 0; index < SLOTS; index++) {
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "neo-pen-slot";
      slot.textContent = String(index + 1);
      slot.setAttribute("aria-label", `${index + 1}: ${labels.empty}`);
      const swatch = document.createElement("span");
      swatch.className = "neo-pen-swatch";
      slot.prepend(swatch);
      const save = () => {
        const pen = capture();
        slots[index] = pen;
        swatch.style.backgroundColor = pen.color;
        slot.title = pen.label;
        slot.setAttribute("aria-label", `${index + 1}: ${pen.label}`);
        mode(false);
      };
      slot.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        save();
      });
      slot.addEventListener("click", () => {
        if (saving) return save();
        const pen = slots[index];
        if (pen) restore(pen);
      });
      grid.append(slot);
    }
    content.append(saveButton, grid);
    panel.append(content);
    return panel;
  };

  return {
    open() {
      win ??= create();
      container.append(win);
      keepInside(win);
    },
  };
}
