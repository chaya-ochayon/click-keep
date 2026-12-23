import { define, img, shp, txt } from "./dsl";
import type { EditorObject, StyleTag, Template } from "../types";

// ---------------------------------------------------------------------------
// "300 Clean Album Templates": calm muted backgrounds, a thin white frame,
// photos with a white matte and an italic serif title under them.
// Layouts repeat in a 16-step cycle, each copy with its own proportions,
// background colour and title. Design space 1305 × 924 (px), as in the PDF.
// ---------------------------------------------------------------------------

const CW = 1305;
const CH = 924;
const u = (px: number) => px / CH;

const PALETTE = [
  "#7f6589", "#71889c", "#819083", "#b59b7c", "#b58b8f", "#6b7883",
  "#9b8aa6", "#a6907f", "#a6a08b", "#879fa1", "#8b8096", "#7f8a9b",
];
const TITLES = [
  "Sweet Dreams", "Simply Us", "The Best Days", "Little Memories", "Timeless Moments", "Beautiful Moments",
  "Everyday Joy", "Forever", "Together", "Family & Friends", "Our Story", "A Special Day",
];

/** small deterministic RNG so every template keeps its look between runs */
function rng(seed: number) {
  let a = seed * 2654435761;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Box = [number, number, number, number];
const AREA: Box = [42, 57, 1221, 743];
const GAP = 18;

/** split a length into parts by weights, with gaps between them */
function split(start: number, len: number, weights: number[]): [number, number][] {
  const free = len - GAP * (weights.length - 1);
  const sum = weights.reduce((a, b) => a + b, 0);
  let p = start;
  return weights.map((w) => {
    const l = (free * w) / sum;
    const seg: [number, number] = [p, l];
    p += l + GAP;
    return seg;
  });
}
const cols = ([x, y, w, h]: Box, ws: number[]): Box[] => split(x, w, ws).map(([s, l]) => [s, y, l, h]);
const rows = ([x, y, w, h]: Box, ws: number[]): Box[] => split(y, h, ws).map(([s, l]) => [x, s, w, l]);
/** right-to-left order of columns, so the first photo lands on the right */
const rtl = (b: Box[]) => [...b].reverse();

type Family = { name: string; build: (j: (amount: number) => number) => Box[] };

const FAM: Record<string, Family> = {
  A: { name: "תמונה אחת", build: () => [AREA] },
  B: { name: "שני טורים", build: (j) => rtl(cols(AREA, [1 + j(0.16), 1])) },
  C: { name: "שתי שורות", build: (j) => rows(AREA, [1 + j(0.12), 1]) },
  D: {
    name: "גדולה ושתיים מימין",
    build: (j) => {
      const [big, side] = cols(AREA, [1.6 + j(0.2), 1]);
      return [...rows(side, [1 + j(0.16), 1]), big];
    },
  },
  E: {
    name: "שתיים וגדולה מימין",
    build: (j) => {
      const [side, big] = cols(AREA, [1, 1.6 + j(0.2)]);
      return [big, ...rows(side, [1 + j(0.16), 1])];
    },
  },
  F: {
    name: "רשת 2×2",
    build: (j) => {
      const [top, bottom] = rows(AREA, [1 + j(0.12), 1]);
      const ws = [1 + j(0.12), 1];
      return [...rtl(cols(top, ws)), ...rtl(cols(bottom, ws))];
    },
  },
  G: { name: "שלושה טורים", build: (j) => rtl(cols(AREA, [1 + j(0.15), 1 + j(0.15), 1 + j(0.15)])) },
  H: { name: "שלוש שורות", build: (j) => rows(AREA, [1 + j(0.12), 1 + j(0.12), 1 + j(0.12)]) },
  I: {
    name: "גדולה למעלה ושלוש",
    build: (j) => {
      const [top, bottom] = rows(AREA, [1.65 + j(0.2), 1]);
      return [top, ...rtl(cols(bottom, [1 + j(0.12), 1 + j(0.12), 1 + j(0.12)]))];
    },
  },
  J: {
    name: "שלוש וגדולה למטה",
    build: (j) => {
      const [top, bottom] = rows(AREA, [1, 1.65 + j(0.2)]);
      return [bottom, ...rtl(cols(top, [1 + j(0.12), 1 + j(0.12), 1 + j(0.12)]))];
    },
  },
  K: {
    name: "צר-רחב-צר",
    build: (j) => {
      const [l, m, r] = cols(AREA, [1 + j(0.12), 1.75 + j(0.2), 1 + j(0.12)]);
      return [m, r, l];
    },
  },
  L: { name: "ארבעה טורים", build: (j) => rtl(cols(AREA, [1 + j(0.14), 1 + j(0.14), 1 + j(0.14), 1 + j(0.14)])) },
  M: { name: "ארבע שורות", build: (j) => rows(AREA, [1 + j(0.1), 1 + j(0.1), 1 + j(0.1), 1 + j(0.1)]) },
  N: {
    name: "גדולה ושלוש מימין",
    build: (j) => {
      const [big, side] = cols(AREA, [1.55 + j(0.2), 1]);
      return [...rows(side, [1 + j(0.12), 1 + j(0.12), 1 + j(0.12)]), big];
    },
  },
};

const CYCLE = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "D", "L", "M", "D", "N"];
const STYLES: StyleTag[][] = [["minimal", "classic"], ["minimal", "elegant"], ["classic", "elegant"]];
const ALIGN = ["left", "center", "right"] as const;

function build(i: number): Template {
  const r = rng(i + 7);
  const j = (amount: number) => (r() * 2 - 1) * amount;
  const fam = FAM[CYCLE[i % CYCLE.length]];
  const bg = PALETTE[(i * 5 + Math.floor(i / 12)) % PALETTE.length];
  const title = TITLES[(i * 7 + Math.floor(i / 16)) % TITLES.length];
  const align = ALIGN[Math.floor(r() * 3)];
  const boxes = fam.build(j);
  const matte = { color: "#ffffff", pad: u(7), bottom: u(7) };
  return define({
    number: 1001 + i,
    name: `${fam.name} · נקי ${i + 1}`,
    category: `נקי · ${fam.name}`,
    styles: STYLES[i % STYLES.length],
    orientations: ["landscape", "square"],
    spread: true,
    priority: 22,
    bg: { type: "color", color: bg },
    objects: (): EditorObject[] => [
      shp("rect", 18 / CW, 18 / CH, 1269 / CW, 888 / CH, {
        fill: "transparent", stroke: "#ffffff", strokeWidth: u(2), opacity: 0.7,
      }),
      ...boxes.map(([x, y, w, h]) => img(x / CW, y / CH, w / CW, h / CH, { matte })),
      txt(60 / CW, 830 / CH, 1185 / CW, 64 / CH, {
        text: title,
        fontFamily: "Lora",
        fontStyle: "italic",
        fontSize: u(40),
        color: "#ffffff",
        align,
        letterSpacing: 1,
      }),
    ],
  });
}

export const CLEAN_TEMPLATES: Template[] = Array.from({ length: 300 }, (_, i) => build(i));
