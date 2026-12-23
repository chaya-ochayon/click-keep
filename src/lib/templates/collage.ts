import { define, img, shp, txt } from "./dsl";
import type { EditorObject, ImageObject, StyleTag, Template } from "../types";

// ---------------------------------------------------------------------------
// "100 רעיונות לקולאז׳" 1–100: clean collages for a whole page. Each layout
// family comes in several looks (background, frames, title style).
// Coordinates in a 283 × 188 design space (the reference cards), sizes in px.
// ---------------------------------------------------------------------------

const CW = 283;
const CH = 188;
const u = (px: number) => px / CH;

interface Look {
  label: string;
  bg: string;
  styles: StyleTag[];
  /** options for every photo */
  photo: Partial<ImageObject>;
  /** double gold-ish frame lines around the page */
  frame?: string;
  /** title panel / band colour (null = title straight on the background) */
  band?: string;
  title: { kind: "script" | "spaced" | "serif"; color: string; lines?: string };
}

const LOOKS: Record<string, Look> = {
  classic: {
    label: "לבן קלאסי", bg: "#fbfaf7", styles: ["classic", "minimal"],
    photo: { stroke: "#5b5f7a", strokeWidth: u(0.8) }, band: "#ffffff",
    title: { kind: "serif", color: "#3f3a36" },
  },
  plain: {
    label: "נקי ללא מסגרת", bg: "#ffffff", styles: ["minimal", "classic"],
    photo: {}, title: { kind: "serif", color: "#3f3a36" },
  },
  black: {
    label: "שחור ולבן", bg: "#1f1f1f", styles: ["elegant", "minimal"],
    photo: {}, title: { kind: "spaced", color: "#ffffff", lines: "#9a958f" },
  },
  burgundy: {
    label: "בורדו וזהב", bg: "#3d151b", styles: ["elegant", "festive"],
    photo: {}, frame: "#b08d57", title: { kind: "script", color: "#d9b56a", lines: "#b08d57" },
  },
  navy: {
    label: "סגול לילה", bg: "#3f3f5a", styles: ["elegant", "creative"],
    photo: {}, title: { kind: "script", color: "#ffffff" },
  },
  sage: {
    label: "מרווה", bg: "#e7ebe3", styles: ["minimal", "colorful"],
    photo: { stroke: "#ffffff", strokeWidth: u(1.2) }, band: "#6f7d68",
    title: { kind: "serif", color: "#ffffff" },
  },
  yellow: {
    label: "צהוב וכחול", bg: "#f2c14a", styles: ["colorful", "festive"],
    photo: { stroke: "#3f3f5a", strokeWidth: u(0.8) }, frame: "#9c7a26",
    title: { kind: "script", color: "#2f2f4a", lines: "#2f2f4a" },
  },
  band: {
    label: "פס צבעוני ומסגרת צהובה", bg: "#ffffff", styles: ["colorful", "creative"],
    photo: { stroke: "#f0cf3a", strokeWidth: u(1) }, band: "#e6d5f0",
    title: { kind: "script", color: "#d63384", lines: "#d63384" },
  },
};

const hebrew = (s: string) => /[֐-׿]/.test(s);

type Ctx = {
  L: Look;
  I: (x: number, y: number, w: number, h: number, o?: Partial<ImageObject>) => ImageObject;
  /** title panel (only for looks that have one) */
  panel: (x: number, y: number, w: number, h: number) => EditorObject[];
  /** title text (+ side lines when the look has them) */
  title: (x: number, y: number, w: number, h: number, size?: number) => EditorObject[];
};

