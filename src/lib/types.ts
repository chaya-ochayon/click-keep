// ===== Data model =====
// All positions and sizes of editor objects are RELATIVE to the page:
//   x, w  -> fraction of page width  (0..1)
//   y, h  -> fraction of page height (0..1)
// Typographic sizes, stroke widths and radii are fractions of the page's
// shorter side ("unit"), so a template keeps its proportions at any page size.

export type Orientation = "portrait" | "landscape" | "square";

export type StyleTag =
  | "classic"
  | "creative"
  | "elegant"
  | "minimal"
  | "colorful"
  | "festive";

export interface PageSettings {
  widthCm: number;
  heightCm: number;
  presetId: string | null;
  /** desired number of photos per page; null = let the system decide */
  desiredCount: number | null;
  /** range of photos per page (album: per open page); both null = automatic */
  countMin?: number | null;
  countMax?: number | null;
  /**
   * album: the exact number of photos for single pages, chosen one by one.
   * Index 0 = the cover, i >= 1 = open page i (pages 2i-1 and 2i); null / missing = automatic.
   */
  pageCounts?: (number | null)[];
  style: StyleTag | null;
  /** number of inner album pages (even). 1 / undefined = a single page */
  pageCount?: number;
  /**
   * true = widthCm × heightCm is the WHOLE album page as it lies open (two sheets, the fold in the middle).
   * Older projects (undefined) stored the size of one sheet, and their spread is twice as wide.
   */
  spread?: boolean;
}

export interface StoredImage {
  id: string;
  name: string;
  type: string;
  size: number;
  width: number;
  height: number;
  createdAt: number;
}

/** Runtime image: stored metadata + object URLs (never persisted). */
export interface RuntimeImage extends StoredImage {
  previewUrl: string;
  originalUrl: string;
}

export type ClipShape =
  | "rect"
  | "circle"
  | "ellipse"
  | "arch"
  | "hexagon"
  | "diamond"
  | "wave"
  | "torn"
  | "blob";

export interface Crop {
  /** 1 = cover the slot exactly; >1 zooms in */
  zoom: number;
  /** focus point inside the source image, 0..1 */
  fx: number;
  fy: number;
}

interface BaseObject {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** degrees, around the object's centre */
  rotation: number;
  opacity: number;
  locked?: boolean;
}

export interface ImageObject extends BaseObject {
  type: "image";
  imageId: string | null;
  shape: ClipShape;
  radius: number; // corner radius (unit fraction)
  stroke: string;
  strokeWidth: number; // unit fraction, 0 = no frame
  /** second, inner frame line (for "double frame") */
  innerStroke?: { color: string; width: number; gap: number } | null;
  /** paper mat around the photo (polaroid / wide margins) */
  matte?: { color: string; pad: number; bottom: number } | null;
  shadow: boolean;
  crop: Crop;
  /** soft / painted photo edges instead of a hard cut */
  edge?: EdgeEffect | null;
  /** blur strength, 0 (sharp, default) .. 1 */
  blur?: number;
}

/**
 * brush = paint-brush smear (streaks and bristle marks), dry = dry brush (more gaps),
 * fade = soft fade-out.
 */
export type EdgeKind = "brush" | "dry" | "fade";

/** a free choice of painted sides */
export interface EdgeSides {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

export interface EdgeEffect {
  kind: EdgeKind;
  /** width of the painted edge, fraction of the photo's shorter side (0.05..0.4) */
  size: number;
  /**
   * which edges are painted: all, right+left only, top+bottom only,
   * or any chosen combination of single sides (e.g. only top, or top + left)
   */
  sides: "all" | "x" | "y" | EdgeSides;
  /** varies the random brush strokes */
  seed: number;
}

export type FontStyle = "normal" | "bold" | "italic" | "italic bold";

export interface TextObject extends BaseObject {
  type: "text";
  text: string;
  fontFamily: string;
  fontSize: number; // unit fraction
  fontStyle: FontStyle;
  color: string;
  align: "right" | "center" | "left";
  letterSpacing: number;
  lineHeight: number;
  background?: string | null;
}

export type ShapeKind =
  | "rect"
  | "circle"
  | "line"
  | "star"
  | "heart"
  | "diamond"
  | "flourish"
  | "corner"
  | "divider"
  | "sprockets"
  | "dots"
  | "wave-band"
  | "arch"
  | "marks"
  | "doodle";

/** line / bold / dashed / colour fill / hatched / sketchy */
export type DoodleStyle = "line" | "bold" | "dashed" | "fill" | "hatch" | "sketch";

export interface ShapeObject extends BaseObject {
  type: "shape";
  kind: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number; // unit fraction
  radius?: number;
  /** dashed outline */
  dash?: boolean;
  /** the drawing is mirrored right-left (set by "flip layout") */
  flipX?: boolean;
  /** kind "doodle": which drawing ("family:index") and in which style */
  doodle?: string;
  doodleStyle?: DoodleStyle;
}

export type EditorObject = ImageObject | TextObject | ShapeObject;

export type TextureKind = "linen" | "dots" | "paper" | "grid" | "stripes" | "kraft";

export type Background =
  | { type: "color"; color: string }
  | { type: "gradient"; from: string; to: string; angle: number }
  | { type: "texture"; texture: TextureKind; color: string; ink: string }
  | { type: "image"; imageId: string; opacity: number };

export interface PageDesign {
  background: Background;
  objects: EditorObject[];
}

export interface Template {
  id: string;
  number: number;
  name: string;
  category: string;
  styles: StyleTag[];
  /** orientations the template works in; empty = all */
  orientations: Orientation[];
  slotCount: number;
  /** designed for the whole open album page (both sheets) rather than one sheet */
  spread?: boolean;
  /** added to the ranking score – newer template sets are offered first */
  priority?: number;
  build: () => PageDesign;
}

export interface Project {
  id: string;
  name: string;
  page: PageSettings;
  imageIds: string[];
  templateId: string | null;
  /** the design currently being edited (for albums: spreads[active]) */
  design: PageDesign;
  /** album only: index 0 = cover, i>=1 = pages 2i-1 (right) and 2i (left) */
  spreads?: PageDesign[];
  active?: number;
  createdAt: number;
  updatedAt: number;
  thumbnail?: string;
  /** album: the thumbnail shows the cover as it is now (otherwise it has to be drawn again) */
  thumbCover?: boolean;
}
