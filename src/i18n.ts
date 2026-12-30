import type { BlendMode } from "./layer-property";

/** 画面に出す文字。配列は番号順。 */
interface Messages {
  /** `src/tools.ts` の番号順 */
  tools: readonly string[];
  /** 描画方法（`FREEHAND`〜`FILL`） */
  draws: readonly string[];
  masks: readonly [normal: string, mask: string, reverse: string];
  toolbar: string;
  color: string;
  texture: { title: string; none: string; diagonal: string; crosshatch: string; dots: string; vertical: string; horizontal: string };
  font: { title: string; family: string; sans: string; serif: string; monospace: string; custom: string; bold: string; italic: string; vertical: string };
  storedPen: { title: string; save: string; empty: string };
  submit: string;
  window: string;
  windowHint: string;
  redo: string;
  undo: string;
  fill: string;
  right: string;
  rightHint: string;
  zoomIn: string;
  zoomOut: string;
  /** キャンバスの枠のタイトル */
  canvas: string;
  textInput: string;
  /** レイヤーのウインドウのタイトルと、番号を付けたレイヤー名 */
  layer: string;
  menu: string;
  newLayer: string;
  deleteLayer: string;
  mergeVisible: string;
  property: string;
  preview: string;
  moveLayer: string;
  mergeLayers: string;
  blends: Record<BlendMode, string>;
  ok: string;
  confirmDelete: (name: string) => string;
  confirmMerge: string;
  confirmClear: string;
  confirmSubmit: string;
  confirmWithoutLayers: string;
  confirmWithoutSteps: string;
  confirmDraft: (date: string) => string;
  submitFailed: string;
  layersFailed: string;
  imageFailed: string;
  play: string;
  stop: string;
  toStart: string;
  toEnd: string;
  seek: string;
  speed: string;
  /** 速い順 */
  speeds: readonly [string, string, string, string];
  loading: string;
  playFailed: string;
}

const ja: Messages = {
  tools: [
    "鉛筆", "水彩", "エアブラシ", "ペン", "Ein", "モザイク",
    "覆い焼き", "焼き込み", "ぼかし", "ABC", "結合",
    "コピー", "左右反転", "上下反転", "傾け",
    "消しゴム", "薄消し", "四角消し", "全消し",
  ],
  draws: ["手書き", "曲線", "直線", "ベジェ", "四角", "線四角", "楕円", "線楕円", "塗潰し"],
  masks: ["通常", "マスク", "逆マスク"],
  toolbar: "ツールバー",
  color: "カラー",
  texture: { title: "テクスチャ", none: "なし", diagonal: "斜線", crosshatch: "格子", dots: "ドット", vertical: "縦縞", horizontal: "横縞" },
  font: { title: "フォント", family: "書体", sans: "ゴシック", serif: "明朝", monospace: "等幅", custom: "フォント名を指定", bold: "太字", italic: "斜体", vertical: "縦書き" },
  storedPen: { title: "保管ペン", save: "登録", empty: "未登録" },
  submit: "投稿",
  window: "窓",
  windowHint: "画面いっぱいに広げる・元に戻す",
  redo: "進む",
  undo: "戻る",
  fill: "塗潰し",
  right: "右",
  rightHint: "次に押した所を右クリックとして扱う",
  zoomIn: "拡大",
  zoomOut: "縮小",
  canvas: "キャンバス",
  textInput: "キャンバスに書き込む文字",
  layer: "レイヤー",
  menu: "メニュー",
  newLayer: "新規レイヤー",
  deleteLayer: "削除",
  mergeVisible: "可視レイヤーの結合",
  property: "プロパティ",
  preview: "プレビュー表示",
  moveLayer: "移動",
  mergeLayers: "結合",
  blends: { normal: "ノーマル", multiply: "乗算", reverse: "反転" },
  ok: "了解",
  confirmDelete: (name) => `${name}を削除しますか？`,
  confirmMerge: "可視レイヤーを結合しますか？",
  confirmClear: "非表示のレイヤーも含めて、絵をすべて消しますか？",
  confirmSubmit: "絵を投稿しますか？",
  confirmWithoutLayers: "レイヤーを保存できません。絵だけを投稿しますか？",
  confirmWithoutSteps: "手順が大きすぎて動画を保存できません。絵とレイヤーだけを投稿しますか？",
  confirmDraft: (date) => `描きかけの絵があります（${date}）。続きから描きますか？`,
  submitFailed: "投稿に失敗しました。",
  layersFailed: "レイヤーを復元できませんでした。",
  imageFailed: "画像を読み込めませんでした。",
  play: "再生",
  stop: "停止",
  toStart: "最初から",
  toEnd: "最後へ",
  seek: "再生位置",
  speed: "速さ",
  speeds: ["最速", "早い", "普通", "遅い"],
  loading: "読み込み中…",
  playFailed: "動画を再生できません。",
};

