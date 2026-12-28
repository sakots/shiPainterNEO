/** 右クリックに反応する部品 */
const TARGETS = "#neo-canvas, .neo-color-tip, .neo-slider, #neo-mask, #neo-layer";

/**
 * 上端のバー `bar` に「右」ボタンを置く。押すと、次に押した所を 1 回だけ右クリックとして扱う。
 * neo と同じく、タッチできる端末か、`neo_show_right_button` が `true` のときだけ置く。
 */
export function createRightButton(container: HTMLElement, bar: HTMLElement, config: Record<string, string>): void {
  if (navigator.maxTouchPoints === 0 && config["neo_show_right_button"] !== "true") return;
  const button = document.createElement("button");
  button.type = "button";
  button.id = "neo-right";
  button.textContent = "右";
  button.title = "次に押した所を右クリックとして扱う";
  let armed = false;
  const setArmed = (next: boolean) => {
    armed = next;
    button.setAttribute("aria-pressed", String(armed));
  };
  setArmed(false);
  // タッチの click は遅れて届き、すぐ次を押すと間に合わないので、離したときに切り替える
  button.addEventListener("pointerup", (event) => {
    if (event.button === 0) setArmed(!armed);
  });
  button.addEventListener("click", (event) => {
    // キーボードで押したとき
    if (event.detail === 0) setArmed(!armed);
  });
  bar.append(button);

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
    if (button.contains(event.target)) return;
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
    skipClick = true;
    setArmed(false);
    if (event.type === "pointercancel") return;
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
    // 「右」の click が遅れて届いても、止める相手と取り違えない
    if (!skipClick || (event.target instanceof Node && button.contains(event.target))) return;
    skipClick = false;
    stop(event);
  }, true);
}
