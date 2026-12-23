import { define, img, shp, txt } from "./dsl";
import type { ClipShape, EditorObject, ImageObject, ShapeObject, StyleTag, Template } from "../types";

// ---------------------------------------------------------------------------
// "Clean Album Templates": a light card on a muted frame colour, photos with
// a white mat and a soft shadow, an italic title with a short line under it,
// and quiet decorations (inset / floating / dashed / double frames, corner
// marks, circle and arch windows, a title box).
//   – "10 Clean Album Template Ideas"   → 1401–1410
//   – "52 Clean Album Templates"         → 1501–1552
// Design space 1308 × 924 (px), as in the PDFs.
// ---------------------------------------------------------------------------

const CW = 1308;
const CH = 924;
const u = (px: number) => px / CH;

/** frame colour, card colour, ink (title + decorations) */
const TONES: [string, string, string][] = [
  ["#7f6589", "#f4eef5", "#5e4a6b"], // purple
  ["#a7b7c8", "#f0f4f7", "#5b6b80"], // blue
  ["#c8a69f", "#faf1ef", "#7a5a55"], // rose
  ["#9dae9a", "#f3f6f1", "#5a6e58"], // sage
  ["#d6c6a5", "#faf7f0", "#7d6e4e"], // sand
  ["#8fa9aa", "#f0f5f4", "#55706f"], // teal
  ["#b6a7c9", "#f6f2f7", "#6c5a85"], // lilac
  ["#c8b5a8", "#f7f3f0", "#6e5d52"], // taupe
  ["#a6b5cc", "#f2f4f8", "#59688a"], // steel blue
  ["#b7a08c", "#f7f2ee", "#6e5a4a"], // mocha
  ["#b8b8ac", "#f6f6f2", "#6a6a5e"], // stone
  ["#cbb3b8", "#f8f2f2", "#765c62"], // mauve
];

type Box = [number, number, number, number];
type Deco = "none" | "inset" | "floating" | "dashed" | "marks" | "circle" | "arch" | "double" | "titlebox";

const MAT = 12;

function photo([x, y, w, h]: Box, o: Partial<ImageObject> = {}) {
  return img(x / CW, y / CH, w / CW, h / CH, {
    matte: { color: "#ffffff", pad: u(MAT), bottom: u(MAT) },
    shadow: true,
    ...o,
  });
}

function line([x, y, w, h]: Box, kind: ShapeObject["kind"], ink: string, o: Partial<ShapeObject> = {}) {
  return shp(kind, x / CW, y / CH, w / CW, h / CH, { fill: "transparent", stroke: ink, strokeWidth: u(1.4), ...o });
}

const inset = ([x, y, w, h]: Box, d: number): Box => [x + d, y + d, w - 2 * d, h - 2 * d];

/** the hero photo with its decoration */
function hero(b: Box, deco: Deco, ink: string, shape: ClipShape = "rect"): EditorObject[] {
  const [x, y, w, h] = b;
  const inner = { color: ink, width: u(1.4), gap: u(24) };
  switch (deco) {
    case "inset":
      return [photo(b, { shape, innerStroke: inner })];
    case "double":
      return [
        photo(b, { shape, innerStroke: { ...inner, gap: u(20) } }),
        line(inset(b, MAT + 30), shape === "arch" ? "arch" : shape === "circle" ? "circle" : "rect", ink, { strokeWidth: u(1) }),
      ];
    case "floating":
      return [photo(b, { shape }), line([x - 9, y - 9, w - 28, h - 28], "rect", ink, { strokeWidth: u(1.2) })];
    case "dashed":
      return [
        photo(b, { shape }),
        line(inset(b, MAT + 24), shape === "arch" ? "arch" : shape === "circle" ? "circle" : "rect", ink, { dash: true, strokeWidth: u(1.2) }),
      ];
    case "marks":
      return [photo(b, { shape }), line(inset(b, MAT + 26), "marks", ink)];
    case "circle": {
      const d = Math.min(w, h) * 0.64;
      const c: Box = [x + w / 2 - d / 2, y + h / 2 - d / 2, d, d];
      return [photo(b, { shape }), line(c, "circle", ink, { strokeWidth: u(0.8) }), line(inset(c, 9), "circle", ink)];
    }
    case "arch": {
      const aw = Math.min(w * 0.36, h * 0.48), ah = Math.min(h * 0.75, aw * 2.2);
      return [photo(b, { shape }), line([x + w / 2 - aw / 2, y + h * 0.5 - ah / 2 - h * 0.03, aw, ah], "arch", ink)];
    }
    case "titlebox": {
      const bw = Math.min(420, w * 0.5), bh = 90;
      const bx = x + w / 2 - bw / 2, by = y + h * 0.72 - bh / 2;
      return [
        photo(b, { shape }),
        shp("rect", bx / CW, by / CH, bw / CW, bh / CH, { fill: "#fbfbfb", stroke: ink, strokeWidth: u(1.2) }),
        line([bx + 8, by + 8, bw - 16, bh - 16], "rect", ink, { strokeWidth: u(0.8) }),
        txt((bx + 16) / CW, (by + 12) / CH, (bw - 32) / CW, (bh - 24) / CH, {
          text: "הרגעים שלנו",
          fontFamily: "Frank Ruhl Libre",
          fontSize: u(30),
          color: ink,
        }),
      ];
    }
    default:
      return [photo(b, { shape })];
  }
}

