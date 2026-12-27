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
    title.setPointerCapture(down.pointerId);
    const offsetX = down.clientX - win.offsetLeft;
    const offsetY = down.clientY - win.offsetTop;
    const move = (event: PointerEvent) => {
      win.style.left = `${event.clientX - offsetX}px`;
      win.style.top = `${event.clientY - offsetY}px`;
      win.style.right = "auto";
    };
    title.addEventListener("pointermove", move);
    title.addEventListener("pointerup", () => title.removeEventListener("pointermove", move), { once: true });
  });

  return win;
}