function makeCtx(L: Look, text: string): Ctx {
  const rect = (x: number, y: number, w: number, h: number, fill: string) =>
    shp("rect", x / CW, y / CH, w / CW, h / CH, { fill, stroke: "transparent", strokeWidth: 0 });
  return {
    L,
    I: (x, y, w, h, o = {}) => img(x / CW, y / CH, w / CW, h / CH, { ...L.photo, ...o }),
    panel: (x, y, w, h) => (L.band ? [rect(x, y, w, h, L.band)] : []),
    title: (x, y, w, h, size) => {
      const t = L.title;
      const script = t.kind === "script" && !hebrew(text);
      // shrink long titles so they fit the panel on one line (avg glyph width per font kind)
      const longest = Math.max(...text.split("\n").map((l) => l.length));
      const glyph = script ? 0.46 : t.kind === "spaced" ? 1.05 : 0.62;
      const fs = Math.min(size ?? (script ? 19 : t.kind === "spaced" ? 9 : 11), (w * 0.86) / (longest * glyph));
      const out: EditorObject[] = [
        txt(x / CW, y / CH, w / CW, h / CH, {
          text,
          color: t.color,
          fontFamily: script ? "Great Vibes" : t.kind === "spaced" ? "Heebo" : "Frank Ruhl Libre",
          fontSize: u(fs),
          letterSpacing: t.kind === "spaced" ? 6 : 0,
          lineHeight: script ? 1 : 1.25,
        }),
      ];
      if (t.lines && w > 120 && !text.includes("\n")) {
        const cy = y + h / 2;
        const gap = Math.min(w * 0.22, 14 + text.length * fs * 0.28);
        out.push(rect(x + w * 0.08, cy, w / 2 - gap - w * 0.08, 0.7, t.lines));
        out.push(rect(x + w / 2 + gap, cy, w / 2 - gap - w * 0.08, 0.7, t.lines));
      }
      return out;
    },
  };
}

function frameLines(L: Look): EditorObject[] {
  if (!L.frame) return [];
  const o = (x: number, y: number, w: number, h: number, width: number) =>
    shp("rect", x / CW, y / CH, w / CW, h / CH, { fill: "transparent", stroke: L.frame!, strokeWidth: u(width) });
  return [o(3, 3, CW - 6, CH - 6, 0.6), o(5.5, 5.5, CW - 11, CH - 11, 0.4)];
}

type Family = { name: string; build: (c: Ctx) => EditorObject[] };

