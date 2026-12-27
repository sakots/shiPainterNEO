const MAX = 255;

export interface Slider {
  element: HTMLElement;
  setValue(value: number): void;
  /** 表示する名前と地の色を変える。値は変えない。 */
  setLabel(name: string, fillColor: string): void;
}

/** 名前と値（0〜255）を表示するスライダーを 1 行作る。`onChange` は操作で値が変わったときだけ呼ぶ。 */
export function createSlider(
  initialName: string,
  initialFill: string,
  config: Record<string, string>,
  initial: number,
  onChange: (value: number) => void,
): Slider {
  let value = initial;
  let name = initialName;
  let fillColor = initialFill;
  const buttonColor = config["tool_color_button2"] ?? "#f8daaa";
  const frameColor = config["tool_color_frame"] ?? "#000000";
  const barColor = config["tool_color_bar"] ?? "#ddddff";

  const element = document.createElement("div");
  element.id = `neo-slider-${name.toLowerCase()}`;
  element.className = "neo-slider";
  element.style.borderColor = frameColor;
  element.style.color = config["tool_color_text"] ?? "#773333";

  const createEnd = (className: string, delta: number) => {
    const end = document.createElement("div");
    end.className = className;
    end.style.backgroundColor = buttonColor;
    end.style.borderColor = frameColor;
    end.addEventListener("click", () => update(value + delta));
    return end;
  };
  const bar = document.createElement("div");
  bar.className = "neo-slider-bar";
  element.append(createEnd("neo-slider-down", -1), bar, createEnd("neo-slider-up", 1));

  const render = () => {
    bar.textContent = `${name}${value}`;
    const percent = (value / MAX) * 100;
    bar.style.background = `linear-gradient(to right, ${fillColor} ${percent}%, ${barColor} ${percent}%)`;
  };
  const update = (next: number) => {
    next = Math.min(MAX, Math.max(0, next));
    if (next === value) return;
    value = next;
    render();
    onChange(value);
  };

  const fromPosition = (event: PointerEvent) => {
    const rect = bar.getBoundingClientRect();
    update(Math.round(((event.clientX - rect.left) / rect.width) * MAX));
  };
  bar.addEventListener("pointerdown", (down) => {
    if (down.button !== 0) return;
    bar.setPointerCapture(down.pointerId);
    fromPosition(down);
    bar.addEventListener("pointermove", fromPosition);
    bar.addEventListener("pointerup", () => bar.removeEventListener("pointermove", fromPosition), { once: true });
  });

  render();
  return {
    element,
    setValue(next) {
      value = next;
      render();
    },
    setLabel(nextName, nextFill) {
      name = nextName;
      fillColor = nextFill;
      render();
    },
  };
}
