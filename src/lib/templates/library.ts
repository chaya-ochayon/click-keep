import { color, define, grid, img, shp, txt } from "./dsl";
import type { Template } from "../types";
import { MODERN_TEMPLATES } from "./modern";
import { SPREAD_TEMPLATES } from "./spreads";
import { COLLAGE_TEMPLATES } from "./collage";
import { CLEAN_TEMPLATES } from "./clean300";
import { FRAMED_TEMPLATES } from "./framed";

const CREAM = "#faf6ef";
const INK = "#2f2a25";
const GOLD = "#b08d57";
const W = "#ffffff";

// ---------------------------------------------------------------------------
// Ten categories × four templates = 40, plus 16 layouts for 10–30 photos. Every template is pure data:
// slots, text boxes, background and ornaments — nothing is a flat picture.
// Add more templates by appending to this list; the engine needs no change.
// ---------------------------------------------------------------------------

export const TEMPLATES: Template[] = [
  // newest sets first – whole-page (open album) designs, ranked above the older ones
  ...SPREAD_TEMPLATES,
  ...COLLAGE_TEMPLATES,
  ...FRAMED_TEMPLATES,
  ...CLEAN_TEMPLATES,

  // ======================= 1–4 קלאסיות =======================
  define({
    number: 1, name: "רשת קלאסית", category: "קלאסיות", styles: ["classic", "minimal"],
    bg: color(CREAM),
    objects: () => [
      ...grid(2, 2, { x: 0.07, y: 0.07, w: 0.86, h: 0.76 }, 0.025),
      txt(0.1, 0.86, 0.8, 0.08, { fontSize: 0.05 }),
    ],
  }),
  define({
    number: 2, name: "תמונה מרכזית", category: "קלאסיות", styles: ["classic", "elegant"],
    bg: color("#f6f1e8"),
    objects: () => [
      img(0.1, 0.07, 0.8, 0.55, { stroke: W, strokeWidth: 0.012, shadow: true }),
      img(0.1, 0.66, 0.385, 0.22, { stroke: W, strokeWidth: 0.008, shadow: true }),
      img(0.515, 0.66, 0.385, 0.22, { stroke: W, strokeWidth: 0.008, shadow: true }),
      txt(0.1, 0.9, 0.8, 0.07, { fontSize: 0.042 }),
    ],
  }),
  define({
    number: 3, name: "חלוקה סימטרית", category: "קלאסיות", styles: ["classic", "minimal"],
    bg: color(W),
    objects: () => [
      img(0.506, 0, 0.494, 1),
      img(0, 0, 0.494, 1),
      shp("circle", 0.36, 0.41, 0.28, 0.18, { fill: W, stroke: GOLD, strokeWidth: 0.003 }),
      txt(0.37, 0.45, 0.26, 0.1, { fontSize: 0.045 }),
    ],
  }),
  define({
    number: 4, name: "רצועות אופקיות", category: "קלאסיות", styles: ["classic", "minimal"],
    bg: color(W),
    objects: () => [
      img(0.06, 0.05, 0.88, 0.26),
      img(0.06, 0.33, 0.88, 0.26),
      img(0.06, 0.61, 0.88, 0.26),
      txt(0.1, 0.89, 0.8, 0.07, { fontFamily: "Assistant", fontSize: 0.034, letterSpacing: 2, color: "#6b6258" }),
    ],
  }),

  // ======================= 5–8 יצירתיות =======================
  define({
    number: 5, name: "תמונות חופפות", category: "יצירתיות", styles: ["creative"],
    bg: { type: "texture", texture: "linen", color: "#f1ebe0", ink: "#7a6a55" },
    objects: () => [
      img(0.08, 0.08, 0.56, 0.42, { rotation: -4, stroke: W, strokeWidth: 0.014, shadow: true }),
      img(0.38, 0.32, 0.54, 0.4, { rotation: 3, stroke: W, strokeWidth: 0.014, shadow: true }),
      img(0.1, 0.55, 0.46, 0.34, { rotation: -2, stroke: W, strokeWidth: 0.014, shadow: true }),
      txt(0.55, 0.8, 0.4, 0.1, { fontFamily: "Amatic SC", fontSize: 0.075, fontStyle: "bold", rotation: -3 }),
    ],
  }),
  define({
    number: 6, name: "פולארויד", category: "יצירתיות", styles: ["creative", "festive"],
    bg: { type: "texture", texture: "kraft", color: "#cdb38f", ink: "#5a4430" },
    objects: () => [
      txt(0.1, 0.03, 0.8, 0.1, { fontFamily: "Amatic SC", fontSize: 0.09, fontStyle: "bold", color: "#3b2c1e" }),
      img(0.08, 0.15, 0.38, 0.34, { rotation: -6, matte: { color: W, pad: 0.018, bottom: 0.07 }, shadow: true }),
      img(0.53, 0.14, 0.38, 0.34, { rotation: 5, matte: { color: W, pad: 0.018, bottom: 0.07 }, shadow: true }),
      img(0.07, 0.56, 0.38, 0.34, { rotation: 4, matte: { color: W, pad: 0.018, bottom: 0.07 }, shadow: true }),
      img(0.54, 0.55, 0.38, 0.34, { rotation: -3, matte: { color: W, pad: 0.018, bottom: 0.07 }, shadow: true }),
    ],
  }),
  define({
    number: 7, name: "חלוקה אלכסונית", category: "יצירתיות", styles: ["creative", "colorful"],
    bg: color(W),
    objects: () => [
      img(-0.3, -0.25, 1.6, 0.6, { rotation: -9 }),
      img(-0.3, 0.33, 1.6, 0.36, { rotation: -9, stroke: W, strokeWidth: 0.014 }),
      img(-0.3, 0.71, 1.6, 0.6, { rotation: -9, stroke: W, strokeWidth: 0.014 }),
      txt(0.5, 0.88, 0.44, 0.08, { fontFamily: "Secular One", fontSize: 0.045, color: INK, background: "rgba(255,255,255,0.88)" }),
    ],
  }),
  define({
    number: 8, name: "קולאז׳ חופשי", category: "יצירתיות", styles: ["creative", "festive"],
    bg: color("#f4efe7"),
    objects: () => [
      img(0.05, 0.05, 0.5, 0.38, { rotation: 2, stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.5, 0.08, 0.44, 0.3, { rotation: -3, stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.34, 0.36, 0.36, 0.3, { rotation: 4, stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.04, 0.5, 0.34, 0.42, { rotation: -2, stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.55, 0.6, 0.4, 0.32, { rotation: 3, stroke: W, strokeWidth: 0.01, shadow: true }),
      txt(0.36, 0.7, 0.24, 0.08, { fontFamily: "Amatic SC", fontSize: 0.07, fontStyle: "bold", rotation: -4 }),
    ],
  }),

  // ======================= 9–12 אלגנטיות =======================
  define({
    number: 9, name: "מינימליסטי", category: "אלגנטיות", styles: ["minimal", "elegant"],
    bg: color(W),
    objects: () => [
      img(0.2, 0.14, 0.6, 0.56),
      txt(0.2, 0.76, 0.6, 0.06, { fontFamily: "Assistant", fontSize: 0.03, letterSpacing: 6, color: "#555" }),
      shp("line", 0.46, 0.84, 0.08, 0.01, { stroke: "#999", strokeWidth: 0.0025 }),
    ],
  }),
  define({
    number: 10, name: "רקע כהה", category: "אלגנטיות", styles: ["elegant"],
    bg: color("#1d1b19"),
    objects: () => [
      img(0.42, 0.07, 0.52, 0.86),
      img(0.06, 0.07, 0.32, 0.41),
      img(0.06, 0.52, 0.32, 0.29),
      shp("line", 0.06, 0.86, 0.32, 0.01, { stroke: "#c9a24a", strokeWidth: 0.0025 }),
      txt(0.06, 0.875, 0.32, 0.07, { fontSize: 0.042, color: "#e9dcc3" }),
    ],
  }),
  define({
    number: 11, name: "מסגרות מוזהבות", category: "אלגנטיות", styles: ["elegant", "festive", "classic"],
    bg: { type: "texture", texture: "paper", color: "#fbf7ef", ink: "#8b7d6b" },
    objects: () => [
      txt(0.1, 0.05, 0.8, 0.09, { fontSize: 0.06, color: "#7a5c2e" }),
      shp("flourish", 0.3, 0.14, 0.4, 0.04, { stroke: "#c9a24a", strokeWidth: 0.0028 }),
      img(0.52, 0.22, 0.38, 0.6, { stroke: "#c9a24a", strokeWidth: 0.008, innerStroke: { color: "#c9a24a", width: 0.003, gap: 0.012 }, shadow: true }),
      img(0.1, 0.22, 0.38, 0.6, { stroke: "#c9a24a", strokeWidth: 0.008, innerStroke: { color: "#c9a24a", width: 0.003, gap: 0.012 }, shadow: true }),
      txt(0.2, 0.86, 0.6, 0.07, { fontFamily: "Assistant", fontSize: 0.03, color: "#7a5c2e", letterSpacing: 3 }),
    ],
  }),
  define({
    number: 12, name: "עיצוב מגזיני", category: "אלגנטיות", styles: ["elegant", "creative"],
    bg: color(W),
    objects: () => [
      img(0, 0, 1, 0.58),
      txt(0.06, 0.6, 0.88, 0.12, { fontFamily: "Suez One", fontSize: 0.09, align: "right", color: "#111" }),
      txt(0.42, 0.73, 0.52, 0.18, { fontFamily: "Assistant", fontSize: 0.028, align: "right", color: "#444", lineHeight: 1.5 }),
      img(0.06, 0.74, 0.16, 0.2),
      img(0.235, 0.74, 0.16, 0.2),
      shp("rect", 0.88, 0.6, 0.06, 0.006, { fill: "#a43f3f", stroke: "transparent", strokeWidth: 0 }),
    ],
  }),

  // ======================= 13–16 מסגרות מיוחדות =======================
  define({
    number: 13, name: "מסגרות עגולות", category: "מסגרות מיוחדות", styles: ["creative", "festive"],
    bg: color("#eef1ea"),
    objects: () => [
      img(0.26, 0.24, 0.48, 0.48, { shape: "circle", stroke: W, strokeWidth: 0.014, shadow: true }),
      img(0.05, 0.05, 0.26, 0.26, { shape: "circle", stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.69, 0.05, 0.26, 0.26, { shape: "circle", stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.05, 0.66, 0.26, 0.26, { shape: "circle", stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.69, 0.66, 0.26, 0.26, { shape: "circle", stroke: W, strokeWidth: 0.01, shadow: true }),
      txt(0.3, 0.86, 0.4, 0.08, { fontFamily: "Rubik", fontSize: 0.04, color: "#3f5a4c" }),
    ],
  }),
  define({
    number: 14, name: "מסגרות קשת", category: "מסגרות מיוחדות", styles: ["elegant", "minimal"],
    bg: color("#f3ebe0"),
    objects: () => [
      img(0.66, 0.12, 0.27, 0.62, { shape: "arch" }),
      img(0.365, 0.12, 0.27, 0.62, { shape: "arch" }),
      img(0.07, 0.12, 0.27, 0.62, { shape: "arch" }),
      txt(0.1, 0.8, 0.8, 0.08, { fontSize: 0.05, color: "#6b4f35" }),
      shp("divider", 0.35, 0.9, 0.3, 0.025, { stroke: "#b08d57", strokeWidth: 0.0025 }),
    ],
  }),
  define({
    number: 15, name: "פנורמי", category: "מסגרות מיוחדות", styles: ["classic", "minimal"],
    orientations: ["landscape", "square"],
    bg: color(W),
    objects: () => [
      img(0.05, 0.06, 0.9, 0.42),
      img(0.515, 0.52, 0.435, 0.33),
      img(0.05, 0.52, 0.435, 0.33),
      txt(0.1, 0.88, 0.8, 0.07, { fontFamily: "Assistant", fontSize: 0.034, letterSpacing: 3, color: "#555" }),
    ],
  }),
  define({
    number: 16, name: "פסיפס תמונות", category: "מסגרות מיוחדות", styles: ["creative", "colorful"],
    bg: color(W),
    objects: () => {
      const g = 0.012;
      return [
        img(0.45 + g, 0, 0.55 - g, 0.42),
        img(0, 0, 0.45, 0.25),
        img(0, 0.25 + g, 0.45, 0.17 - g),
        img(0.64 + g, 0.42 + g, 0.36 - g, 0.3),
        img(0.28 + g, 0.42 + g, 0.36 - g * 0, 0.3),
        img(0, 0.42 + g, 0.28, 0.58 - g),
        img(0.28 + g, 0.72 + g * 2, 0.72 - g, 0.28 - g * 2),
      ];
    },
  }),

  // ======================= 17–20 כיתובים ועיטורים =======================
  define({
    number: 17, name: "כותרת עליונה", category: "כיתובים ועיטורים", styles: ["classic", "festive"],
    bg: color(CREAM),
    objects: () => [
      shp("rect", 0, 0, 1, 0.17, { fill: "#3f5a4c", stroke: "transparent", strokeWidth: 0 }),
      txt(0.06, 0.035, 0.88, 0.1, { fontFamily: "Suez One", fontSize: 0.07, color: W }),
      img(0.06, 0.21, 0.88, 0.42),
      img(0.515, 0.66, 0.425, 0.29),
      img(0.06, 0.66, 0.425, 0.29),
    ],
  }),
  define({
    number: 18, name: "כיתובים בין תמונות", category: "כיתובים ועיטורים", styles: ["classic", "minimal"],
    bg: color(W),
    objects: () => [
      img(0.4, 0.05, 0.54, 0.27),
      txt(0.06, 0.13, 0.3, 0.1, { fontFamily: "Assistant", fontSize: 0.034, align: "right" }),
      img(0.06, 0.365, 0.54, 0.27),
      txt(0.64, 0.45, 0.3, 0.1, { fontFamily: "Assistant", fontSize: 0.034, align: "right" }),
      img(0.4, 0.68, 0.54, 0.27),
      txt(0.06, 0.76, 0.3, 0.1, { fontFamily: "Assistant", fontSize: 0.034, align: "right" }),
    ],
  }),
  define({
    number: 19, name: "עיטורים", category: "כיתובים ועיטורים", styles: ["elegant", "festive"],
    bg: color("#fbf7ef"),
    objects: () => [
      shp("corner", 0.83, 0.03, 0.14, 0.1, { stroke: GOLD, strokeWidth: 0.003 }),
      shp("corner", 0.03, 0.03, 0.14, 0.1, { stroke: GOLD, strokeWidth: 0.003, rotation: -90 }),
      shp("corner", 0.03, 0.87, 0.14, 0.1, { stroke: GOLD, strokeWidth: 0.003, rotation: 180 }),
      shp("corner", 0.83, 0.87, 0.14, 0.1, { stroke: GOLD, strokeWidth: 0.003, rotation: 90 }),
      txt(0.15, 0.07, 0.7, 0.09, { fontSize: 0.06, color: "#6b4f35" }),
      img(0.52, 0.2, 0.36, 0.56, { shape: "ellipse", stroke: GOLD, strokeWidth: 0.005, shadow: true }),
      img(0.12, 0.2, 0.36, 0.56, { shape: "ellipse", stroke: GOLD, strokeWidth: 0.005, shadow: true }),
      shp("flourish", 0.3, 0.82, 0.4, 0.05, { stroke: GOLD, strokeWidth: 0.003 }),
    ],
  }),
  define({
    number: 20, name: "תאריך וכותרת", category: "כיתובים ועיטורים", styles: ["classic", "festive", "elegant"],
    bg: color(W),
    objects: () => [
      txt(0.1, 0.04, 0.8, 0.09, { fontSize: 0.065 }),
      shp("divider", 0.3, 0.135, 0.4, 0.02, { stroke: GOLD, strokeWidth: 0.0025 }),
      txt(0.25, 0.16, 0.5, 0.05, { fontFamily: "Assistant", fontSize: 0.03, letterSpacing: 4, color: "#8a6a3b" }),
      ...grid(2, 2, { x: 0.07, y: 0.24, w: 0.86, h: 0.7 }, 0.022),
    ],
  }),

  // ======================= 21–24 כמות תמונות =======================
  define({
    number: 21, name: "תמונה ענקית", category: "כמות תמונות", styles: ["minimal", "classic"],
    bg: color("#111"),
    objects: () => [
      img(0, 0, 1, 1),
      txt(0.08, 0.84, 0.84, 0.1, { fontSize: 0.055, color: W, background: "rgba(0,0,0,0.35)" }),
    ],
  }),
  define({
    number: 22, name: "שתי תמונות", category: "כמות תמונות", styles: ["classic", "minimal"],
    bg: color("#f6f2ec"),
    objects: () => [
      img(0.08, 0.06, 0.84, 0.4),
      img(0.08, 0.49, 0.84, 0.4),
      txt(0.1, 0.9, 0.8, 0.07, { fontSize: 0.04 }),
    ],
  }),
  define({
    number: 23, name: "שלוש תמונות", category: "כמות תמונות", styles: ["classic"],
    bg: color(W),
    objects: () => [
      img(0.06, 0.05, 0.88, 0.52),
      img(0.515, 0.6, 0.425, 0.28),
      img(0.06, 0.6, 0.425, 0.28),
      txt(0.1, 0.9, 0.8, 0.07, { fontSize: 0.04 }),
    ],
  }),
  define({
    number: 24, name: "שש תמונות", category: "כמות תמונות", styles: ["classic", "minimal"],
    bg: color(CREAM),
    objects: () => [
      ...grid(2, 3, { x: 0.07, y: 0.06, w: 0.86, h: 0.8 }, 0.02),
      txt(0.1, 0.88, 0.8, 0.07, { fontSize: 0.04 }),
    ],
  }),

  // ======================= 25–28 גרידים ומסגרות =======================
  define({
    number: 25, name: "תשע תמונות", category: "גרידים ומסגרות", styles: ["classic", "minimal"],
    bg: color(W),
    objects: () => grid(3, 3, { x: 0.05, y: 0.05, w: 0.9, h: 0.9 }, 0.015),
  }),
  define({
    number: 26, name: "מסגרות צבעוניות", category: "גרידים ומסגרות", styles: ["colorful", "festive", "creative"],
    bg: color("#fffaf2"),
    objects: () => {
      const cells = grid(2, 2, { x: 0.08, y: 0.08, w: 0.84, h: 0.76 }, 0.04);
      const cols = ["#c96f53", "#6b7c6a", "#c9a24a", "#7d9bb5"];
      return [
        ...cells.map((c, i) => ({ ...c, stroke: cols[i], strokeWidth: 0.018, radius: 0.012 })),
        txt(0.1, 0.87, 0.8, 0.08, { fontFamily: "Rubik", fontSize: 0.045, color: "#c96f53", fontStyle: "bold" as const }),
      ];
    },
  }),
  define({
    number: 27, name: "תמונות על רקע צבע", category: "גרידים ומסגרות", styles: ["colorful", "creative"],
    bg: color("#9bb1a0"),
    objects: () => [
      shp("rect", 0.12, 0.1, 0.8, 0.46, { fill: "#e4e9d8", stroke: "transparent", strokeWidth: 0 }),
      img(0.08, 0.06, 0.8, 0.46, { stroke: W, strokeWidth: 0.01 }),
      img(0.08, 0.58, 0.39, 0.3, { stroke: W, strokeWidth: 0.01 }),
      img(0.53, 0.58, 0.39, 0.3, { stroke: W, strokeWidth: 0.01 }),
      txt(0.1, 0.9, 0.8, 0.07, { fontFamily: "Rubik", fontSize: 0.04, color: W }),
    ],
  }),
  define({
    number: 28, name: "מסגרת כפולה", category: "גרידים ומסגרות", styles: ["classic", "elegant"],
    bg: color(W),
    objects: () => [
      ...grid(2, 2, { x: 0.08, y: 0.08, w: 0.84, h: 0.74 }, 0.04).map((c) => ({
        ...c,
        stroke: INK,
        strokeWidth: 0.004,
        innerStroke: { color: INK, width: 0.0018, gap: 0.01 },
      })),
      txt(0.1, 0.86, 0.8, 0.08, { fontSize: 0.045 }),
    ],
  }),

  // ======================= 29–32 קומפוזיציות =======================
  define({
    number: 29, name: "תמונות מדורגות", category: "קומפוזיציות", styles: ["creative", "elegant"],
    bg: color("#f4efe7"),
    objects: () => [
      img(0.52, 0.05, 0.42, 0.3, { stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.36, 0.26, 0.42, 0.3, { stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.2, 0.47, 0.42, 0.3, { stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.04, 0.66, 0.42, 0.3, { stroke: W, strokeWidth: 0.01, shadow: true }),
      txt(0.52, 0.84, 0.42, 0.08, { fontSize: 0.045, align: "right" }),
    ],
  }),
  define({
    number: 30, name: "תמונות בשכבות", category: "קומפוזיציות", styles: ["creative"],
    bg: color("#222"),
    objects: () => [
      img(0, 0, 1, 1, { opacity: 0.55 }),
      img(0.5, 0.12, 0.42, 0.5, { stroke: W, strokeWidth: 0.014, shadow: true, rotation: 3 }),
      img(0.1, 0.4, 0.42, 0.42, { stroke: W, strokeWidth: 0.014, shadow: true, rotation: -4 }),
      txt(0.08, 0.06, 0.4, 0.1, { fontFamily: "Secular One", fontSize: 0.06, color: W, align: "right" }),
    ],
  }),
  define({
    number: 31, name: "תמונה עם שוליים", category: "קומפוזיציות", styles: ["minimal", "elegant"],
    bg: color("#e9dfcf"),
    objects: () => [
      img(0.14, 0.1, 0.72, 0.66, { matte: { color: W, pad: 0.05, bottom: 0.05 }, shadow: true }),
      txt(0.14, 0.82, 0.72, 0.08, { fontSize: 0.05, color: "#5b4a36" }),
    ],
  }),
  define({
    number: 32, name: "עיצוב א-סימטרי", category: "קומפוזיציות", styles: ["creative", "minimal"],
    bg: color(W),
    objects: () => [
      img(0.36, 0, 0.64, 1),
      img(0.05, 0.06, 0.26, 0.32),
      img(0.05, 0.42, 0.26, 0.24),
      txt(0.04, 0.72, 0.28, 0.18, { fontFamily: "Suez One", fontSize: 0.05, align: "right", lineHeight: 1.1 }),
    ],
  }),

  // ======================= 33–36 צורות ומרקמים =======================
  define({
    number: 33, name: "תמונות אנכיות", category: "צורות ומרקמים", styles: ["minimal", "classic"],
    orientations: ["landscape", "square"],
    bg: color(W),
    objects: () => [
      img(0.68, 0.06, 0.27, 0.76),
      img(0.365, 0.06, 0.27, 0.76),
      img(0.05, 0.06, 0.27, 0.76),
      txt(0.1, 0.86, 0.8, 0.08, { fontFamily: "Assistant", fontSize: 0.038, letterSpacing: 3 }),
    ],
  }),
  define({
    number: 34, name: "תמונות אופקיות", category: "צורות ומרקמים", styles: ["minimal", "classic"],
    orientations: ["portrait", "square"],
    bg: color("#f7f4ef"),
    objects: () => [
      img(0.08, 0.04, 0.84, 0.2),
      img(0.08, 0.26, 0.84, 0.2),
      img(0.08, 0.48, 0.84, 0.2),
      img(0.08, 0.7, 0.84, 0.2),
      txt(0.1, 0.915, 0.8, 0.06, { fontFamily: "Assistant", fontSize: 0.032, letterSpacing: 3 }),
    ],
  }),
  define({
    number: 35, name: "מסגרת סרט צילום", category: "צורות ומרקמים", styles: ["creative"],
    bg: { type: "texture", texture: "paper", color: "#f4f1ea", ink: "#6b6258" },
    objects: () => [
      txt(0.1, 0.08, 0.8, 0.1, { fontFamily: "Secular One", fontSize: 0.06 }),
      shp("sprockets", 0, 0.28, 1, 0.42, { fill: "#1b1a19", stroke: "#f4f1ea", strokeWidth: 0 }),
      img(0.765, 0.335, 0.215, 0.31),
      img(0.525, 0.335, 0.215, 0.31),
      img(0.285, 0.335, 0.215, 0.31),
      img(0.045, 0.335, 0.215, 0.31),
      txt(0.15, 0.78, 0.7, 0.07, { fontFamily: "Assistant", fontSize: 0.032, letterSpacing: 3, color: "#555" }),
    ],
  }),
  define({
    number: 36, name: "מסגרת נייר קרוע", category: "צורות ומרקמים", styles: ["creative"],
    bg: { type: "texture", texture: "kraft", color: "#d8c3a0", ink: "#5a4430" },
    objects: () => [
      img(0.07, 0.06, 0.86, 0.44, { shape: "torn", matte: { color: "#fbf8f2", pad: 0.02, bottom: 0.02 }, shadow: true }),
      img(0.5, 0.52, 0.43, 0.38, { shape: "torn", matte: { color: "#fbf8f2", pad: 0.018, bottom: 0.018 }, shadow: true, rotation: 2 }),
      img(0.07, 0.52, 0.4, 0.28, { shape: "torn", matte: { color: "#fbf8f2", pad: 0.018, bottom: 0.018 }, shadow: true, rotation: -2 }),
      txt(0.07, 0.83, 0.4, 0.1, { fontFamily: "Amatic SC", fontSize: 0.08, fontStyle: "bold", color: "#3b2c1e" }),
    ],
  }),

  // ======================= 37–40 עיצובים מיוחדים =======================
  define({
    number: 37, name: "קולאז׳ מעוגל", category: "עיצובים מיוחדים", styles: ["creative", "colorful", "minimal"],
    bg: color("#f2ede6"),
    objects: () => [
      img(0.5, 0.05, 0.45, 0.5, { radius: 0.05 }),
      img(0.05, 0.05, 0.42, 0.28, { radius: 0.05 }),
      img(0.05, 0.36, 0.42, 0.36, { radius: 0.05 }),
      img(0.5, 0.58, 0.45, 0.37, { radius: 0.05 }),
      img(0.05, 0.75, 0.42, 0.2, { radius: 0.05 }),
    ],
  }),
  define({
    number: 38, name: "תמונות בגלים", category: "עיצובים מיוחדים", styles: ["creative", "colorful"],
    bg: color("#eef3f5"),
    objects: () => [
      img(0, 0.03, 1, 0.3, { shape: "wave" }),
      img(0, 0.34, 1, 0.3, { shape: "wave" }),
      img(0, 0.65, 1, 0.22, { shape: "wave" }),
      shp("wave-band", 0, 0.86, 1, 0.14, { fill: "#7d9bb5", stroke: "transparent", strokeWidth: 0 }),
      txt(0.1, 0.9, 0.8, 0.07, { fontFamily: "Rubik", fontSize: 0.04, color: W }),
    ],
  }),
  define({
    number: 39, name: "עיצוב גיאומטרי", category: "עיצובים מיוחדים", styles: ["creative", "colorful"],
    bg: color("#f6f3ee"),
    objects: () => [
      img(0.27, 0.05, 0.46, 0.3, { shape: "hexagon", stroke: W, strokeWidth: 0.008 }),
      img(0.04, 0.35, 0.46, 0.3, { shape: "hexagon", stroke: W, strokeWidth: 0.008 }),
      img(0.5, 0.35, 0.46, 0.3, { shape: "hexagon", stroke: W, strokeWidth: 0.008 }),
      img(0.27, 0.65, 0.46, 0.3, { shape: "hexagon", stroke: W, strokeWidth: 0.008 }),
      shp("diamond", 0.08, 0.12, 0.08, 0.08, { fill: "#c9a24a", stroke: "transparent", strokeWidth: 0 }),
      shp("diamond", 0.84, 0.8, 0.08, 0.08, { fill: "#6b7c6a", stroke: "transparent", strokeWidth: 0 }),
      txt(0.74, 0.12, 0.22, 0.1, { fontFamily: "Secular One", fontSize: 0.04 }),
    ],
  }),
  define({
    number: 40, name: "עיצוב חופשי", category: "עיצובים מיוחדים", styles: ["creative", "festive", "colorful"],
    bg: color("#fff8ef"),
    objects: () => [
      shp("dots", 0, 0, 1, 1, { fill: "#e8b4a0", stroke: "transparent", strokeWidth: 0, opacity: 0.6 }),
      img(0.45, 0.05, 0.5, 0.36, { shape: "blob" }),
      img(0.06, 0.08, 0.34, 0.26, { shape: "circle", stroke: W, strokeWidth: 0.01 }),
      img(0.06, 0.4, 0.4, 0.3, { radius: 0.03, rotation: -4, stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.52, 0.45, 0.42, 0.26, { shape: "ellipse" }),
      img(0.1, 0.75, 0.3, 0.2, { radius: 0.02, rotation: 3, stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.6, 0.74, 0.3, 0.22, { shape: "arch" }),
      shp("heart", 0.45, 0.8, 0.08, 0.08, { fill: "#c96f53", stroke: "transparent", strokeWidth: 0 }),
      txt(0.38, 0.88, 0.24, 0.08, { fontFamily: "Amatic SC", fontSize: 0.06, fontStyle: "bold" }),
    ],
  }),

  // ======================= 41–56 הרבה תמונות =======================
  define({
    number: 41, name: "12 תמונות", category: "הרבה תמונות", styles: ["classic", "minimal"],
    orientations: ["portrait", "square"],
    bg: color(CREAM),
    objects: () => grid(3, 4, { x: 0.05, y: 0.05, w: 0.9, h: 0.9 }, 0.014),
  }),
  define({
    number: 42, name: "12 תמונות לרוחב", category: "הרבה תמונות", styles: ["classic", "minimal"],
    orientations: ["landscape", "square"],
    bg: color(CREAM),
    objects: () => grid(4, 3, { x: 0.05, y: 0.05, w: 0.9, h: 0.9 }, 0.014),
  }),
  define({
    number: 43, name: "16 תמונות", category: "הרבה תמונות", styles: ["classic", "minimal"],
    bg: color(W),
    objects: () => grid(4, 4, { x: 0.04, y: 0.04, w: 0.92, h: 0.92 }, 0.012),
  }),
  define({
    number: 44, name: "20 תמונות", category: "הרבה תמונות", styles: ["classic", "minimal"],
    orientations: ["portrait", "square"],
    bg: color(W),
    objects: () => grid(4, 5, { x: 0.04, y: 0.04, w: 0.92, h: 0.92 }, 0.01),
  }),
  define({
    number: 45, name: "20 תמונות לרוחב", category: "הרבה תמונות", styles: ["classic", "minimal"],
    orientations: ["landscape", "square"],
    bg: color(W),
    objects: () => grid(5, 4, { x: 0.04, y: 0.04, w: 0.92, h: 0.92 }, 0.01),
  }),
  define({
    number: 46, name: "25 תמונות", category: "הרבה תמונות", styles: ["minimal"],
    bg: color(W),
    objects: () => grid(5, 5, { x: 0.035, y: 0.035, w: 0.93, h: 0.93 }, 0.008),
  }),
  define({
    number: 47, name: "30 תמונות", category: "הרבה תמונות", styles: ["minimal"],
    orientations: ["portrait", "square"],
    bg: color(W),
    objects: () => grid(5, 6, { x: 0.035, y: 0.035, w: 0.93, h: 0.93 }, 0.007),
  }),
  define({
    number: 48, name: "30 תמונות לרוחב", category: "הרבה תמונות", styles: ["minimal"],
    orientations: ["landscape", "square"],
    bg: color(W),
    objects: () => grid(6, 5, { x: 0.035, y: 0.035, w: 0.93, h: 0.93 }, 0.007),
  }),
  define({
    number: 49, name: "תמונה ראשית ו-12 קטנות", category: "הרבה תמונות", styles: ["classic", "elegant"],
    bg: color("#f6f1e8"),
    objects: () => {
      // 4×4 grid; the centre 2×2 block becomes one large photo
      const cells = grid(4, 4, { x: 0.05, y: 0.05, w: 0.9, h: 0.9 }, 0.014, { stroke: W, strokeWidth: 0.004 });
      const centre = [5, 6, 9, 10];
      const a = cells[6], b = cells[9]; // RTL order: [6] is top-left of the block, [9] bottom-right
      return [
        ...cells.filter((_, i) => !centre.includes(i)),
        img(a.x, a.y, b.x + b.w - a.x, b.y + b.h - a.y, { stroke: W, strokeWidth: 0.008, shadow: true }),
      ];
    },
  }),
  define({
    number: 50, name: "קיר פולארויד", category: "הרבה תמונות", styles: ["creative", "festive"],
    bg: { type: "texture", texture: "kraft", color: "#cdb38f", ink: "#5a4430" },
    objects: () =>
      grid(4, 3, { x: 0.05, y: 0.05, w: 0.9, h: 0.88 }, 0.035).map((c, i) => ({
        ...c,
        rotation: [-4, 3, -2, 5, 2, -5, 4, -3, -2, 3, -4, 2][i],
        matte: { color: W, pad: 0.01, bottom: 0.035 },
        shadow: true,
      })),
  }),
  define({
    number: 51, name: "פסיפס 10", category: "הרבה תמונות", styles: ["creative", "classic"],
    bg: color(W),
    objects: () => [
      ...grid(2, 1, { x: 0.04, y: 0.04, w: 0.92, h: 0.4 }, 0.012),
      ...grid(4, 2, { x: 0.04, y: 0.452, w: 0.92, h: 0.508 }, 0.012),
    ],
  }),
  define({
    number: 52, name: "פסיפס 14", category: "הרבה תמונות", styles: ["creative", "colorful"],
    bg: color(W),
    objects: () => [
      ...grid(3, 1, { x: 0.035, y: 0.035, w: 0.93, h: 0.3 }, 0.01),
      ...grid(4, 2, { x: 0.035, y: 0.345, w: 0.93, h: 0.4 }, 0.01),
      ...grid(3, 1, { x: 0.035, y: 0.755, w: 0.93, h: 0.21 }, 0.01),
    ],
  }),
  define({
    number: 53, name: "סרט צילום 15", category: "הרבה תמונות", styles: ["creative"],
    orientations: ["landscape", "square"],
    bg: color("#1d1b19"),
    objects: () => [
      ...grid(5, 3, { x: 0.05, y: 0.06, w: 0.9, h: 0.78 }, 0.012),
      txt(0.2, 0.87, 0.6, 0.08, { fontFamily: "Assistant", fontSize: 0.034, letterSpacing: 3, color: "#e9dfcf" }),
    ],
  }),
  define({
    number: 54, name: "כותרת ו-20 תמונות", category: "הרבה תמונות", styles: ["classic", "festive"],
    orientations: ["portrait", "square"],
    bg: color(CREAM),
    objects: () => [
      txt(0.1, 0.025, 0.8, 0.08, { fontSize: 0.05, fontStyle: "bold" }),
      shp("divider", 0.35, 0.105, 0.3, 0.02, { stroke: GOLD }),
      ...grid(4, 5, { x: 0.05, y: 0.14, w: 0.9, h: 0.82 }, 0.01),
    ],
  }),
  define({
    number: 55, name: "24 תמונות", category: "הרבה תמונות", styles: ["minimal", "classic"],
    orientations: ["portrait", "square"],
    bg: color(W),
    objects: () => grid(4, 6, { x: 0.04, y: 0.035, w: 0.92, h: 0.93 }, 0.008),
  }),
  define({
    number: 56, name: "24 תמונות לרוחב", category: "הרבה תמונות", styles: ["minimal", "classic"],
    orientations: ["landscape", "square"],
    bg: color(W),
    objects: () => grid(6, 4, { x: 0.035, y: 0.04, w: 0.93, h: 0.92 }, 0.008),
  }),
  // 57 onward: contemporary clean layouts (see modern.ts)
  ...MODERN_TEMPLATES,
];

export const TEMPLATE_BY_ID = new Map(TEMPLATES.map((t) => [t.id, t]));