const FAMILIES: Record<string, Family> = {
  cornerBig: {
    name: "גדולה ופינות",
    build: ({ I, panel, title }) => [
      I(44, 16, 156, 128, { shadow: true }),
      I(12, 10, 62, 46, { shadow: true }),
      I(198, 94, 74, 56, { shadow: true }),
      ...panel(44, 152, 156, 28),
      ...title(12, 150, 259, 32),
    ],
  },
  threeCols: {
    name: "שלושה טורים",
    build: ({ I, panel, title }) => [
      I(10, 10, 81, 136),
      I(98, 10, 84, 136),
      I(189, 10, 84, 136),
      ...panel(10, 152, 263, 28),
      ...title(10, 150, 263, 32),
    ],
  },
  threeRows: {
    name: "שלוש שורות וכותרת",
    build: ({ I, panel, title }) => [
      I(98, 10, 175, 52),
      I(98, 68, 175, 52),
      I(98, 126, 175, 52),
      ...panel(10, 10, 82, 168),
      ...title(10, 10, 82, 168, 15),
    ],
  },
  circleTwo: {
    name: "עיגול גדול ושתיים",
    build: ({ I, panel, title }) => [
      I(10, 26, 136, 136, { shape: "circle" }),
      I(158, 10, 115, 86),
      I(158, 102, 115, 48),
      ...panel(158, 156, 115, 24),
      ...title(158, 154, 115, 28, undefined),
    ],
  },
  filmRow: {
    name: "סרט צילומים",
    build: ({ I, panel, title }) => [
      I(10, 40, 62, 70),
      I(78, 40, 62, 70),
      I(146, 40, 62, 70),
      I(214, 40, 59, 70),
      ...panel(0, 128, CW, 38),
      ...title(10, 131, 263, 32),
    ],
  },
  lShape: {
    name: "צורת L",
    build: ({ I, panel, title }) => [
      I(96, 10, 177, 116),
      I(10, 10, 80, 136),
      I(96, 132, 55, 46),
      I(157, 132, 55, 46),
      I(218, 132, 55, 46),
      ...panel(10, 152, 80, 26),
      ...title(10, 150, 80, 30, 13),
    ],
  },
  bigGrid: {
    name: "גדולה ורשת 2×2",
    build: ({ I, panel, title }) => [
      I(142, 10, 131, 168),
      I(10, 10, 60, 62),
      I(76, 10, 60, 62),
      I(10, 78, 60, 62),
      I(76, 78, 60, 62),
      ...panel(10, 146, 126, 32),
      ...title(10, 144, 126, 36, 15),
    ],
  },
  cross: {
    name: "צלב עם פס",
    build: ({ I, panel, title }) => [
      I(0, 0, 137, 80),
      I(146, 0, 137, 80),
      I(0, 108, 137, 80),
      I(146, 108, 137, 80),
      ...panel(0, 82, CW, 24),
      ...title(10, 80, 263, 28),
    ],
  },
  floating: {
    name: "שלוש מרחפות",
    build: ({ I, panel, title }) => [
      I(190, 18, 74, 78, { shadow: true }),
      I(104, 32, 74, 78, { shadow: true }),
      I(18, 18, 74, 78, { shadow: true }),
      ...panel(0, 128, CW, 34),
      ...title(10, 128, 263, 34),
    ],
  },
  arches: {
    name: "שלוש קשתות",
    build: ({ I, panel, title }) => [
      I(190, 16, 74, 124, { shape: "arch" }),
      I(104, 16, 74, 124, { shape: "arch" }),
      I(18, 16, 74, 124, { shape: "arch" }),
      ...panel(10, 148, 263, 28),
      ...title(10, 146, 263, 32),
    ],
  },
  wideCorner: {
    name: "רחבה וכותרת בפינה",
    build: ({ I, panel, title }) => [
      I(0, 0, CW, 118),
      I(10, 126, 66, 54),
      I(82, 126, 66, 54),
      ...panel(156, 126, 117, 54),
      ...title(156, 126, 117, 54, 15),
    ],
  },
  middleTitle: {
    name: "כותרת באמצע",
    build: ({ I, panel, title }) => [
      I(189, 10, 84, 66),
      I(99, 10, 84, 66),
      I(10, 10, 83, 66),
      ...panel(10, 81, 263, 26),
      ...title(10, 79, 263, 30),
      I(189, 112, 84, 66),
      I(99, 112, 84, 66),
      I(10, 112, 83, 66),
    ],
  },
  asym: {
    name: "א-סימטרי",
    build: ({ I, panel, title }) => [
      I(196, 10, 77, 168),
      I(76, 10, 114, 120),
      I(10, 10, 60, 57),
      I(10, 73, 60, 57),
      ...panel(10, 136, 180, 42),
      ...title(10, 136, 180, 42, 17),
    ],
  },
  // ---- "100 רעיונות לקולאז׳" 1–50 ----
  bigColumn: {
    name: "גדולה וטור של שלוש",
    build: ({ I, panel, title }) => [
      I(0, 0, 188, 160),
      I(195, 8, 80, 52),
      I(195, 66, 80, 52),
      I(195, 124, 80, 52),
      ...panel(0, 160, 188, 28),
      ...title(6, 158, 176, 30),
    ],
  },
  columnBig: {
    name: "טור שמאלי וגדולה",
    build: ({ I, panel, title }) => [
      I(108, 0, 175, 158),
      I(8, 8, 94, 54),
      I(8, 68, 94, 54),
      I(8, 128, 94, 54),
      ...panel(108, 158, 175, 30),
      ...title(108, 158, 175, 30),
    ],
  },
  squaresRow: {
    name: "שם ושורת ריבועים",
    build: ({ I, panel, title }) => [
      I(0, 0, 186, 127),
      I(190, 8, 85, 80),
      ...panel(186, 92, 97, 35),
      ...title(186, 92, 97, 35, 14),
      I(212, 134, 62, 48),
      I(144, 134, 62, 48),
      I(76, 134, 62, 48),
      I(8, 134, 62, 48),
    ],
  },
  bigSideTwo: {
    name: "גדולה ושתיים לצד",
    build: ({ I, panel, title }) => [
      I(0, 0, 188, 160),
      I(191, 0, 92, 93),
      I(191, 96, 92, 92),
      ...panel(0, 160, 188, 28),
      ...title(0, 158, 188, 30),
    ],
  },
  wideThree: {
    name: "רחבה ושלוש מתחת",
    build: ({ I, panel, title }) => [
      I(0, 0, CW, 78),
      ...panel(0, 78, CW, 28),
      ...title(10, 77, 263, 30),
      I(191, 108, 92, 80),
      I(96, 108, 92, 80),
      I(0, 108, 93, 80),
    ],
  },
  fourCircle: {
    name: "ארבע ועיגול מרכזי",
    build: ({ L, I }) => [
      I(146, 0, 137, 90),
      I(0, 0, 137, 90),
      I(146, 98, 137, 90),
      I(0, 98, 137, 90),
      I(106.5, 59, 70, 70, { shape: "circle", stroke: L.band ?? L.bg, strokeWidth: u(3) }),
    ],
  },
  centerPairs: {
    name: "מרכז וזוגות בצדדים",
    build: ({ I, panel, title }) => [
      I(76, 8, 131, 140),
      I(215, 8, 60, 85),
      I(215, 96, 60, 85),
      I(8, 8, 60, 85),
      I(8, 96, 60, 85),
      ...panel(76, 152, 131, 28),
      ...title(76, 150, 131, 32),
    ],
  },
  fiveStrips: {
    name: "חמש רצועות",
    build: ({ I, panel, title }) => [
      ...panel(0, 0, CW, 36),
      ...title(10, 2, 263, 32),
      I(227, 44, 48, 136),
      I(172, 44, 49, 136),
      I(117, 44, 49, 136),
      I(62, 44, 49, 136),
      I(8, 44, 48, 136),
    ],
  },
  bleedThree: {
    name: "גלישה ושלוש קטנות",
    build: ({ L, I, title }) => [
      I(0, 0, CW, CH),
      shp("rect", 10 / CW, 150 / CH, 130 / CW, 32 / CH, { fill: L.band ?? L.bg, stroke: "transparent", strokeWidth: 0, opacity: 0.88 }),
      ...title(10, 150, 130, 32, 14),
      I(234, 148, 38, 34, { stroke: "#ffffff", strokeWidth: u(1.2) }),
      I(192, 148, 38, 34, { stroke: "#ffffff", strokeWidth: u(1.2) }),
      I(150, 148, 38, 34, { stroke: "#ffffff", strokeWidth: u(1.2) }),
    ],
  },
  diagonal: {
    name: "מדורג באלכסון",
    build: ({ I, panel, title }) => [
      I(10, 8, 113, 78, { shadow: true }),
      I(80, 48, 113, 78, { shadow: true }),
      I(150, 96, 113, 80, { shadow: true }),
      ...panel(150, 8, 125, 40),
      ...title(150, 8, 125, 40, 15),
    ],
  },
  halves: {
    name: "שני חצאים",
    build: ({ I, panel, title }) => [
      I(143, 0, 140, 148),
      I(0, 0, 140, 148),
      ...panel(0, 148, CW, 40),
      ...title(10, 150, 263, 36),
    ],
  },
  mosaicSix: {
    name: "פסיפס שש",
    build: ({ I, panel, title }) => [
      I(8, 8, 130, 82),
      I(144, 8, 62, 82),
      ...panel(212, 8, 63, 82),
      ...title(212, 8, 63, 82, 12),
      I(144, 96, 131, 85),
      I(76, 96, 62, 85),
      I(8, 96, 62, 85),
    ],
  },
};

