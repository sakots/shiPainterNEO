/** これより大きく動いたらタップとみなさない（縦横のドット数） */
export const MAX_MOVE = 10;
/** タップの後、ブラウザの `click` が遅れて届きうる時間（ミリ秒） */
const LATE_CLICK = 700;
/** ブラウザの動作に任せる要素 */
const NATIVE = "input, select, textarea, label";

/**
 * 描画画面の中のタップを、ブラウザの `click` を待たずに、指を離した時点で `click` として届ける。
 * 線を引いた直後など、ブラウザが `click` を送らないことがあるため。後から届く `click` は捨てる。
 */
export function deliverTaps(container: HTMLElement): void {
  let press: { target: Element; pointerId: number; x: number; y: number } | undefined;
  let lastTap = -Infinity;
  let sending = false;
  const isNative = (target: EventTarget | null) => target instanceof Element && target.closest(NATIVE) !== null;

  container.addEventListener("pointerdown", (event) => {
    press = undefined;
    if (event.pointerType !== "touch" || event.button !== 0) return;
    if (!(event.target instanceof Element) || isNative(event.target)) return;
    press = { target: event.target, pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  }, true);
  const forget = () => {
    press = undefined;
  };
  container.addEventListener("pointercancel", forget, true);
  // 長押しで右クリックの動作をしたら、タップにしない
  container.addEventListener("contextmenu", forget, true);
  // 部品が pointerup を処理した後に送る
  container.addEventListener("pointerup", (event) => {
    if (press?.pointerId !== event.pointerId) return;
    const { target, x, y } = press;
    press = undefined;
    if (Math.max(Math.abs(event.clientX - x), Math.abs(event.clientY - y)) > MAX_MOVE) return;
    if (target.closest<HTMLButtonElement>("button")?.disabled) return;
    lastTap = performance.now();
    sending = true;
    target.dispatchEvent(new MouseEvent("click", {
      bubbles: true, cancelable: true, detail: 1, clientX: event.clientX, clientY: event.clientY,
      shiftKey: event.shiftKey,
    }));
    sending = false;
  });
  container.addEventListener("click", (event) => {
    // detail が 0 ならキーボードの操作
    if (sending || event.detail === 0 || isNative(event.target)) return;
    if (performance.now() - lastTap > LATE_CLICK) return;
    event.stopPropagation();
    event.preventDefault();
  }, true);
}
