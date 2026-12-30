const pointer = (target: EventTarget, type: string) =>
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1 }));

/** 未選択のツールボタンなら選び、選択中なら一覧から同じ系統の次のツールを選ぶ。最後の次は先頭。 */
export const nextTool = (button: HTMLElement): void => {
  if (!button.classList.contains("neo-selected")) return button.click();
  pointer(button, "pointerdown");
  const items = [...document.querySelector("#neo-toolbar > .neo-list")!.children];
  const index = items.findIndex((item) => item.textContent === button.textContent);
  pointer(items[(index + 1) % items.length]!, "pointerup");
};
