import { DEFAULT_TEXT } from "../constants";
import type {
  Background,
  ImageObject,
  Orientation,
  PageDesign,
  ShapeKind,
  ShapeObject,
  StyleTag,
  Template,
  TextObject,
  EditorObject,
} from "../types";

let counter = 0;
const uid = (p: string) => `${p}${(++counter).toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function img(x: number, y: number, w: number, h: number, o: Partial<ImageObject> = {}): ImageObject {
  return {
    id: uid("i"),
    type: "image",
    x, y, w, h,
    rotation: 0,
    opacity: 1,
    imageId: null,
    shape: "rect",
    radius: 0,
    stroke: "#ffffff",
    strokeWidth: 0,
    innerStroke: null,
    matte: null,
    shadow: false,
    crop: { zoom: 1, fx: 0.5, fy: 0.5 },
    ...o,
  };
}

export function txt(x: number, y: number, w: number, h: number, o: Partial<TextObject> = {}): TextObject {
  return {
    id: uid("t"),
    type: "text",
    x, y, w, h,
    rotation: 0,
    opacity: 1,
    text: DEFAULT_TEXT,
    fontFamily: "Frank Ruhl Libre",
    fontSize: 0.05,
    fontStyle: "normal",
    color: "#2f2a25",
    align: "center",
    letterSpacing: 0,
    lineHeight: 1.2,
    background: null,
    ...o,
  };
}

export function shp(kind: ShapeKind, x: number, y: number, w: number, h: number, o: Partial<ShapeObject> = {}): ShapeObject {
  return {
    id: uid("s"),
    type: "shape",
    kind,
    x, y, w, h,
    rotation: 0,
    opacity: 1,
    fill: "transparent",
    stroke: "#b08d57",
    strokeWidth: 0.003,
    radius: 0,
    ...o,
  };
}

/** cols × rows grid of image slots inside an area */
export function grid(
  cols: number,
  rows: number,
  area: { x: number; y: number; w: number; h: number },
  gap: number,
  o: Partial<ImageObject> = {},
): ImageObject[] {
  const gx = gap, gy = gap;
  const cw = (area.w - gx * (cols - 1)) / cols;
  const ch = (area.h - gy * (rows - 1)) / rows;
  const out: ImageObject[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      out.push(img(area.x + (cols - 1 - c) * (cw + gx), area.y + r * (ch + gy), cw, ch, o)); // RTL order
  return out;
}

export const color = (c: string): Background => ({ type: "color", color: c });

interface Def {
  number: number;
  name: string;
  category: string;
  styles: StyleTag[];
  orientations?: Orientation[];
  spread?: boolean;
  priority?: number;
  bg: Background;
  objects: () => EditorObject[];
}

export function define(d: Def): Template {
  const build = (): PageDesign => ({ background: d.bg, objects: d.objects() });
  const slotCount = build().objects.filter((o) => o.type === "image").length;
  return {
    id: `t${String(d.number).padStart(2, "0")}`,
    number: d.number,
    name: d.name,
    category: d.category,
    styles: d.styles,
    orientations: d.orientations ?? [],
    slotCount,
    spread: d.spread,
    priority: d.priority,
    build,
  };
}