const en: Messages = {
  tools: [
    "Pencil", "Water", "Airbrush", "Pen", "Ein", "Mosaic",
    "Dodge", "Burn", "Blur", "Text", "Merge",
    "Copy", "Flip H", "Flip V", "Rotate",
    "Eraser", "Soft Erase", "Rect Erase", "Clear All",
  ],
  draws: ["Freehand", "Curve", "Line", "Bezier", "Rect", "Rect Line", "Oval", "Oval Line", "Fill"],
  masks: ["Normal", "Mask", "Inverse"],
  toolbar: "Toolbar",
  color: "Color",
  texture: { title: "Texture", none: "None", diagonal: "Diagonal", crosshatch: "Crosshatch", dots: "Dots", vertical: "Vertical", horizontal: "Horizontal" },
  font: { title: "Font", family: "Typeface", sans: "Sans serif", serif: "Serif", monospace: "Monospace", custom: "Enter font name", bold: "Bold", italic: "Italic", vertical: "Vertical" },
  storedPen: { title: "Stored Pens", save: "Save", empty: "Empty" },
  submit: "Upload",
  window: "Window",
  windowHint: "Fill the whole window / restore",
  redo: "Redo",
  undo: "Undo",
  fill: "Fill",
  right: "Right",
  rightHint: "Treat the next press as a right click",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  canvas: "Canvas",
  textInput: "Text to draw on the canvas",
  layer: "Layer",
  menu: "Menu",
  newLayer: "Add layer",
  deleteLayer: "Delete layer",
  mergeVisible: "Merge visible layers",
  property: "Properties",
  preview: "Show preview",
  moveLayer: "Move",
  mergeLayers: "Merge",
  blends: { normal: "Normal", multiply: "Multiply", reverse: "Invert" },
  ok: "OK",
  confirmDelete: (name) => `Delete ${name}?`,
  confirmMerge: "Merge the visible layers?",
  confirmClear: "Erase the whole picture, including hidden layers?",
  confirmSubmit: "Submit your picture?",
  confirmWithoutLayers: "The layers cannot be saved. Submit only the picture?",
  confirmWithoutSteps: "The animation is too large to save. Submit only the picture and its layers?",
  confirmDraft: (date) => `You have an unfinished picture (${date}). Continue drawing it?`,
  submitFailed: "Failed to submit the picture.",
  layersFailed: "The layers could not be restored.",
  imageFailed: "The image could not be loaded.",
  play: "Play",
  stop: "Pause",
  toStart: "Restart",
  toEnd: "To end",
  seek: "Playback position",
  speed: "Speed",
  speeds: ["Fastest", "Fast", "Normal", "Slow"],
  loading: "Loading…",
  playFailed: "The animation cannot be played.",
};