// number → layout, look and title (as on the "100 רעיונות לקולאז׳" sheets)
const LIST: [number, keyof typeof FAMILIES, keyof typeof LOOKS, string][] = [
  [1, "bigColumn", "yellow", "My family"],
  [2, "bigColumn", "navy", "My sweet family!"],
  [3, "bigColumn", "plain", "זכרונות"],
  [4, "bigColumn", "sage", "הרגעים שלנו"],
  [5, "columnBig", "classic", "בית חם"],
  [6, "columnBig", "band", "Our Story"],
  [7, "columnBig", "burgundy", "Memories"],
  [8, "columnBig", "black", "האחים"],
  [9, "squaresRow", "navy", "Forever"],
  [10, "squaresRow", "plain", "רגעים קטנים"],
  [11, "squaresRow", "sage", "המשפחה שלי"],
  [12, "squaresRow", "yellow", "Brothers"],
  [13, "bigSideTwo", "band", "Little ones"],
  [14, "bigSideTwo", "burgundy", "Best Day"],
  [15, "bigSideTwo", "black", "בית חם"],
  [16, "bigSideTwo", "classic", "שם המשפחה"],
  [17, "wideThree", "plain", "יום של כיף"],
  [18, "wideThree", "sage", "האחים"],
  [19, "wideThree", "yellow", "Sweet moments"],
  [20, "wideThree", "navy", "Together"],
  [21, "fourCircle", "burgundy", "Our Story"],
  [22, "fourCircle", "black", "יחד"],
  [23, "fourCircle", "classic", "זכרונות"],
  [24, "fourCircle", "band", "Forever"],
  [25, "centerPairs", "sage", "בית חם"],
  [26, "centerPairs", "yellow", "Summer"],
  [27, "centerPairs", "navy", "Brothers"],
  [28, "centerPairs", "plain", "האחים"],
  [29, "fiveStrips", "black", "הקיץ שלנו"],
  [30, "fiveStrips", "classic", "רגעים קטנים"],
  [31, "fiveStrips", "band", "My family"],
  [32, "fiveStrips", "burgundy", "My sweet family!"],
  [33, "bleedThree", "yellow", "Happy Days"],
  [34, "bleedThree", "navy", "Sweet moments"],
  [35, "bleedThree", "plain", "בית חם"],
  [36, "bleedThree", "sage", "שם המשפחה"],
  [37, "diagonal", "classic", "יום של כיף"],
  [38, "diagonal", "band", "Happy Days"],
  [39, "diagonal", "burgundy", "Forever"],
  [40, "diagonal", "black", "רגעים קטנים"],
  [41, "halves", "navy", "Summer"],
  [42, "halves", "plain", "יחד"],
  [43, "halves", "sage", "זכרונות"],
  [44, "halves", "yellow", "Best Day"],
  [45, "mosaicSix", "band", "Home"],
  [46, "mosaicSix", "burgundy", "My family"],
  [47, "mosaicSix", "black", "יום של כיף"],
  [48, "mosaicSix", "classic", "האחים"],
  [49, "cornerBig", "plain", "הקיץ שלנו"],
  [50, "cornerBig", "sage", "רגעים קטנים"],
  [51, "cornerBig", "yellow", "Our Story"],
  [52, "cornerBig", "navy", "Memories"],
  [53, "threeCols", "burgundy", "Happy Days"],
  [54, "threeCols", "black", "הרגעים שלנו"],
  [55, "threeCols", "classic", "בית חם"],
  [56, "threeCols", "band", "Summer"],
  [57, "threeRows", "sage", "יום של כיף"],
  [58, "threeRows", "yellow", "Little\nones"],
  [59, "threeRows", "navy", "Best\nDay"],
  [60, "threeRows", "plain", "רגעים\nקטנים"],
  [61, "circleTwo", "black", "המשפחה שלי"],
  [62, "circleTwo", "classic", "יחד"],
  [63, "circleTwo", "band", "Sweet Baby"],
  [64, "circleTwo", "burgundy", "Sweet moments"],
  [65, "filmRow", "yellow", "Together"],
  [66, "filmRow", "navy", "Our Story"],
  [67, "filmRow", "plain", "יום של כיף"],
  [68, "filmRow", "sage", "האחים"],
  [69, "lShape", "classic", "הקיץ שלנו"],
  [70, "lShape", "band", "Family\nTime"],
  [71, "lShape", "burgundy", "Summer"],
  [72, "lShape", "black", "יחד"],
  [73, "bigGrid", "navy", "Little ones"],
  [74, "bigGrid", "plain", "הרגעים שלנו"],
  [75, "bigGrid", "sage", "בית חם"],
  [76, "bigGrid", "yellow", "My family"],
  [77, "cross", "band", "My sweet family!"],
  [78, "cross", "burgundy", "Sweet Baby"],
  [79, "cross", "black", "הקיץ שלנו"],
  [80, "cross", "classic", "רגעים קטנים"],
  [81, "floating", "plain", "המשפחה שלי"],
  [82, "floating", "sage", "יחד"],
  [83, "floating", "yellow", "Happy Days"],
  [84, "floating", "navy", "Forever"],
  [85, "arches", "burgundy", "Family Time"],
  [86, "arches", "black", "שם המשפחה"],
  [87, "arches", "classic", "יום של כיף"],
  [88, "arches", "band", "Little ones"],
  [89, "wideCorner", "sage", "הקיץ שלנו"],
  [90, "wideCorner", "yellow", "Home"],
  [91, "wideCorner", "navy", "My family"],
  [92, "wideCorner", "plain", "יחד"],
  [93, "middleTitle", "black", "זכרונות"],
  [94, "middleTitle", "classic", "הרגעים שלנו"],
  [95, "middleTitle", "band", "Together"],
  [96, "middleTitle", "burgundy", "Our Story"],
  [97, "asym", "yellow", "Memories"],
  [98, "asym", "navy", "Happy Days"],
  [99, "asym", "plain", "הקיץ שלנו"],
  [100, "asym", "sage", "רגעים קטנים"],
];

export const COLLAGE_TEMPLATES: Template[] = LIST.map(([n, fam, look, text]) => {
  const F = FAMILIES[fam];
  const L = LOOKS[look];
  return define({
    number: 200 + n,
    name: `${F.name} · ${L.label}`,
    category: `קולאז׳ · ${F.name}`,
    styles: L.styles,
    orientations: ["landscape", "square"],
    spread: true,
    priority: 26,
    bg: { type: "color", color: L.bg },
    objects: () => [...frameLines(L), ...F.build(makeCtx(L, text))],
  });
});
