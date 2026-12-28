import type { History } from "./history";
import { messages } from "./i18n";

/**
 * 描画画面の上端に「投稿」「窓」「進む」「戻る」「塗潰し」のバーを置き、取り消し・やり直しのショートカットを受ける。
 * 「投稿」が押されたらそのボタンを渡して `upload` を、「窓」が押されたら `toggleWindow` を、
 * 「塗潰し」が押されたら `fill` を呼ぶ。`toggleWindow` は広げているかどうかを返す。
 */
export function createTopbar(
  container: HTMLElement,
  config: Record<string, string>,
  history: History,
  upload: (button: HTMLButtonElement) => void,
  toggleWindow: () => boolean,
  fill: () => void,
): void {
  const bar = document.createElement("div");
  bar.id = "neo-topbar";
  bar.style.backgroundColor = config["window_color_bk"] ?? "#cfcfff";
  bar.style.color = config["window_color_text"] ?? "#505078";
  bar.style.borderColor = config["window_color_text"] ?? "#505078";
  const submit = document.createElement("button");
  submit.type = "button";
  submit.textContent = messages().submit;
  submit.addEventListener("click", () => upload(submit));
  const windowButton = document.createElement("button");
  windowButton.type = "button";
  windowButton.textContent = messages().window;
  windowButton.title = messages().windowHint;
  windowButton.setAttribute("aria-pressed", "false");
  windowButton.addEventListener("click", () => windowButton.setAttribute("aria-pressed", String(toggleWindow())));
  bar.append(submit, windowButton);
  for (const [label, action] of [
    [messages().redo, history.redo],
    [messages().undo, history.undo],
    [messages().fill, fill],
  ] as const) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", action);
    bar.append(button);
  }
  container.append(bar);

  // neo と同じく、Ctrl+Z・Ctrl+U で取り消し、Ctrl+Y・Ctrl+Alt+Z でやり直す
  const onKeyDown = (event: KeyboardEvent) => {
    // 描画画面が取り除かれたら受けるのをやめる
    if (!container.isConnected) {
      document.removeEventListener("keydown", onKeyDown);
      return;
    }
    const target = event.target;
    if (target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && target.type !== "button")) return;
    if (!event.ctrlKey || event.shiftKey) return;
    const key = event.key.toLowerCase();
    if (!event.altKey && (key === "z" || key === "u")) history.undo();
    else if ((!event.altKey && key === "y") || (event.altKey && key === "z")) history.redo();
    else return;
    event.preventDefault();
  };
  document.addEventListener("keydown", onKeyDown);
}