const zhHans: Messages = {
  tools: [
    "铅笔", "水彩", "喷枪", "钢笔", "Ein", "马赛克",
    "减淡", "加深", "模糊", "文字", "合并",
    "复制", "水平翻转", "垂直翻转", "旋转",
    "橡皮擦", "柔和擦除", "矩形擦除", "全部清除",
  ],
  draws: ["手绘", "曲线", "直线", "贝塞尔", "矩形", "矩形框", "椭圆", "椭圆框", "填充"],
  masks: ["正常", "蒙版", "反向蒙版"],
  toolbar: "工具栏",
  color: "颜色",
  texture: { title: "纹理", none: "无", diagonal: "斜线", crosshatch: "网格", dots: "圆点", vertical: "竖条纹", horizontal: "横条纹" },
  font: { title: "字体", family: "字族", sans: "无衬线", serif: "衬线", monospace: "等宽", custom: "输入字体名称", bold: "粗体", italic: "斜体", vertical: "竖排" },
  storedPen: { title: "画笔预设", save: "保存", empty: "空" },
  submit: "投稿",
  window: "窗口",
  windowHint: "铺满整个窗口／还原",
  redo: "重做",
  undo: "撤销",
  fill: "填充",
  right: "右键",
  rightHint: "将下一次点按视为右键单击",
  zoomIn: "放大",
  zoomOut: "缩小",
  canvas: "画布",
  textInput: "要写到画布上的文字",
  layer: "图层",
  menu: "菜单",
  newLayer: "新建图层",
  deleteLayer: "删除图层",
  mergeVisible: "合并可见图层",
  property: "属性",
  preview: "显示预览",
  moveLayer: "移动",
  mergeLayers: "合并",
  blends: { normal: "正常", multiply: "正片叠底", reverse: "反相" },
  ok: "确定",
  confirmDelete: (name) => `要删除${name}吗？`,
  confirmMerge: "要合并可见图层吗？",
  confirmClear: "要清除整幅画（包括隐藏的图层）吗？",
  confirmSubmit: "要投稿这幅画吗？",
  confirmWithoutLayers: "无法保存图层。只投稿画作吗？",
  confirmWithoutSteps: "绘制过程过大，无法保存动画。只投稿画作和图层吗？",
  confirmDraft: (date) => `有一幅未完成的画（${date}）。要继续绘制吗？`,
  submitFailed: "投稿失败。",
  layersFailed: "无法恢复图层。",
  imageFailed: "无法加载图像。",
  play: "播放",
  stop: "暂停",
  toStart: "从头播放",
  toEnd: "跳到最后",
  seek: "播放位置",
  speed: "速度",
  speeds: ["最快", "快", "普通", "慢"],
  loading: "加载中…",
  playFailed: "无法播放动画。",
};

const zhHant: Messages = {
  tools: [
    "鉛筆", "水彩", "噴槍", "鋼筆", "Ein", "馬賽克",
    "加亮", "加深", "模糊", "文字", "合併",
    "複製", "水平翻轉", "垂直翻轉", "旋轉",
    "橡皮擦", "柔和擦除", "矩形擦除", "全部清除",
  ],
  draws: ["手繪", "曲線", "直線", "貝茲", "矩形", "矩形框", "橢圓", "橢圓框", "填滿"],
  masks: ["正常", "遮罩", "反向遮罩"],
  toolbar: "工具列",
  color: "顏色",
  texture: { title: "紋理", none: "無", diagonal: "斜線", crosshatch: "網格", dots: "圓點", vertical: "直條紋", horizontal: "橫條紋" },
  font: { title: "字型", family: "字體", sans: "無襯線", serif: "襯線", monospace: "等寬", custom: "輸入字型名稱", bold: "粗體", italic: "斜體", vertical: "直排" },
  storedPen: { title: "筆刷預設", save: "儲存", empty: "空白" },
  submit: "投稿",
  window: "視窗",
  windowHint: "填滿整個視窗／還原",
  redo: "重做",
  undo: "復原",
  fill: "填滿",
  right: "右鍵",
  rightHint: "將下一次點按視為按右鍵",
  zoomIn: "放大",
  zoomOut: "縮小",
  canvas: "畫布",
  textInput: "要寫到畫布上的文字",
  layer: "圖層",
  menu: "選單",
  newLayer: "新增圖層",
  deleteLayer: "刪除圖層",
  mergeVisible: "合併可見圖層",
  property: "屬性",
  preview: "顯示預覽",
  moveLayer: "移動",
  mergeLayers: "合併",
  blends: { normal: "正常", multiply: "色彩增值", reverse: "反相" },
  ok: "確定",
  confirmDelete: (name) => `要刪除${name}嗎？`,
  confirmMerge: "要合併可見圖層嗎？",
  confirmClear: "要清除整幅畫（包括隱藏的圖層）嗎？",
  confirmSubmit: "要投稿這幅畫嗎？",
  confirmWithoutLayers: "無法儲存圖層。只投稿畫作嗎？",
  confirmWithoutSteps: "繪製過程過大，無法儲存動畫。只投稿畫作和圖層嗎？",
  confirmDraft: (date) => `有一幅未完成的畫（${date}）。要繼續繪製嗎？`,
  submitFailed: "投稿失敗。",
  layersFailed: "無法還原圖層。",
  imageFailed: "無法載入圖片。",
  play: "播放",
  stop: "暫停",
  toStart: "從頭播放",
  toEnd: "跳到最後",
  seek: "播放位置",
  speed: "速度",
  speeds: ["最快", "快", "普通", "慢"],
  loading: "載入中…",
  playFailed: "無法播放動畫。",
};

