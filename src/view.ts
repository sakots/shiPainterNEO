/** 倍率の段階。ブラウザーの縮小は隣の 2 ドットまでしか混ぜず、1/3 以下では細い線が消えるので 1/2 までにする */
const SCALES = [1 / 2, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
/** スクロールバーとボタンの太さ */
const BAR = 18;
/** 枠の線の太さ */
const FRAME = 1;
/** 上端のバーの高さと、右端に置くツールバーのための幅 */
const TOPBAR = 28;
const TOOLBAR = 72;
/** 描画画面が小さくても残す、見える範囲の幅と高さ */
const MIN_VISIBLE = 50;

/**
 * キャンバスを枠に入れ、拡大・縮小のボタンとスクロールバーを付ける。
 * キャンバスと、その隣に置く重ね表示をまとめて CSS で拡大するので、中ではキャンバスの座標のまま置ける。
 */
export function createView(container: HTMLElement, canvas: HTMLCanvasElement, config: Record<string, string>): void {
  const frameColor = config["window_color_frame"] ?? "#000000";
  const backColor = config["window_color_bk"] ?? "#cfcfff";
  const textColor = config["window_color_text"] ?? "#505078";
  const thumbColor = config["color_bar"] ?? "#6f6fae";
  const create = (id: string, parent: HTMLElement) => {
    const element = document.createElement("div");
    element.id = id;
    parent.append(element);
    return element;
  };

  const view = create("neo-view", container);
  view.style.borderColor = frameColor;
  view.style.backgroundColor = backColor;
  view.style.color = textColor;
  const viewport = create("neo-viewport", view);
  const stage = create("neo-stage", viewport);
  stage.append(canvas);

  const { width, height } = canvas;
  const areaWidth = container.clientWidth || parseFloat(container.style.width);
  const areaHeight = container.clientHeight || parseFloat(container.style.height);
  const maxWidth = Math.max(MIN_VISIBLE, areaWidth - TOOLBAR - BAR - FRAME * 2);
  const maxHeight = Math.max(MIN_VISIBLE, areaHeight - TOPBAR - BAR - FRAME * 2);

  let level = SCALES.indexOf(1);
  // 枠の左上に見えているキャンバスの位置と、見えている範囲の画面上の大きさ
  let x = 0;
  let y = 0;
  let visibleWidth = 0;
  let visibleHeight = 0;

  const createButton = (id: string, label: string, title: string, step: number) => {
    const button = create(id, view);
    button.className = "neo-zoom-button";
    button.textContent = label;
    button.title = title;
    button.addEventListener("click", () => {
      level = Math.min(SCALES.length - 1, Math.max(0, level + step));
      render();
    });
  };
  /** スクロールバーを置く。`scroll` には、つまみを動かした量をキャンバスの長さに直して渡す。 */
  const createBar = (id: string, along: "clientX" | "clientY", start: () => number, scroll: (to: number) => void) => {
    const track = create(`${id}-track`, view);
    track.className = "neo-scroll-track";
    const thumb = create(id, track);
    thumb.className = "neo-scroll-thumb";
    thumb.style.backgroundColor = thumbColor;
    thumb.addEventListener("pointerdown", (down) => {
      if (down.button !== 0) return;
      thumb.setPointerCapture(down.pointerId);
      const from = start();
      // つまみの通り道の長さが、キャンバス全体の長さにあたる
      const ratio = along === "clientX" ? width / (visibleWidth - BAR) : height / visibleHeight;
      const move = (event: PointerEvent) => {
        scroll(from + (event[along] - down[along]) * ratio);
        render();
      };
      const stop = () => {
        thumb.removeEventListener("pointermove", move);
        thumb.removeEventListener("pointerup", stop);
        thumb.removeEventListener("pointercancel", stop);
      };
      thumb.addEventListener("pointermove", move);
      thumb.addEventListener("pointerup", stop);
      thumb.addEventListener("pointercancel", stop);
    });
    return thumb;
  };
  createButton("neo-zoom-in", "＋", "拡大", 1);
  createButton("neo-zoom-out", "−", "縮小", -1);
  const thumbX = createBar("neo-scroll-x", "clientX", () => x, (to) => { x = to; });
  const thumbY = createBar("neo-scroll-y", "clientY", () => y, (to) => { y = to; });

  const render = () => {
    const scale = SCALES[level]!;
    const fullWidth = Math.ceil(width * scale);
    const fullHeight = Math.ceil(height * scale);
    visibleWidth = Math.min(fullWidth, maxWidth);
    visibleHeight = Math.min(fullHeight, maxHeight);
    x = Math.max(0, Math.min(x, width - visibleWidth / scale));
    y = Math.max(0, Math.min(y, height - visibleHeight / scale));

    // 見えている範囲を描画画面の中央に置き、上端のバーとツールバーに重なるならずらす
    const left = Math.min((areaWidth - visibleWidth) / 2 - FRAME, maxWidth - visibleWidth);
    const top = Math.min((areaHeight - visibleHeight) / 2 - FRAME, TOPBAR + maxHeight - visibleHeight);
    view.style.left = `${Math.max(0, Math.floor(left))}px`;
    view.style.top = `${Math.max(TOPBAR, Math.floor(top))}px`;
    viewport.style.width = `${visibleWidth}px`;
    viewport.style.height = `${visibleHeight}px`;
    stage.style.transform = `translate(${-Math.round(x * scale)}px, ${-Math.round(y * scale)}px) scale(${scale})`;
    stage.style.setProperty("--neo-dot", `${1 / scale}px`);
    stage.classList.toggle("neo-magnified", scale > 1);
    thumbX.style.width = `${(visibleWidth / fullWidth) * 100}%`;
    thumbX.style.left = `${(x / width) * 100}%`;
    thumbY.style.height = `${(visibleHeight / fullHeight) * 100}%`;
    thumbY.style.top = `${(y / height) * 100}%`;
  };
  render();
}
