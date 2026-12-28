import {
  AIRBRUSH, BLUR, BURN, CLEAR, COPY, DODGE, EIN, ERASER, FLIP_HORIZONTAL, FLIP_VERTICAL, MERGE, MOSAIC, PEN, PENCIL,
  RECT_ERASER, ROTATE, SOFT_ERASER, TEXT, WATER,
} from "./tools";

// ツールバーのボタン画像。Java 版の意匠を参考に自作した SVG（viewBox 0 0 30 14）。
const K = "#000000";
/** ボタンの地に直接引く線の色（`tool_color_text`） */
const T = "currentColor";

const rect = (x: number, y: number, w: number, h: number, fill = "none", stroke = K) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}"/>`;
const path = (d: string, stroke = K, width = 1, fill = "none") =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** 角丸の枠（覆焼系の画面アイコン） */
const screen = (inner: string) =>
  `<rect x="9.5" y="1.5" width="19" height="11" rx="3" fill="#ffffff" stroke="${K}" stroke-width="2"/>${inner}`;
const eraser = (body: string) =>
  path("M14 9.5 L22 4.5 L29 7 L21 12 Z", K, 1, body) + path("M14 9.5 L14 11 L21 13.5 L29 8.5 L29 7", K);

/** ツールの番号 → 画像 */
export const TOOL_ICONS: Record<number, string> = {
  [PENCIL]: path("M8 1 L28 12", T, 1.5) + `<circle cx="28" cy="12" r="1" fill="${T}"/>`,
  [WATER]: path("M6 2 L26 11", "#339933", 3) + path("M20 8 L28 12", "#33cc33", 2),
  [AIRBRUSH]: path("M6 1.5 L22 6", "#339933", 2) +
    [[24, 5], [25, 8], [26.5, 4], [27, 6.5], [28.5, 8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.7" fill="#33cc33"/>`).join(""),
  [PEN]: path("M6 2 L28 12", "#33aaaa", 1.5),
  [EIN]: path("M12 4 Q16 1 24 3 L28 7 Q24 12 16 11 Z", K, 1, "#ffffff") + path("M14 7 L22 7 M15 9 L21 9", K),
  [MOSAIC]: [["#8888ff", 10, 1], ["#ccccff", 16, 1], ["#ff99cc", 22, 1], ["#ccccff", 10, 5], ["#99ccff", 16, 5], ["#8888ff", 22, 5]]
    .map(([c, x, y]) => `<rect x="${x}" y="${y}" width="6" height="4" fill="${c}"/>`).join(""),
  [DODGE]: screen(path("M19 4 L19 10 M16 7 L22 7", K, 2)),
  [BURN]: screen(path("M16 7 L22 7", K, 2.5)),
  [BLUR]: `<rect x="9.5" y="1.5" width="19" height="11" rx="3" fill="#000000" stroke="#8888ff" stroke-width="2"/>` +
    path("M19 4 Q16 8 19 10 Q22 8 19 4 Z", "#33cc33", 1, "#33cc33"),
  [TEXT]: screen(path("M15 4 L23 4 M19 4 L19 10", K, 2)),
  [MERGE]: rect(10.5, 2.5, 14, 5, "#8888ff") + rect(14.5, 6.5, 14, 5, "#4488cc"),
  [COPY]: rect(10.5, 1.5, 11, 7, "#ffffff") + rect(16.5, 5.5, 12, 7, "none", "#33aa99"),
  [FLIP_HORIZONTAL]: rect(9.5, 1.5, 19, 11, "#ffffff") + path("M12 7 L26 7 M12 7 L15 4.5 M12 7 L15 9.5 M26 7 L23 4.5 M26 7 L23 9.5", K, 1.5),
  [FLIP_VERTICAL]: rect(9.5, 1.5, 19, 11, "#ffffff") + path("M19 3 L19 11 M19 3 L16.5 5.5 M19 3 L21.5 5.5 M19 11 L16.5 8.5 M19 11 L21.5 8.5", K, 1.5),
  [ROTATE]: rect(9.5, 1.5, 19, 11, "#ffffff") + path("M14 4 L24 4 L24 10 M24 10 L21.5 7.5 M24 10 L26.5 7.5", K, 1.5),
  [ERASER]: eraser("#ccccff"),
  [SOFT_ERASER]: eraser("#33aa88"),
  [RECT_ERASER]: rect(10.5, 2.5, 10, 9, T, T) + eraser("#ccccff"),
  [CLEAR]: path("M2 11 L12 11", T, 3) + `<circle cx="22" cy="6" r="5.5" fill="#ffffff" stroke="${K}"/>` +
    `<circle cx="20" cy="5.5" r="1.3" fill="${K}"/><circle cx="24" cy="5.5" r="1.3" fill="${K}"/>` + path("M19.5 9 L24.5 9", K),
};

/** 「カラー」ボタンの画像 */
export const COLOR_ICON =
  `<defs><linearGradient id="neo-icon-color" x1="0" y1="0" x2="1" y2="1">` +
  `<stop offset="0" stop-color="#3366cc"/><stop offset="0.5" stop-color="#66ccff"/><stop offset="1" stop-color="#cc99ff"/>` +
  `</linearGradient></defs><rect x="11.5" y="1.5" width="17" height="11" rx="3" fill="url(#neo-icon-color)" stroke="${K}" stroke-width="2"/>`;

/** 描画方法（DRAW_METHODS と同じ順）→ 画像 */
export const DRAW_ICONS: string[] = [
  path("M8 2 Q12 3 16 6 T28 12", T, 1.5),
  path("M8 2 Q14 14 20 8 Q24 3 27 7 Q28 11 24 10", T, 1.5),
  path("M8 3 L18 11 L27 3", T, 1.5),
  path("M8 12 C10 0 24 0 28 12", T, 1.5) + rect(7, 11, 2, 2, T, T) + rect(27, 11, 2, 2, T, T),
  rect(10, 2, 18, 10, T, T),
  rect(10.5, 2.5, 17, 9, "none", T),
  `<ellipse cx="19" cy="7" rx="9" ry="5" fill="${T}"/>`,
  `<ellipse cx="19" cy="7" rx="8.5" ry="4.5" fill="none" stroke="${T}"/>`,
  path("M13 4 L23 2 L27 8 L17 11 Z", T, 1, "#8888ff") + path("M12 9 Q10 12 13 13", "#33aa88", 2),
];

/** 画像の SVG 要素を作る */
export function createIcon(markup: string): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 30 14");
  svg.setAttribute("class", "neo-icon");
  svg.innerHTML = markup;
  return svg;
}
