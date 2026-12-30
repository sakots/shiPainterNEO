import { trackPointer } from "./drag";
import { rgb } from "./surface";
import { MAX_MOVE } from "./tap";

/** 指で押し続けて登録するまでの時間（ミリ秒） */
const HOLD_DELAY = 500;
/** 空の枠に示す文字 */
const EMPTY = "＋";
/** 「▼」で開く枠の数 */
const EXTRA_SLOTS = 12;

const distance = (a: PointerEvent, b: PointerEvent) => Math.max(Math.abs(a.clientX - b.clientX), Math.abs(a.clientY - b.clientY));

/** 枠の見た目。`color` は地の色。`size` を数字で、`label` をツール名として示す。 */
interface PenFace {
  color: string;
  size: number;
  label: string;
}

/**
 * 保管ペンの枠を並べた行を作る。押すと `restore` に渡し、右クリックか長押しで `capture` の設定に置き換える。
 * Shift+クリックで最初の状態に戻す。変えた枠は、番号と一緒に `save` に渡す。右端の「▼」で、追加の枠の一覧を上に開く。
 */
export function createStoredPens<Pen>(
  config: Record<string, string>,
  title: string,
  { initial, saved, face, capture, restore, save }: {
    initial: readonly Pen[];
    /** 枠の順に並んだ、前に登録したペン */
    saved: readonly (Pen | undefined)[];
    face: (pen: Pen) => PenFace;
    capture: () => Pen;
    restore: (pen: Pen) => void;
    save: (index: number, pen: Pen | undefined) => void;
  },
): HTMLElement {
  const buttonColor = config["tool_color_button2"] ?? "#f8daaa";
  const textColor = config["tool_color_text"] ?? "#773333";
  const frameColor = config["tool_color_frame"] ?? "#000000";

  const createSlot = (index: number) => {
    let pen = saved[index] ?? initial[index];
    const slot = document.createElement("div");
    slot.className = "neo-pen-slot";
    slot.style.borderColor = frameColor;
    // 長押しで登録した指を離したときの click を捨てる
    let held = false;
    const render = () => {
      const shown = pen && face(pen);
      slot.textContent = shown ? String(shown.size) : EMPTY;
      slot.title = shown ? `${title}: ${shown.label} ${shown.size}` : title;
      slot.style.backgroundColor = shown?.color ?? buttonColor;
      const [r, g, b] = rgb(shown?.color ?? "#000000");
      slot.style.color = !shown ? textColor : r! * 299 + g! * 587 + b! * 114 > 128000 ? "#000000" : "#ffffff";
    };
    const store = () => {
      pen = capture();
      save(index, pen);
      render();
    };
    slot.addEventListener("click", (event) => {
      if (held) return;
      if (event.shiftKey) {
        pen = initial[index];
        save(index, undefined);
        return render();
      }
      // 空の枠なら、今のペンを登録してそのまま描けるように閉じる
      close();
      if (pen) restore(pen);
      else store();
    });
    slot.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      store();
    });
    // 長押しで contextmenu を送らないブラウザがある
    slot.addEventListener("pointerdown", (down) => {
      held = false;
      if (down.pointerType !== "touch" || down.button !== 0) return;
      const timer = window.setTimeout(() => {
        held = true;
        store();
      }, HOLD_DELAY);
      trackPointer(slot, down, (event) => {
        if (distance(event, down) > MAX_MOVE) window.clearTimeout(timer);
      }, () => window.clearTimeout(timer));
    });
    render();
    return slot;
  };

  const row = document.createElement("div");
  row.id = "neo-stored-pens";
  const more = document.createElement("div");
  more.id = "neo-pen-more";
  more.textContent = "▼";
  more.title = title;
  more.style.backgroundColor = buttonColor;
  more.style.color = textColor;
  more.style.borderColor = frameColor;
  const list = document.createElement("div");
  list.className = "neo-list neo-pen-list";
  list.style.backgroundColor = frameColor;
  list.append(...Array.from({ length: EXTRA_SLOTS }, (_, index) => createSlot(initial.length + index)));

  let listening: AbortController | undefined;
  const close = () => {
    listening?.abort();
    list.remove();
  };
  more.addEventListener("pointerdown", (down) => {
    if (down.button !== 0) return;
    down.preventDefault();
    const toolbar = row.parentElement!;
    list.style.bottom = `${toolbar.clientHeight - row.offsetTop}px`;
    toolbar.append(list);
    listening = new AbortController();
    const options = { capture: true, signal: listening.signal };
    // ほかの一覧と同じく、押したまま枠の上で離しても選べる
    if (more.hasPointerCapture(down.pointerId)) more.releasePointerCapture(down.pointerId);
    let opening = true;
    document.addEventListener("pointerup", (event) => {
      if (!opening || event.pointerId !== down.pointerId) return;
      opening = false;
      // 一覧はすぐ上に開くので、タップの指が少しずれても枠を選んだことにしない
      if (event.pointerType === "touch" && distance(event, down) <= MAX_MOVE) return;
      const target = event.target;
      // 空の枠には、押したときだけ登録する
      if (target instanceof HTMLElement && target.parentElement === list && target.textContent !== EMPTY) target.click();
    }, options);
    document.addEventListener("pointerdown", (event) => {
      const target = event.target as Element;
      if (list.contains(target) || target.id === "neo-right") return;
      close();
      // 閉じるために押しただけなので、開き直したり描いたりしない
      if (target !== more && target.id !== "neo-canvas") return;
      event.stopPropagation();
      event.preventDefault();
    }, options);
  });

  row.append(...initial.map((_, index) => createSlot(index)), more);
  return row;
}