interface Spec {
  /** hero photo (gets the decoration) */
  hero?: Box;
  heroShape?: ClipShape;
  deco?: Deco;
  /** other photos */
  more: Box[];
  /** vertical rules (x positions) */
  rules?: number[];
  title: string;
  /** underline under the title */
  underline?: boolean;
}

function page(s: Spec, tone: number): () => EditorObject[] {
  const [, card, ink] = TONES[tone % TONES.length];
  return () => [
    shp("rect", 34 / CW, 34 / CH, 1240 / CW, 856 / CH, { fill: card, stroke: "transparent", strokeWidth: 0, radius: u(8) }),
    ...(s.rules ?? []).map((x) => shp("rect", x / CW, 78 / CH, 1.4 / CW, 718 / CH, { fill: ink, stroke: "transparent", strokeWidth: 0, opacity: 0.45 })),
    ...(s.hero ? hero(s.hero, s.deco ?? "none", ink, s.heroShape) : []),
    ...s.more.map((b) => photo(b)),
    txt(300 / CW, 800 / CH, 708 / CW, 58 / CH, {
      text: s.title,
      fontFamily: "Lora",
      fontStyle: "italic",
      fontSize: u(32),
      color: ink,
      letterSpacing: 0.5,
    }),
    ...(s.underline === false ? [] : [shp("rect", 598 / CW, 852 / CH, 112 / CW, 1.4 / CH, { fill: ink, stroke: "transparent", strokeWidth: 0, opacity: 0.55 })]),
  ];
}

// ---------------------------------------------------------------- 10 ideas
const IDEAS: [string, Spec][] = [
  ["איזון עדין", { more: [[84, 147, 268, 584], [375, 147, 194, 276], [375, 454, 194, 276], [666, 147, 560, 584]], title: "Sweet Moments" }],
  ["פנורמה שקטה", { more: [[84, 154, 555, 568], [671, 154, 555, 568]], rules: [654], title: "A day to remember", underline: false }],
  ["שלושה חלונות", { more: [[84, 116, 351, 644], [479, 116, 351, 644], [874, 116, 351, 644]], title: "Little moments", underline: false }],
  ["רשת מערכתית", { more: [[84, 158, 268, 250], [375, 158, 268, 250], [666, 158, 268, 250], [957, 158, 268, 250], [84, 481, 1142, 239]], title: "The best of today" }],
  ["גדולה ושתיים קטנות", { more: [[84, 145, 656, 587], [780, 145, 211, 278], [1014, 145, 212, 587]], title: "Together", underline: false }],
  ["זוג מוזח", { more: [[84, 108, 480, 444], [687, 323, 539, 444]], rules: [625], title: "Our story", underline: false }],
  ["טריפטיך קלאסי", { more: [[84, 163, 344, 550], [483, 163, 344, 550], [882, 163, 344, 550]], title: "A beautiful chapter" }],
  ["גבוהה ורחבה", { more: [[84, 145, 245, 587], [368, 145, 572, 587], [981, 145, 245, 587]], title: "Memories", underline: false }],
  ["ארבע פינות", { more: [[84, 91, 345, 335], [882, 91, 345, 335], [84, 451, 345, 335], [882, 451, 345, 335]], title: "Moments in between", underline: false }],
  ["א-סימטריה עדינה", { more: [[84, 145, 505, 587], [637, 145, 278, 278], [947, 145, 279, 587]], title: "Simply special" }],
];

