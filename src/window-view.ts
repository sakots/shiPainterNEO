import { keepInside } from "./window";

/**
 * 描画画面をブラウザの画面いっぱいに広げる `toggle` と、大きさが変わったときに中を置き直す `layout` を返す。
 * `toggle` は呼ぶたびに元と切り替え、広げているかどうかを返す。
 * 掲示板の重なり順や変形の影響を受けないよう、広げている間は `body` の直下に移す。
 * 大きさが変わったら `resize` を呼ぶ。
 */
export function createWindowView(container: HTMLElement, resize: () => void): { toggle(): boolean; layout(): void } {
  const { width, height } = container.style;
  // 広げている間、元の場所を空けておく要素
  const placeholder = document.createElement("div");
  placeholder.style.width = width;
  placeholder.style.height = height;
  // ページが端末の幅より広いままだと、画面いっぱいの表示も広がってはみ出す
  placeholder.style.maxWidth = "100%";
  placeholder.style.margin = "auto";
  let full = false;

  const layout = () => {
    resize();
    container.querySelectorAll<HTMLElement>(".neo-window").forEach(keepInside);
  };

  const toggle = () => {
    const wrapper = container.parentElement!;
    full = !full;
    if (full) {
      wrapper.replaceWith(placeholder);
      document.body.append(wrapper);
      window.addEventListener("resize", layout);
    } else {
      placeholder.replaceWith(wrapper);
      window.removeEventListener("resize", layout);
    }
    wrapper.classList.toggle("neo-full", full);
    // 掲示板が自分で変える style とぶつからないよう、クラスで止める
    document.documentElement.classList.toggle("neo-full-page", full);
    container.style.width = full ? "100%" : width;
    container.style.height = full ? "100%" : height;
    layout();
    document.dispatchEvent(new CustomEvent("neo:fullscreenchange", { detail: { fullscreen: full } }));
    return full;
  };
  return { toggle, layout };
}
