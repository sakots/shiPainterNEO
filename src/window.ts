import { trackPointer } from "./drag";
import { TOPBAR } from "./view";

/**
 * `win` を (`left`, `top`) に置く。描画画面の外に出るか上端のバーに重なるなら、中に入れる。
 * 収まらない大きさなら左上に合わせ、タイトルを残す。
 */
function place(win: HTMLElement, left: number, top: number): void {
  const { clientWidth, clientHeight } = win.parentElement!;
  const x = Math.max(0, Math.min(left, clientWidth - win.offsetWidth));
  const y = Math.max(TOPBAR, Math.min(top, clientHeight - win.offsetHeight));
  if (x !== win.offsetLeft) {
    win.style.left = `${x}px`;
    win.style.right = "auto";
  }
  if (y !== win.offsetTop) win.style.top = `${y}px`;
}

/** 描画画面やウインドウの大きさが変わった後に、はみ出したウインドウを中に入れる */
export const keepInside = (win: HTMLElement): void => place(win, win.offsetLeft, win.offsetTop);

/** タイトルをドラッグして動かせるウインドウを作る。`onClose` を渡すとタイトル右端に × を置く。 */
export function createWindow(
  id: string,
  titleText: string,
  config: Record<string, string>,
  onClose?: () => void,
): HTMLElement {
  const win = document.createElement("div");
  win.id = id;
  win.className = "neo-window";
  win.style.borderColor = config["window_color_frame"] ?? "#000000";

  const title = document.createElement("div");
  title.className = "neo-window-title";
  title.textContent = titleText;
  title.style.backgroundColor = config["window_color_bar"] ?? "#6666ff";
  title.style.color = config["window_color_bar_text"] ?? "#ffffff";
  if (onClose) {
    const close = document.createElement("div");
    close.className = "neo-window-close";
    close.textContent = "×";
    close.addEventListener("pointerdown", (event) => event.stopPropagation());
    close.addEventListener("click", onClose);
    title.append(close);
  }
  win.append(title);

  title.addEventListener("pointerdown", (down) => {
    const offsetX = down.clientX - win.offsetLeft;
    const offsetY = down.clientY - win.offsetTop;
    trackPointer(title, down, (event) => {
      place(win, event.clientX - offsetX, event.clientY - offsetY);
    });
  });

  return win;
}