// ---------------------------------------------------------------- 52 templates
const FULL: Box = [84, 86, 1142, 718];
const GALLERY: Box = [224, 113, 862, 662];
const LEFT_HERO: Box = [84, 86, 732, 718];
const RIGHT_HERO: Box = [494, 86, 732, 718];
const CENTER_SQ: Box = [295, 86, 720, 718];
const PANORAMA: Box = [84, 207, 1142, 474];
const TALL: Box = [403, 86, 504, 718];
const ARCH: Box = [389, 86, 532, 718];
const CIRCLE: Box = [310, 100, 690, 690];
const OFF_SQ: Box = [198, 128, 634, 634];

const col = (x: number, w: number, n: number): Box[] => {
  const h = (718 - 19 * (n - 1)) / n;
  return Array.from({ length: n }, (_, i) => [x, 86 + i * (h + 19), w, h] as Box);
};
const row = (y: number, h: number, n: number): Box[] => {
  const w = (1142 - 19 * (n - 1)) / n;
  return Array.from({ length: n }, (_, i) => [84 + i * (w + 19), y, w, h] as Box);
};

type Layout = { name: string; hero: Box; heroShape?: ClipShape; more: Box[] };
const L: Record<string, Layout> = {
  full: { name: "מסגרת מלאה", hero: FULL, more: [] },
  gallery: { name: "שוליים של גלריה", hero: GALLERY, more: [] },
  left: { name: "תמונה משמאל", hero: LEFT_HERO, more: [] },
  right: { name: "תמונה מימין", hero: RIGHT_HERO, more: [] },
  center: { name: "ריבוע במרכז", hero: CENTER_SQ, more: [] },
  pano: { name: "פנורמה", hero: PANORAMA, more: [] },
  tall: { name: "דיוקן גבוה", hero: TALL, more: [] },
  arch: { name: "קשת", hero: ARCH, heroShape: "arch", more: [] },
  circle: { name: "עיגול", hero: CIRCLE, heroShape: "circle", more: [] },
  off: { name: "ריבוע מוזח", hero: OFF_SQ, more: [] },
  heroTwo: { name: "ראשית ושתיים מימין", hero: [84, 86, 754, 718], more: col(858, 368, 2) },
  heroThree: { name: "ראשית ושלוש מימין", hero: [84, 86, 754, 718], more: col(858, 368, 3) },
  twoHero: { name: "שתיים משמאל וראשית", hero: [471, 86, 755, 718], more: col(84, 368, 2) },
  threeHero: { name: "שלוש משמאל וראשית", hero: [471, 86, 755, 718], more: col(84, 368, 3) },
  heroRow3: { name: "ראשית ושורה של שלוש", hero: [84, 86, 1142, 490], more: row(596, 208, 3) },
  heroRow4: { name: "ראשית ושורה של ארבע", hero: [84, 86, 1142, 490], more: row(596, 208, 4) },
  row3Hero: { name: "שורה של שלוש וראשית", hero: [84, 316, 1142, 488], more: row(86, 210, 3) },
  film: { name: "ראשית ופס סרט", hero: [84, 86, 1142, 533], more: row(638, 166, 6) },
  sidePairs: { name: "ראשית וזוגות בצדדים", hero: [299, 86, 711, 718], more: [...col(84, 195, 2), ...col(1030, 196, 2)] },
  grid4: { name: "ראשית ורשת של ארבע", hero: [84, 86, 652, 718], more: [...col(755, 225, 2), ...col(1001, 225, 2)] },
  inset1: { name: "ראשית ותמונה משובצת", hero: FULL, more: [[863, 533, 326, 234]] },
  inset2: { name: "ראשית ושתי משובצות", hero: FULL, more: [[121, 123, 282, 213], [907, 554, 282, 213]] },
  strip: { name: "ראשית ופס אנכי", hero: [84, 86, 950, 718], more: col(1053, 173, 4) },
  tallPair: { name: "ראשית, גבוהה וזוג", hero: [84, 86, 617, 718], more: [[721, 86, 242, 718], ...col(984, 242, 2)] },
  between: { name: "ראשית בין שתיים", hero: [334, 86, 642, 718], more: [[84, 287, 230, 316], [996, 287, 230, 316]] },
  archTwo: { name: "קשת ושתיים", hero: ARCH, heroShape: "arch", more: [[99, 447, 250, 295], [960, 149, 250, 295]] },
};