const ko: Messages = {
  tools: [
    "연필", "수채화", "에어브러시", "펜", "Ein", "모자이크",
    "닷지", "번", "흐림", "텍스트", "병합",
    "복사", "좌우 반전", "상하 반전", "회전",
    "지우개", "연한 지움", "사각 지움", "모두 지움",
  ],
  draws: ["자유선", "곡선", "직선", "베지어", "사각형", "사각 선", "타원", "타원 선", "채우기"],
  masks: ["일반", "마스크", "역마스크"],
  toolbar: "도구 모음",
  color: "색상",
  texture: { title: "텍스처", none: "없음", diagonal: "사선", crosshatch: "격자", dots: "점", vertical: "세로줄", horizontal: "가로줄" },
  font: { title: "글꼴", family: "글꼴", sans: "고딕체", serif: "명조체", monospace: "고정폭", custom: "글꼴 이름 입력", bold: "굵게", italic: "기울임꼴", vertical: "세로쓰기" },
  storedPen: { title: "저장한 펜", save: "저장", empty: "비어 있음" },
  submit: "올리기",
  window: "창",
  windowHint: "창 전체로 넓히기/되돌리기",
  redo: "다시 실행",
  undo: "실행 취소",
  fill: "채우기",
  right: "우클릭",
  rightHint: "다음에 누르는 곳을 오른쪽 클릭으로 처리",
  zoomIn: "확대",
  zoomOut: "축소",
  canvas: "캔버스",
  textInput: "캔버스에 쓸 글자",
  layer: "레이어",
  menu: "메뉴",
  newLayer: "새 레이어",
  deleteLayer: "레이어 삭제",
  mergeVisible: "보이는 레이어 병합",
  property: "속성",
  preview: "미리 보기 표시",
  moveLayer: "이동",
  mergeLayers: "병합",
  blends: { normal: "표준", multiply: "곱하기", reverse: "반전" },
  ok: "확인",
  confirmDelete: (name) => `${name}을(를) 삭제할까요?`,
  confirmMerge: "보이는 레이어를 병합할까요?",
  confirmClear: "숨긴 레이어까지 포함해 그림을 모두 지울까요?",
  confirmSubmit: "그림을 올릴까요?",
  confirmWithoutLayers: "레이어를 저장할 수 없습니다. 그림만 올릴까요?",
  confirmWithoutSteps: "그린 과정이 너무 커서 동영상을 저장할 수 없습니다. 그림과 레이어만 올릴까요?",
  confirmDraft: (date) => `그리던 그림이 있습니다(${date}). 이어서 그릴까요?`,
  submitFailed: "그림을 올리지 못했습니다.",
  layersFailed: "레이어를 복원하지 못했습니다.",
  imageFailed: "이미지를 불러오지 못했습니다.",
  play: "재생",
  stop: "정지",
  toStart: "처음부터",
  toEnd: "끝으로",
  seek: "재생 위치",
  speed: "속도",
  speeds: ["가장 빠름", "빠름", "보통", "느림"],
  loading: "불러오는 중…",
  playFailed: "동영상을 재생할 수 없습니다.",
};

