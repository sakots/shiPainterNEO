import { MAX_MOVE } from "./tap";

/** 押してからこの時間（ミリ秒）を過ぎたら、`SLOW_MOVE` より大きく動いただけで描き始める */
const HOLD = 200;
const SLOW_MOVE = 2;

/** 2 本の指の中間の位置と間隔（画面の座標） */
export interface Pinch {
  x: number;
  y: number;
  distance: number;
}

/**
 * キャンバスを押した 1 本目の指を、2 本目が触れないと分かるまで止めておき、分かったらツールに送り直す。
 * その間に 2 本目が触れたら `begin` を呼び、動くたびに `move` を呼ぶ。
 */
export function trackPinch(viewport: HTMLElement, canvas: HTMLCanvasElement, begin: (pinch: Pinch) => void, move: (pinch: Pinch) => void): void {
  /** まだツールに渡していない指の、押してからのイベント */
  let waiting: PointerEvent[] = [];
  /** ツールに渡した指とペン */
  const passed = new Set<number>();
  /** 2 本の指の操作を始めてから、まだ離していない指 */
  const held = new Set<number>();
  /** 拡大・移動している 2 本の指の位置 */
  const pair = new Map<number, PointerEvent>();
  let replaying = false;

  const stop = (event: Event) => {
    event.stopPropagation();
    // 後から届くマウスのイベントで、開いた入力欄を閉じさせない
    event.preventDefault();
  };
  const pinch = (): Pinch => {
    const [a, b] = [...pair.values()] as [PointerEvent, PointerEvent];
    return {
      x: (a.clientX + b.clientX) / 2,
      y: (a.clientY + b.clientY) / 2,
      distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    };
  };
  /** 止めていた指をツールに渡す */
  const pass = () => {
    const events = waiting;
    waiting = [];
    passed.add(events[0]!.pointerId);
    replaying = true;
    for (const event of events) canvas.dispatchEvent(new PointerEvent(event.type, event));
    replaying = false;
  };

  viewport.addEventListener("pointerdown", (event) => {
    if (replaying || event.target !== canvas || event.pointerType === "mouse") return;
    const { pointerId } = event;
    if (held.size > 0) {
      held.add(pointerId);
      stop(event);
    } else if (waiting[0] && event.pointerType === "touch") {
      for (const finger of [waiting[0], event]) {
        held.add(finger.pointerId);
        pair.set(finger.pointerId, finger);
      }
      waiting = [];
      stop(event);
      begin(pinch());
    } else if (event.pointerType !== "touch" || event.button !== 0 || passed.size > 0) {
      waiting = [];
      passed.add(pointerId);
    } else {
      waiting = [event];
      stop(event);
    }
  }, true);
  viewport.addEventListener("pointermove", (event) => {
    if (replaying) return;
    const { pointerId } = event;
    if (held.has(pointerId)) {
      stop(event);
      if (!pair.has(pointerId)) return;
      pair.set(pointerId, event);
      move(pinch());
    } else if (waiting[0]?.pointerId === pointerId) {
      const [down] = waiting;
      const distance = Math.max(Math.abs(event.clientX - down.clientX), Math.abs(event.clientY - down.clientY));
      if (distance > (event.timeStamp - down.timeStamp > HOLD ? SLOW_MOVE : MAX_MOVE)) return pass();
      waiting.push(event);
      stop(event);
    }
  }, true);
  const end = (event: PointerEvent) => {
    if (replaying) return;
    const { pointerId } = event;
    if (held.delete(pointerId)) {
      if (pair.has(pointerId)) pair.clear();
      stop(event);
    } else if (waiting[0]?.pointerId === pointerId) {
      if (event.type === "pointerup") pass();
      else waiting = [];
    }
    passed.delete(pointerId);
  };
  viewport.addEventListener("pointerup", end, true);
  viewport.addEventListener("pointercancel", end, true);
}
