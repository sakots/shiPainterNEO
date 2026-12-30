import { trackPointer } from "./drag";
import { messages } from "./i18n";
import { MAX_MOVE } from "./tap";

/** 右クリックに反応する部品 */
const TARGETS = "#neo-canvas, .neo-color-tip, .neo-slider, #neo-mask, .neo-pen-slot, #neo-layer";

/**
 * 「右」ボタンを画面の右端に浮かべる。押すと、次に押した所を 1 回だけ右クリックとして扱う。上下にドラッグすると動く。
 * neo と同じく、タッチできる端末か、`neo_show_right_button` が `true` のときだけ置く。
 */
export function createRightButton(container: HTMLElement, config: Record<string, string>): void {
  if (navigator.maxTouchPoints === 0 && config["neo_show_right_button"] !== "true") return;
  const button = document.createElement("button");
  button.type = "button";
  button.id = "neo-right";
  button.textContent = messages().right;
  button.title = messages().rightHint;
  button.style.setProperty("--neo-bk", config["window_color_bk"] ?? "#cfcfff");
  button.style.setProperty("--neo-text", config["window_color_text"] ?? "#505078");
  let armed = false;
  const setArmed = (next: boolean) => {
    armed = next;
    button.setAttribute("aria-pressed", String(armed));
  };
  setArmed(false);
  // 見えている範囲の中での上下の位置（上端 0、下端 1）。ツールバーと重なりにくい所から始める
  let ratio = 0.7;
  const viewport = window.visualViewport!;
  const place = () => {
    // ページが端末の幅より広いと fixed の右端も画面の外になるので、見えている範囲から求める
    const { offsetLeft, offsetTop, width, height } = viewport;
    const left = Math.min(container.getBoundingClientRect().right, offsetLeft + width - button.offsetWidth);
    button.style.left = `${Math.max(offsetLeft, left)}px`;
    button.style.top = `${offsetTop + ratio * (height - button.offsetHeight)}px`;
  };
  // タッチの click は遅れて届き、すぐ次を押すと間に合わないので、離したときに切り替える
  button.addEventListener("pointerdown", (down) => {
    if (down.button !== 0) return;
    const range = viewport.height - button.offsetHeight;
    const start = ratio * range;
    let moved = false;
    trackPointer(button, down, (event) => {
      const distance = event.clientY - down.clientY;
      moved ||= Math.max(Math.abs(event.clientX - down.clientX), Math.abs(distance)) > MAX_MOVE;
      if (!moved) return;
      ratio = Math.min(1, Math.max(0, (start + distance) / range));
      place();
    }, (event) => {
      if (!moved && event.type !== "pointercancel") setArmed(!armed);
    });
  });
  button.addEventListener("contextmenu", (event) => event.preventDefault());
  button.addEventListener("click", (event) => {
    // キーボードで押したとき
    if (event.detail === 0) setArmed(!armed);
  });
  container.parentElement!.append(button);
  place();
  const listening = new AbortController();
  const follow = () => {
    // 描画画面が取り除かれたら追うのをやめる
    if (button.isConnected) place();
    else listening.abort();
  };
  const { signal } = listening;
  for (const type of ["resize", "scroll"]) {
    viewport.addEventListener(type, follow, { signal });
    window.addEventListener(type, follow, { signal, passive: true });
  }
  document.addEventListener("neo:fullscreenchange", follow, { signal });

  // 右クリックに置き換えている操作
  let active: { pointerId: number; target: Element } | undefined;
  // 自分で送ったイベントを、もう一度置き換えない
  let sending = false;
  let skipClick = false;
  const send = (target: Element, event: Event) => {
    sending = true;
    target.dispatchEvent(event);
    sending = false;
  };
  const stop = (event: Event) => {
    event.stopPropagation();
    event.preventDefault();
  };

  // 各部品より先に受ける
  container.addEventListener("pointerdown", (event) => {
    if (sending) return;
    skipClick = false;
    if (!armed || active || event.button !== 0 || !(event.target instanceof Element)) return;
    const { target, pointerId, pointerType, clientX, clientY } = event;
    if (!target.closest(TARGETS)) {
      setArmed(false);
      return;
    }
    stop(event);
    active = { pointerId, target };
    send(target, new PointerEvent("pointerdown", {
      bubbles: true, cancelable: true, pointerId, pointerType, clientX, clientY, button: 2, buttons: 2,
    }));
  }, true);
  const end = (event: PointerEvent) => {
    if (active?.pointerId !== event.pointerId) return;
    const { target } = active;
    active = undefined;
    // 中断されたら、もう一度押せるよう解除しない
    if (event.type === "pointercancel") return;
    skipClick = true;
    setArmed(false);
    send(target, new MouseEvent("contextmenu", {
      bubbles: true, cancelable: true, clientX: event.clientX, clientY: event.clientY, button: 2,
    }));
  };
  container.addEventListener("pointerup", end, true);
  container.addEventListener("pointercancel", end, true);
  container.addEventListener("contextmenu", (event) => {
    // 押し続けたときにブラウザが送る分。離したときに自分で送る
    if (active && !sending) stop(event);
  }, true);
  container.addEventListener("click", (event) => {
    if (!skipClick) return;
    skipClick = false;
    stop(event);
  }, true);
}