const es: Messages = {
  tools: [
    "Lápiz", "Acuarela", "Aerógrafo", "Pluma", "Ein", "Mosaico",
    "Aclarar", "Oscurecer", "Difuminar", "Texto", "Combinar",
    "Copiar", "Voltear H", "Voltear V", "Girar",
    "Goma", "Goma leve", "Goma rect.", "Vaciar",
  ],
  draws: ["A mano", "Curva", "Recta", "Bézier", "Cuadro", "Marco", "Óvalo", "Aro", "Relleno"],
  masks: ["Normal", "Máscara", "Inversa"],
  toolbar: "Útiles",
  color: "Color",
  texture: { title: "Textura", none: "Ninguna", diagonal: "Diagonal", crosshatch: "Cuadrícula", dots: "Puntos", vertical: "Vertical", horizontal: "Horizontal" },
  font: { title: "Fuente", family: "Tipo de letra", sans: "Sin remates", serif: "Con remates", monospace: "Monoespaciada", custom: "Escribir nombre de fuente", bold: "Negrita", italic: "Cursiva", vertical: "Vertical" },
  storedPen: { title: "Pinceles guardados", save: "Guardar", empty: "Vacío" },
  submit: "Enviar",
  window: "Ventana",
  windowHint: "Ocupar toda la ventana / restaurar",
  redo: "Rehacer",
  undo: "Deshacer",
  fill: "Rellenar",
  right: "Der.",
  rightHint: "Tratar la próxima pulsación como clic derecho",
  zoomIn: "Acercar",
  zoomOut: "Alejar",
  canvas: "Lienzo",
  textInput: "Texto para escribir en el lienzo",
  layer: "Capa",
  menu: "Menú",
  newLayer: "Nueva capa",
  deleteLayer: "Eliminar capa",
  mergeVisible: "Combinar capas visibles",
  property: "Propiedades",
  preview: "Mostrar vista previa",
  moveLayer: "Mover",
  mergeLayers: "Combinar",
  blends: { normal: "Normal", multiply: "Multiplicar", reverse: "Invertir" },
  ok: "Aceptar",
  confirmDelete: (name) => `¿Eliminar ${name}?`,
  confirmMerge: "¿Combinar las capas visibles?",
  confirmClear: "¿Borrar todo el dibujo, incluidas las capas ocultas?",
  confirmSubmit: "¿Enviar el dibujo?",
  confirmWithoutLayers: "No se pueden guardar las capas. ¿Enviar solo el dibujo?",
  confirmWithoutSteps: "La animación es demasiado grande para guardarla. ¿Enviar solo el dibujo y las capas?",
  confirmDraft: (date) => `Hay un dibujo sin terminar (${date}). ¿Desea continuarlo?`,
  submitFailed: "No se pudo enviar el dibujo.",
  layersFailed: "No se pudieron restaurar las capas.",
  imageFailed: "No se pudo cargar la imagen.",
  play: "Reproducir",
  stop: "Pausar",
  toStart: "Reiniciar",
  toEnd: "Al final",
  seek: "Posición de reproducción",
  speed: "Velocidad",
  speeds: ["Máxima", "Rápida", "Normal", "Lenta"],
  loading: "Cargando…",
  playFailed: "No se puede reproducir la animación.",
};

