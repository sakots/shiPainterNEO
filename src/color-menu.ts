import { MAX_MOVE } from "./tap";

const HOLD_DELAY = 500;

/** 短押しは最初の項目を開き、長押し・右クリック・キーボードで一覧を開く。 */
export function attachColorMenu(trigger: HTMLElement, actions: readonly { label: string; open(): void }[]): void {
  let menu: HTMLElement | undefined;
  let listeners: AbortController | undefined;
  let ignoreClick = false;

  trigger.tabIndex = 0;
  trigger.setAttribute("role", "button");
  trigger.setAttribute("aria-haspopup", "menu");
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-controls", "neo-color-menu");

  const close = () => {
    listeners?.abort();
    menu?.remove();
    menu = undefined;
    trigger.setAttribute("aria-expanded", "false");
  };
  const open = (focus: boolean) => {
    if (menu) return;
    const list = document.createElement("div");
    list.id = "neo-color-menu";
    list.className = "neo-list neo-color-menu";
    list.setAttribute("role", "menu");
    list.setAttribute("aria-labelledby", trigger.id);
    list.style.top = `${trigger.offsetTop + trigger.offsetHeight}px`;
    const items = actions.map(({ label, open: show }) => {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent = label;
      item.setAttribute("role", "menuitem");
      item.addEventListener("click", () => {
        close();
        show();
      });
      return item;
    });
    list.append(...items);
    trigger.after(list);
    const drawing = trigger.closest("#neo-container")!.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    const shiftX = Math.max(drawing.left - box.left, 0) + Math.min(drawing.right - box.right, 0);
    const shiftY = Math.max(drawing.top - box.top, Math.min(drawing.bottom - box.bottom, 0));
    if (shiftX || shiftY) list.style.transform = `translate(${shiftX}px, ${shiftY}px)`;
    menu = list;
    trigger.setAttribute("aria-expanded", "true");
    const { signal } = listeners = new AbortController();
    document.addEventListener("pointerdown", (event) => {
      if (list.contains(event.target as Node)) return;
      close();
      const target = event.target;
      if (!(target instanceof Element)) return;
      const onTrigger = trigger.contains(target);
      if (!onTrigger && target.id !== "neo-canvas") return;
      if (onTrigger) ignoreClick = true;
      event.preventDefault();
      event.stopPropagation();
    }, { capture: true, signal });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        trigger.focus();
        return;
      }
      const index = items.indexOf(event.target as HTMLButtonElement);
      if (index < 0 || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
      event.preventDefault();
      items[(index + items.length + (event.key === "ArrowDown" ? 1 : -1)) % items.length]!.focus();
    }, { signal });
    if (focus) items[0]?.focus();
  };

  trigger.addEventListener("pointerdown", (down) => {
    if (down.button !== 0) return;
    ignoreClick = false;
    let held = false;
    const press = new AbortController();
    const { signal } = press;
    const timer = window.setTimeout(() => {
      held = ignoreClick = true;
      const target = down.target as Element;
      if (target.hasPointerCapture(down.pointerId)) target.releasePointerCapture(down.pointerId);
      open(false);
    }, HOLD_DELAY);
    const moved = (event: PointerEvent) =>
      Math.max(Math.abs(event.clientX - down.clientX), Math.abs(event.clientY - down.clientY)) > MAX_MOVE;
    const stop = () => {
      window.clearTimeout(timer);
      press.abort();
    };
    document.addEventListener("pointermove", (event) => {
      if (event.pointerId !== down.pointerId || held) return;
      if (moved(event)) {
        ignoreClick = true;
        stop();
      }
    }, { capture: true, signal });
    document.addEventListener("pointercancel", (event) => {
      if (event.pointerId === down.pointerId) stop();
    }, { capture: true, signal });
    document.addEventListener("pointerup", (event) => {
      if (event.pointerId !== down.pointerId) return;
      stop();
      const target = event.target;
      if (held && moved(event) && target instanceof HTMLButtonElement && menu?.contains(target)) target.click();
    }, { capture: true, signal });
  });
  trigger.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    ignoreClick = true;
    open(false);
  });
  trigger.addEventListener("click", (event) => {
    if (event.detail !== 0 && ignoreClick) return;
    close();
    actions[0]?.open();
  });
  trigger.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
      event.preventDefault();
      open(true);
    } else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      trigger.click();
    }
  });
}
