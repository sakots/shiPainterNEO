export interface SizeRow {
  element: HTMLElement;
  setValue(value: number, max: number): void;
  /** ↑・↓ の矢印の色（現在の色） */
  setColor(color: string): void;
}

/** サイズの行を作る。`onChange` は操作で値が変わったときだけ呼ぶ。 */
export function createSize(config: Record<string, string>, onChange: (value: number) => void): SizeRow {
  let value = 0;
  let max = 1;
  const buttonColor = config["tool_color_button2"] ?? "#f8daaa";
  const frameColor = config["tool_color_frame"] ?? "#000000";

  const element = document.createElement("div");
  element.id = "neo-size";
  element.className = "neo-size";
  element.style.borderColor = frameColor;

  const view = document.createElement("div");
  view.className = "neo-size-view";
  view.style.color = config["tool_color_text"] ?? "#773333";

  const createButton = (className: string, arrow: string, delta: number) => {
    const button = document.createElement("div");
    button.className = className;
    button.textContent = arrow;
    button.style.backgroundColor = buttonColor;
    button.style.borderColor = frameColor;
    button.addEventListener("click", () => update(value + delta));
    return button;
  };
  const up = createButton("neo-size-up", "↑", -1);
  const down = createButton("neo-size-down", "↓", 1);
  const buttons = document.createElement("div");
  buttons.className = "neo-size-buttons";
  buttons.style.borderColor = frameColor;
  buttons.append(up, down);
  element.append(view, buttons);

  const render = () => {
    view.textContent = String(value);
    const percent = (value / max) * 100;
    view.style.background = `linear-gradient(to bottom, #000000 ${percent}%, ${buttonColor} ${percent}%)`;
  };
  const update = (next: number) => {
    next = Math.min(max, Math.max(0, next));
    if (next === value) return;
    value = next;
    render();
    onChange(value);
  };

  const fromPosition = (event: PointerEvent) => {
    const rect = view.getBoundingClientRect();
    update(Math.round(((event.clientY - rect.top) / rect.height) * max));
  };
  view.addEventListener("pointerdown", (event) => {
    view.setPointerCapture(event.pointerId);
    fromPosition(event);
    view.addEventListener("pointermove", fromPosition);
    view.addEventListener("pointerup", () => view.removeEventListener("pointermove", fromPosition), { once: true });
  });

  return {
    element,
    setValue(nextValue, nextMax) {
      value = nextValue;
      max = nextMax;
      render();
    },
    setColor(color) {
      up.style.color = color;
      down.style.color = color;
    },
  };
}
