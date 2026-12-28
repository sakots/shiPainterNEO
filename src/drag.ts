/**
 * `down` で押したポインタだけを、離すか中断されるまで `target` で追う。
 * 終わったら追うのをやめて `onEnd` を呼ぶ。中断なら `event.type` は `pointercancel` で、位置は当てにならない。
 */
export function trackPointer(
  target: HTMLElement,
  down: PointerEvent,
  onMove: (event: PointerEvent) => void,
  onEnd?: (event: PointerEvent) => void,
): void {
  target.setPointerCapture(down.pointerId);
  const move = (event: PointerEvent) => {
    if (event.pointerId === down.pointerId) onMove(event);
  };
  const end = (event: PointerEvent) => {
    if (event.pointerId !== down.pointerId) return;
    target.removeEventListener("pointermove", move);
    target.removeEventListener("pointerup", end);
    target.removeEventListener("pointercancel", end);
    onEnd?.(event);
  };
  target.addEventListener("pointermove", move);
  target.addEventListener("pointerup", end);
  target.addEventListener("pointercancel", end);
}
