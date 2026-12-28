import type { LinePreview } from "./line";

type Point = readonly [number, number];
type Segment = readonly [number, number, number, number];

/** Java 版を測って求めた、曲線の分割数 */
const DIVISIONS = 25;

/** 3 次ベジェ曲線を等分した点（座標は切り捨て）。始点から終点まで DIVISIONS + 1 個。 */
export function bezierVertices(p0: Point, c1: Point, c2: Point, p3: Point): [number, number][] {
  const vertices: [number, number][] = [];
  for (let i = 0; i <= DIVISIONS; i++) {
    const t = i / DIVISIONS;
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const d = t * t * t;
    vertices.push([
      Math.floor(a * p0[0] + b * c1[0] + c * c2[0] + d * p3[0]),
      Math.floor(a * p0[1] + b * c1[1] + c * c2[1] + d * p3[1]),
    ]);
  }
  return vertices;
}

const segmentsOf = (vertices: readonly Point[]): Segment[] =>
  vertices.slice(1).map(([x, y], i) => [vertices[i]![0], vertices[i]![1], x, y]);

export interface BezierTool {
  /** キャンバスが押された */
  down(event: PointerEvent): void;
  /** 途中の指定を捨てる */
  cancel(): void;
}

/**
 * ドラッグで始点と終点、続く 2 回のクリックで制御点を決め、決まったら `commit` を呼ぶ。
 * 決まるまでは `preview` に形を示す。
 */
export function createBezierTool(
  canvas: HTMLCanvasElement,
  position: (event: PointerEvent) => Point,
  preview: LinePreview,
  color: () => readonly number[],
  commit: (vertices: [number, number][]) => void,
): BezierTool {
  // 決めた点（始点・終点・1 つ目の制御点の順）
  let points: Point[] = [];
  /** 押しているポインタ */
  let pressed: number | undefined;

  const show = ([x, y]: Point) => {
    const [p0, p3, c1] = points;
    if (!p0) return;
    if (!p3) {
      preview.show([[p0[0], p0[1], x, y]], color());
    } else if (!c1) {
      preview.show([...segmentsOf(bezierVertices(p0, [x, y], [x, y], p3)), [p0[0], p0[1], x, y]], color());
    } else {
      preview.show(
        [...segmentsOf(bezierVertices(p0, c1, [x, y], p3)), [p0[0], p0[1], c1[0], c1[1]], [p3[0], p3[1], x, y]],
        color(),
      );
    }
  };
  const cancel = () => {
    points = [];
    pressed = undefined;
    preview.hide();
  };

  canvas.addEventListener("pointermove", (event) => {
    // 制御点はボタンを押さずに動かしても形を示す
    if (points.length === 0 || (pressed !== undefined && pressed !== event.pointerId)) return;
    show(position(event));
  });
  canvas.addEventListener("pointerup", (event) => {
    if (pressed !== event.pointerId) return;
    pressed = undefined;
    const point = position(event);
    const [p0, p3, c1] = points;
    if (!p3) {
      if (point[0] === p0![0] && point[1] === p0![1]) {
        cancel();
        return;
      }
      points.push(point);
      show(point);
    } else if (!c1) {
      points.push(point);
      show(point);
    } else {
      const vertices = bezierVertices(p0!, c1, point, p3);
      cancel();
      commit(vertices);
    }
  });

  canvas.addEventListener("pointercancel", (event) => {
    if (pressed === event.pointerId) cancel();
  });

  return {
    down(event) {
      if (event.button !== 0 || pressed !== undefined) return;
      canvas.setPointerCapture(event.pointerId);
      pressed = event.pointerId;
      if (points.length === 0) points.push(position(event));
      show(position(event));
    },
    cancel,
  };
}