const LIST52: [keyof typeof L, Deco, string][] = [
  ["full", "inset", "Sweet Moments"], ["full", "floating", "A day to remember"],
  ["gallery", "dashed", "Little moments"], ["gallery", "titlebox", "Together"],
  ["left", "marks", "Our story"], ["left", "circle", "A beautiful chapter"],
  ["right", "arch", "Memories"], ["right", "double", "Simply special"],
  ["center", "inset", "The best of today"], ["center", "floating", "Moments in between"],
  ["pano", "dashed", "Forever grateful"], ["pano", "titlebox", "Pure joy"],
  ["tall", "marks", "Close to the heart"], ["tall", "circle", "Every little thing"],
  ["arch", "inset", "Golden hours"], ["arch", "double", "Treasured days"],
  ["circle", "inset", "Here and now"], ["circle", "inset", "With love"],
  ["off", "dashed", "Bright days"], ["off", "titlebox", "Just us"],
  ["heroTwo", "marks", "Sweet Moments"], ["heroTwo", "circle", "A day to remember"],
  ["heroThree", "arch", "Little moments"], ["heroThree", "double", "Together"],
  ["twoHero", "inset", "Our story"], ["twoHero", "floating", "A beautiful chapter"],
  ["threeHero", "dashed", "Memories"], ["threeHero", "titlebox", "Simply special"],
  ["heroRow3", "marks", "The best of today"], ["heroRow3", "circle", "Moments in between"],
  ["heroRow4", "arch", "Forever grateful"], ["heroRow4", "double", "Pure joy"],
  ["row3Hero", "inset", "Close to the heart"], ["row3Hero", "floating", "Every little thing"],
  ["film", "dashed", "Golden hours"], ["film", "titlebox", "Treasured days"],
  ["sidePairs", "marks", "Here and now"], ["sidePairs", "circle", "With love"],
  ["grid4", "arch", "Bright days"], ["grid4", "double", "Just us"],
  ["inset1", "inset", "Sweet Moments"], ["inset1", "floating", "A day to remember"],
  ["inset2", "dashed", "Little moments"], ["inset2", "titlebox", "Together"],
  ["strip", "marks", "Our story"], ["strip", "circle", "A beautiful chapter"],
  ["tallPair", "arch", "Memories"], ["tallPair", "double", "Simply special"],
  ["between", "inset", "The best of today"], ["between", "floating", "Moments in between"],
  ["archTwo", "dashed", "Forever grateful"], ["archTwo", "inset", "Pure joy"],
];

const DECO_NAME: Record<Deco, string> = {
  none: "", inset: "מסגרת פנימית", floating: "מסגרת מרחפת", dashed: "מסגרת מקווקוות", marks: "סימני פינות",
  circle: "חלון עגול", arch: "חלון קשת", double: "מסגרת כפולה", titlebox: "תיבת כותרת",
};
const STYLES: StyleTag[] = ["minimal", "elegant", "classic"];

export const FRAMED_TEMPLATES: Template[] = [
  ...IDEAS.map(([name, spec], i) =>
    define({
      number: 1401 + i,
      name: `${name} · רעיון ${i + 1}`,
      category: "קליל · רעיונות",
      styles: STYLES,
      orientations: ["landscape", "square"],
      spread: true,
      priority: 24,
      bg: { type: "color", color: TONES[i % TONES.length][0] },
      objects: page(spec, i),
    }),
  ),
  ...LIST52.map(([lay, deco, title], i) => {
    const l = L[lay];
    return define({
      number: 1501 + i,
      name: `${l.name} · ${DECO_NAME[deco]}`,
      category: `קליל · ${l.name}`,
      styles: STYLES,
      orientations: ["landscape", "square"],
      spread: true,
      priority: 24,
      bg: { type: "color", color: TONES[i % TONES.length][0] },
      objects: page({ hero: l.hero, heroShape: l.heroShape, deco, more: l.more, title }, i),
    });
  }),
];
