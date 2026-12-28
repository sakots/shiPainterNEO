/** ウインドウを下端に寄せるときに、タイトルを残す高さ */
const TITLE = 14;

/**
 * 描画画面をブラウザの画面いっぱいに広げ、呼ぶたびに元と切り替える関数を返す。返り値は広げているかどうか。
 * 掲示板の重なり順や変形の影響を受けないよう、広げている間は `body` の直下に移す。
 * 大きさが変わったら `resize` を呼ぶ。
 */
export function createWindowView(container: HTMLElement, resize: () => void): () => boolean {
  const { width, height } = container.style;
  // 広げている間、元の場所を空けておく要素
  const placeholder = document.createElement("div");
  placeholder.style.width = width;
  placeholder.style.height = height;
  // ページが端末の幅より広いままだと、画面いっぱいの表示も広がってはみ出す
  placeholder.style.maxWidth = "100%";
  placeholder.style.margin = "auto";
  let full = false;
  let pageOverflow = "";

  /** 動かしたウインドウが描画画面の外に出ていたら、中に入れる */
  const keepWindowsInside = () => {
    for (const win of container.querySelectorAll<HTMLElement>(".neo-window")) {
      const left = Math.max(0, container.clientWidth - win.offsetWidth);
      const top = Math.max(0, container.clientHeight - TITLE);
      if (win.offsetLeft > left) {
        win.style.left = `${left}px`;
        win.style.right = "auto";
      }
      if (win.offsetTop > top) win.style.top = `${top}px`;
    }
  };

  const layout = () => {
    resize();
    keepWindowsInside();
  };

  return () => {
    const wrapper = container.parentElement!;
    const page = document.documentElement;
    full = !full;
    if (full) {
      wrapper.replaceWith(placeholder);
      document.body.append(wrapper);
      pageOverflow = page.style.overflow;
      page.style.overflow = "hidden";
      window.addEventListener("resize", layout);
    } else {
      placeholder.replaceWith(wrapper);
      page.style.overflow = pageOverflow;
      window.removeEventListener("resize", layout);
    }
    wrapper.classList.toggle("neo-full", full);
    container.style.width = full ? "100%" : width;
    container.style.height = full ? "100%" : height;
    layout();
    document.dispatchEvent(new CustomEvent("neo:fullscreenchange", { detail: { fullscreen: full } }));
    return full;
  };
}