const pt: Messages = {
  tools: [
    "Lápis", "Aquarela", "Aerógrafo", "Caneta", "Ein", "Mosaico",
    "Clarear", "Escurecer", "Desfocar", "Texto", "Mesclar",
    "Copiar", "Inverter H", "Inverter V", "Girar",
    "Borracha", "Borr. leve", "Borr. ret.", "Limpar",
  ],
  draws: ["À mão", "Curva", "Reta", "Bézier", "Quadro", "Moldura", "Oval", "Aro", "Encher"],
  masks: ["Normal", "Máscara", "Inversa"],
  toolbar: "Ferramentas",
  color: "Cor",
  texture: { title: "Textura", none: "Nenhuma", diagonal: "Diagonal", crosshatch: "Grade", dots: "Pontos", vertical: "Vertical", horizontal: "Horizontal" },
  font: { title: "Fonte", family: "Tipo de letra", sans: "Sem serifa", serif: "Com serifa", monospace: "Monoespaçada", custom: "Digitar nome da fonte", bold: "Negrito", italic: "Itálico", vertical: "Vertical" },
  storedPen: { title: "Pincéis salvos", save: "Salvar", empty: "Vazio" },
  submit: "Enviar",
  window: "Janela",
  windowHint: "Ocupar toda a janela / restaurar",
  redo: "Refazer",
  undo: "Desfazer",
  fill: "Preencher",
  right: "Dir.",
  rightHint: "Tratar o próximo toque como clique direito",
  zoomIn: "Ampliar",
  zoomOut: "Reduzir",
  canvas: "Tela",
  textInput: "Texto para escrever na tela",
  layer: "Camada",
  menu: "Menu",
  newLayer: "Nova camada",
  deleteLayer: "Excluir camada",
  mergeVisible: "Mesclar camadas visíveis",
  property: "Propriedades",
  preview: "Mostrar prévia",
  moveLayer: "Mover",
  mergeLayers: "Mesclar",
  blends: { normal: "Normal", multiply: "Multiplicar", reverse: "Inverter" },
  ok: "OK",
  confirmDelete: (name) => `Excluir ${name}?`,
  confirmMerge: "Mesclar as camadas visíveis?",
  confirmClear: "Apagar todo o desenho, incluindo as camadas ocultas?",
  confirmSubmit: "Enviar o desenho?",
  confirmWithoutLayers: "Não é possível salvar as camadas. Enviar só o desenho?",
  confirmWithoutSteps: "A animação é grande demais para salvar. Enviar só o desenho e as camadas?",
  confirmDraft: (date) => `Há um desenho inacabado (${date}). Quer continuar?`,
  submitFailed: "Não foi possível enviar o desenho.",
  layersFailed: "Não foi possível restaurar as camadas.",
  imageFailed: "Não foi possível carregar a imagem.",
  play: "Reproduzir",
  stop: "Pausar",
  toStart: "Reiniciar",
  toEnd: "Ao final",
  seek: "Posição da reprodução",
  speed: "Velocidade",
  speeds: ["Máxima", "Rápida", "Normal", "Lenta"],
  loading: "Carregando…",
  playFailed: "Não é possível reproduzir a animação.",
};

/** 言語コード（`lang` 属性の値）ごとの文字 */
export const LANGUAGES = { ja, en, "zh-Hans": zhHans, "zh-Hant": zhHant, ko, es, pt } as const;
type Language = keyof typeof LANGUAGES;

let current: Language = "ja";

/** `pt-BR` のような言語タグから、使う言語を選ぶ。対応していない言語なら英語。 */
const resolve = (tag: string): Language => {
  const [primary, ...rest] = tag.toLowerCase().split(/[-_]/);
  if (primary === "zh") {
    if (rest.includes("hans")) return "zh-Hans";
    return rest.some((part) => ["hant", "tw", "hk", "mo"].includes(part)) ? "zh-Hant" : "zh-Hans";
  }
  return primary !== undefined && Object.prototype.hasOwnProperty.call(LANGUAGES, primary) ? (primary as Language) : "en";
};

/** 起動パラメータ `neo_language`、無ければ起動対象かその外側の `lang` 属性で言語を決める。どちらも無ければ日本語。 */
export function selectLanguage(config: Record<string, string>, applet: HTMLElement): void {
  const tag = config["neo_language"]?.trim() || applet.closest<HTMLElement>('[lang]:not([lang=""])')?.lang.trim();
  current = tag ? resolve(tag) : "ja";
}

/** 今の言語のコード */
export const language = (): string => current;
/** 今の言語の文字 */
export const messages = (): Messages => LANGUAGES[current];
