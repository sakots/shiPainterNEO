import { trackPointer } from "./drag";
import { rgb } from "./surface";
import { MAX_MOVE } from "./tap";

/** 指で押し続けて登録するまでの時間（ミリ秒） */
const HOLD_DELAY = 500;

/** `color` は地の色。`size` を数字で、`label` をツール名として示す。 */
interface PenFace {
  color: string;
  size: number;
  label: string;
}

/** 保管ペンの枠を並べた行を作る。押すと `restore` に渡し、右クリックで `capture` の設定に置き換える。 */
export function createStoredPens<Pen extends PenFace>(
  config: Record<string, string>,
  title: string,
  initial: readonly Pen[],
  capture: () => Pen,
  restore: (pen: Pen) => void,
): HTMLElement {
  const row = document.createElement("div");
  row.id = "neo-stored-pens";
  for (const first of initial) {
    let pen = first;
    const slot = document.createElement("div");
    slot.className = "neo-pen-slot";
    slot.style.borderColor = config["tool_color_frame"] ?? "#000000";
    const render = () => {
      const [r, g, b] = rgb(pen.color);
      slot.textContent = String(pen.size);
      slot.title = `${title}: ${pen.label} ${pen.size}`;
      slot.style.backgroundColor = pen.color;
      slot.style.color = r! * 299 + g! * 587 + b! * 114 > 128000 ? "#000000" : "#ffffff";
    };
    slot.addEventListener("click", () => restore(pen));
    const store = () => {
      pen = capture();
      render();
    };
    slot.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      store();
    });
    // 長押しで contextmenu を送らないブラウザがある。離したときの click は、登録したばかりの設定を呼ぶだけで何も変えない
    slot.addEventListener("pointerdown", (down) => {
      if (down.pointerType !== "touch" || down.button !== 0) return;
      const timer = window.setTimeout(store, HOLD_DELAY);
      trackPointer(slot, down, (event) => {
        if (Math.max(Math.abs(event.clientX - down.clientX), Math.abs(event.clientY - down.clientY)) > MAX_MOVE) window.clearTimeout(timer);
      }, () => window.clearTimeout(timer));
    });
    render();
    row.append(slot);
  }
  return row;
}
