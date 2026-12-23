import { color, define, grid, img, shp, txt } from "./dsl";
import type { EdgeEffect, Template } from "../types";

// ---------------------------------------------------------------------------
// Contemporary, clean album layouts (57 onward), after what photo-book makers
// offer today: generous white space and wide margins, gallery-style single
// photos, full-bleed "hero" pages, asymmetric editorial layouts, small detail
// grids, bento-style rounded collages, arches, muted earth / sage colour
// blocks, and photos whose edges end in paint-brush strokes.
// ---------------------------------------------------------------------------

const W = "#ffffff";
const INK = "#2f2a25";
const GREY = "#6b6258";
const SAND = "#efe7dc";
const STONE = "#ece9e4";
const SAGE = "#dfe5d6";
const SAGE_DK = "#9bb1a0";
const TERRA = "#c96f53";
const BLUSH = "#f4e8e2";
const CHAR = "#1f1e1c";
const GOLD = "#b08d57";

const brush = (seed: number, size = 0.18, sides: EdgeEffect["sides"] = "all"): EdgeEffect => ({ kind: "brush", size, sides, seed });
const caption = (x: number, y: number, w: number, h: number, more: Parameters<typeof txt>[4] = {}) =>
  txt(x, y, w, h, { fontFamily: "Assistant", fontSize: 0.028, letterSpacing: 4, color: GREY, ...more });

export const MODERN_TEMPLATES: Template[] = [
  // ======================= נקי ומודרני =======================
  define({
    number: 57, name: "גלריה לבנה", category: "נקי ומודרני", styles: ["minimal", "elegant"],
    bg: color(W),
    objects: () => [
      img(0.16, 0.13, 0.68, 0.6),
      caption(0.16, 0.78, 0.68, 0.05),
    ],
  }),
  define({
    number: 58, name: "תמונה מלאה", category: "נקי ומודרני", styles: ["minimal", "creative"],
    bg: color(W),
    objects: () => [
      img(0, 0, 1, 1),
      txt(0.56, 0.88, 0.38, 0.06, { fontFamily: "Assistant", fontSize: 0.028, letterSpacing: 3, color: INK, background: "rgba(255,255,255,0.88)" }),
    ],
  }),
  define({
    number: 59, name: "זוג עם שוליים רחבים", category: "נקי ומודרני", styles: ["minimal", "elegant"],
    bg: color(W),
    objects: () => [
      img(0.52, 0.24, 0.4, 0.44),
      img(0.08, 0.24, 0.4, 0.44),
      caption(0.2, 0.74, 0.6, 0.05),
    ],
  }),
  define({
    number: 60, name: "תמונה וצמד בצד", category: "נקי ומודרני", styles: ["minimal", "classic"],
    bg: color(W),
    objects: () => [
      img(0.37, 0.06, 0.57, 0.88),
      img(0.06, 0.06, 0.27, 0.42),
      img(0.06, 0.52, 0.27, 0.42),
    ],
  }),
  define({
    number: 61, name: "טריפטיך", category: "נקי ומודרני", styles: ["minimal", "elegant"],
    bg: color("#f7f5f1"),
    objects: () => [
      txt(0.1, 0.08, 0.8, 0.08, { fontFamily: "Bellefair", fontSize: 0.055, color: INK }),
      ...grid(3, 1, { x: 0.07, y: 0.2, w: 0.86, h: 0.56 }, 0.018),
      caption(0.15, 0.81, 0.7, 0.05),
    ],
  }),
  define({
    number: 62, name: "תמונה ראשית וארבע", category: "נקי ומודרני", styles: ["classic", "minimal"],
    bg: color(W),
    objects: () => [
      img(0.06, 0.06, 0.88, 0.55),
      ...grid(4, 1, { x: 0.06, y: 0.635, w: 0.88, h: 0.21 }, 0.016),
      caption(0.15, 0.88, 0.7, 0.05),
    ],
  }),
  define({
    number: 63, name: "סקנדינבי", category: "נקי ומודרני", styles: ["minimal", "elegant"],
    bg: color(STONE),
    objects: () => [
      img(0.12, 0.1, 0.76, 0.52, { radius: 0.006 }),
      txt(0.12, 0.67, 0.76, 0.08, { fontFamily: "Heebo", fontSize: 0.05, fontStyle: "bold", color: INK, align: "right" }),
      shp("line", 0.76, 0.76, 0.12, 0.01, { stroke: INK, strokeWidth: 0.002 }),
      txt(0.12, 0.79, 0.76, 0.12, { fontFamily: "Heebo", fontSize: 0.026, color: GREY, align: "right", lineHeight: 1.6 }),
    ],
  }),

  // ======================= מגזיני =======================
  define({
    number: 64, name: "אסימטרי מגזיני", category: "מגזיני", styles: ["elegant", "creative"],
    bg: color(W),
    objects: () => [
      img(0.38, 0.07, 0.56, 0.64),
      txt(0.06, 0.1, 0.28, 0.16, { fontFamily: "Frank Ruhl Libre", fontSize: 0.06, fontStyle: "bold", align: "right", color: INK }),
      shp("line", 0.26, 0.28, 0.08, 0.01, { stroke: INK, strokeWidth: 0.002 }),
      img(0.06, 0.44, 0.28, 0.27),
      txt(0.06, 0.77, 0.88, 0.14, { fontFamily: "Assistant", fontSize: 0.027, align: "right", color: "#444", lineHeight: 1.6 }),
    ],
  }),
  define({
    number: 65, name: "כותרת ענקית", category: "מגזיני", styles: ["creative", "elegant"],
    bg: color(W),
    objects: () => [
      txt(0.06, 0.05, 0.88, 0.17, { fontFamily: "Frank Ruhl Libre", fontSize: 0.13, fontStyle: "bold", color: CHAR, align: "right" }),
      caption(0.06, 0.22, 0.88, 0.05, { align: "right" }),
      img(0, 0.3, 1, 0.7),
    ],
  }),
  define({
    number: 66, name: "פרק ומספר", category: "מגזיני", styles: ["elegant", "minimal"],
    bg: color(SAND),
    objects: () => [
      txt(0.06, 0.05, 0.3, 0.16, { text: "01", fontFamily: "Playfair Display", fontSize: 0.14, color: "#cdb89a", align: "right" }),
      txt(0.06, 0.21, 0.3, 0.08, { fontFamily: "Frank Ruhl Libre", fontSize: 0.045, fontStyle: "bold", align: "right", color: INK }),
      txt(0.06, 0.3, 0.3, 0.2, { fontFamily: "Assistant", fontSize: 0.025, align: "right", color: GREY, lineHeight: 1.6 }),
      img(0.42, 0.06, 0.52, 0.88),
      img(0.06, 0.58, 0.3, 0.36),
    ],
  }),
  define({
    number: 67, name: "ציטוט ותמונה", category: "מגזיני", styles: ["elegant", "classic"],
    bg: color(W),
    objects: () => [
      img(0, 0, 1, 0.6),
      shp("line", 0.46, 0.66, 0.08, 0.01, { stroke: GOLD, strokeWidth: 0.0025 }),
      txt(0.12, 0.69, 0.76, 0.16, { text: "״רגעים קטנים, זיכרונות גדולים״", fontFamily: "Frank Ruhl Libre", fontSize: 0.05, color: INK, lineHeight: 1.4 }),
      caption(0.2, 0.87, 0.6, 0.05),
    ],
  }),
  define({
    number: 68, name: "רצועה פנורמית", category: "מגזיני", styles: ["minimal", "creative"],
    bg: color(W),
    objects: () => [
      txt(0.1, 0.12, 0.8, 0.1, { fontFamily: "Bellefair", fontSize: 0.07, color: INK }),
      caption(0.2, 0.22, 0.6, 0.05),
      img(0, 0.32, 1, 0.4),
      txt(0.15, 0.77, 0.7, 0.1, { fontFamily: "Assistant", fontSize: 0.026, color: GREY, lineHeight: 1.6 }),
    ],
  }),

  // ======================= קשתות וצבעי אדמה =======================
  define({
    number: 69, name: "קשת מודרנית", category: "קשתות וצבעי אדמה", styles: ["elegant", "minimal"],
    bg: color(SAND),
    objects: () => [
      img(0.2, 0.08, 0.6, 0.66, { shape: "arch" }),
      txt(0.15, 0.78, 0.7, 0.08, { fontFamily: "Bellefair", fontSize: 0.06, color: INK }),
      caption(0.2, 0.87, 0.6, 0.05),
    ],
  }),
  define({
    number: 70, name: "שתי קשתות", category: "קשתות וצבעי אדמה", styles: ["elegant", "creative"],
    bg: color(SAGE),
    objects: () => [
      img(0.52, 0.16, 0.4, 0.56, { shape: "arch" }),
      img(0.08, 0.16, 0.4, 0.56, { shape: "arch" }),
      txt(0.15, 0.78, 0.7, 0.08, { fontFamily: "Frank Ruhl Libre", fontSize: 0.05, color: "#3f5a4c" }),
    ],
  }),
  define({
    number: 71, name: "שלוש קשתות", category: "קשתות וצבעי אדמה", styles: ["elegant", "colorful"],
    bg: color(BLUSH),
    objects: () => [
      txt(0.1, 0.08, 0.8, 0.09, { fontFamily: "Bellefair", fontSize: 0.06, color: "#7a4a3a" }),
      ...grid(3, 1, { x: 0.07, y: 0.24, w: 0.86, h: 0.5 }, 0.03, { shape: "arch" }),
      caption(0.2, 0.8, 0.6, 0.05, { color: "#7a4a3a" }),
    ],
  }),
  define({
    number: 72, name: "בלוק טרקוטה", category: "קשתות וצבעי אדמה", styles: ["colorful", "creative"],
    bg: color(SAND),
    objects: () => [
      shp("rect", 0, 0, 0.42, 1, { fill: TERRA, stroke: "transparent", strokeWidth: 0 }),
      img(0.2, 0.12, 0.7, 0.6),
      txt(0.04, 0.78, 0.34, 0.1, { fontFamily: "Frank Ruhl Libre", fontSize: 0.05, fontStyle: "bold", color: W }),
      caption(0.46, 0.78, 0.44, 0.05, { color: "#7a4a3a" }),
    ],
  }),
  define({
    number: 73, name: "בלוק מרווה", category: "קשתות וצבעי אדמה", styles: ["colorful", "minimal"],
    bg: color("#f6f4ef"),
    objects: () => [
      shp("rect", 0, 0.6, 1, 0.4, { fill: SAGE_DK, stroke: "transparent", strokeWidth: 0 }),
      img(0.52, 0.1, 0.4, 0.6),
      img(0.08, 0.2, 0.4, 0.6),
      txt(0.1, 0.85, 0.8, 0.08, { fontFamily: "Bellefair", fontSize: 0.055, color: W }),
    ],
  }),
  define({
    number: 74, name: "עיגול בגווני אדמה", category: "קשתות וצבעי אדמה", styles: ["elegant", "colorful"],
    bg: color("#e9ddd0"),
    objects: () => [
      shp("circle", 0.12, 0.08, 0.76, 0.6, { fill: "#d9c3ad", stroke: "transparent", strokeWidth: 0 }),
      img(0.22, 0.14, 0.56, 0.48, { shape: "circle" }),
      txt(0.15, 0.73, 0.7, 0.08, { fontFamily: "Frank Ruhl Libre", fontSize: 0.05, color: "#5a4430" }),
      caption(0.2, 0.82, 0.6, 0.05, { color: "#7a6a55" }),
    ],
  }),

  // ======================= בנטו =======================
  define({
    number: 75, name: "בנטו 5", category: "בנטו", styles: ["creative", "minimal"],
    bg: color(W),
    objects: () => [
      img(0.515, 0.05, 0.435, 0.54, { radius: 0.025 }),
      img(0.05, 0.05, 0.435, 0.3, { radius: 0.025 }),
      img(0.05, 0.38, 0.435, 0.21, { radius: 0.025 }),
      img(0.515, 0.62, 0.435, 0.33, { radius: 0.025 }),
      img(0.05, 0.62, 0.435, 0.33, { radius: 0.025 }),
    ],
  }),
  define({
    number: 76, name: "בנטו 6 עם כותרת", category: "בנטו", styles: ["creative", "colorful"],
    bg: color(STONE),
    objects: () => [
      img(0.37, 0.05, 0.58, 0.4, { radius: 0.02 }),
      txt(0.05, 0.05, 0.29, 0.4, { fontFamily: "Heebo", fontSize: 0.055, fontStyle: "bold", color: INK, background: W }),
      img(0.68, 0.48, 0.27, 0.22, { radius: 0.02 }),
      img(0.37, 0.48, 0.28, 0.22, { radius: 0.02 }),
      img(0.05, 0.48, 0.29, 0.47, { radius: 0.02 }),
      img(0.68, 0.73, 0.27, 0.22, { radius: 0.02 }),
      img(0.37, 0.73, 0.28, 0.22, { radius: 0.02 }),
    ],
  }),
  define({
    number: 77, name: "בנטו 4", category: "בנטו", styles: ["minimal", "creative"],
    bg: color("#f7f5f1"),
    objects: () => [
      img(0.37, 0.05, 0.58, 0.58, { radius: 0.03 }),
      img(0.05, 0.05, 0.29, 0.58, { radius: 0.03 }),
      img(0.53, 0.66, 0.42, 0.29, { radius: 0.03 }),
      img(0.05, 0.66, 0.45, 0.29, { radius: 0.03 }),
    ],
  }),
  define({
    number: 78, name: "פרטים קטנים", category: "בנטו", styles: ["minimal", "classic"],
    bg: color(W),
    objects: () => [
      txt(0.15, 0.06, 0.7, 0.08, { fontFamily: "Bellefair", fontSize: 0.055, color: INK }),
      ...grid(3, 3, { x: 0.15, y: 0.17, w: 0.7, h: 0.66 }, 0.014),
      caption(0.2, 0.87, 0.6, 0.05),
    ],
  }),

  // ======================= מריחות מכחול =======================
  define({
    number: 79, name: "מריחת מכחול", category: "מריחות מכחול", styles: ["creative", "elegant"],
    bg: color("#fbf8f3"),
    objects: () => [
      img(0.05, 0.05, 0.9, 0.7, { edge: brush(11, 0.2) }),
      txt(0.1, 0.77, 0.8, 0.12, { fontFamily: "Playpen Sans Hebrew", fontSize: 0.06, color: INK }),
      caption(0.2, 0.89, 0.6, 0.05),
    ],
  }),
  define({
    number: 80, name: "שתי מריחות", category: "מריחות מכחול", styles: ["creative"],
    bg: color(W),
    objects: () => [
      img(0.04, 0.03, 0.92, 0.46, { edge: brush(23, 0.2, "x") }),
      img(0.04, 0.47, 0.92, 0.46, { edge: brush(57, 0.2, "x") }),
      caption(0.2, 0.93, 0.6, 0.05),
    ],
  }),
  define({
    number: 81, name: "מכחול וקולאז׳", category: "מריחות מכחול", styles: ["creative", "festive"],
    bg: color(SAND),
    objects: () => [
      img(0.04, 0.04, 0.92, 0.62, { edge: brush(31, 0.22) }),
      img(0.52, 0.6, 0.38, 0.3, { stroke: W, strokeWidth: 0.012, shadow: true, rotation: 3 }),
      img(0.1, 0.62, 0.34, 0.26, { stroke: W, strokeWidth: 0.012, shadow: true, rotation: -3 }),
      txt(0.2, 0.9, 0.6, 0.08, { fontFamily: "Amatic SC", fontSize: 0.065, fontStyle: "bold", color: INK }),
    ],
  }),
  define({
    number: 82, name: "דהייה רכה", category: "מריחות מכחול", styles: ["elegant", "minimal"],
    bg: color(W),
    objects: () => [
      img(0, 0, 1, 0.78, { edge: { kind: "fade", size: 0.3, sides: "y", seed: 1 } }),
      txt(0.1, 0.76, 0.8, 0.1, { fontFamily: "Frank Ruhl Libre", fontSize: 0.06, color: INK }),
      caption(0.2, 0.87, 0.6, 0.05),
    ],
  }),
  define({
    number: 83, name: "רצועות מכחול", category: "מריחות מכחול", styles: ["creative", "colorful"],
    bg: color("#fbf8f3"),
    objects: () => [
      img(0.03, 0.04, 0.94, 0.3, { edge: brush(5, 0.28, "x") }),
      img(0.03, 0.35, 0.94, 0.3, { edge: brush(19, 0.28, "x") }),
      img(0.03, 0.66, 0.94, 0.26, { edge: brush(42, 0.28, "x") }),
      caption(0.2, 0.93, 0.6, 0.05),
    ],
  }),
  define({
    number: 84, name: "מכחול יבש", category: "מריחות מכחול", styles: ["creative", "festive"],
    bg: { type: "texture", texture: "kraft", color: "#d8c3a0", ink: "#5a4430" },
    objects: () => [
      img(0.06, 0.06, 0.88, 0.66, { edge: { kind: "dry", size: 0.2, sides: "all", seed: 77 } }),
      txt(0.1, 0.76, 0.8, 0.12, { fontFamily: "Amatic SC", fontSize: 0.085, fontStyle: "bold", color: "#3b2c1e" }),
    ],
  }),
  define({
    number: 85, name: "זוג מריחות בצבע", category: "מריחות מכחול", styles: ["creative", "colorful"],
    bg: color(SAGE),
    objects: () => [
      img(0.48, 0.08, 0.48, 0.62, { edge: brush(8, 0.22) }),
      img(0.04, 0.3, 0.48, 0.62, { edge: brush(64, 0.22) }),
      txt(0.52, 0.76, 0.42, 0.12, { fontFamily: "Playpen Sans Hebrew", fontSize: 0.05, color: "#3f5a4c" }),
    ],
  }),

  // ======================= עוד נקיים =======================
  define({
    number: 86, name: "שישייה נקייה", category: "נקי ומודרני", styles: ["minimal", "classic"],
    orientations: ["portrait", "square"],
    bg: color(W),
    objects: () => [
      ...grid(2, 3, { x: 0.1, y: 0.07, w: 0.8, h: 0.76 }, 0.02),
      caption(0.2, 0.87, 0.6, 0.05),
    ],
  }),
  define({
    number: 87, name: "מסגרת קו דק", category: "נקי ומודרני", styles: ["elegant", "classic"],
    bg: color("#fbf9f5"),
    objects: () => [
      shp("rect", 0.04, 0.04, 0.92, 0.92, { stroke: GOLD, strokeWidth: 0.0015 }),
      img(0.14, 0.12, 0.72, 0.56),
      txt(0.15, 0.72, 0.7, 0.08, { fontFamily: "Bellefair", fontSize: 0.06, color: "#7a5c2e" }),
      caption(0.2, 0.81, 0.6, 0.05, { color: "#7a5c2e" }),
    ],
  }),
  define({
    number: 88, name: "פולארויד מודרני", category: "נקי ומודרני", styles: ["creative", "minimal"],
    bg: color(SAGE),
    objects: () => [
      img(0.15, 0.1, 0.7, 0.72, { matte: { color: W, pad: 0.03, bottom: 0.12 }, shadow: true }),
      txt(0.2, 0.71, 0.6, 0.09, { fontFamily: "Playpen Sans Hebrew", fontSize: 0.045, color: INK }),
    ],
  }),
  define({
    number: 89, name: "קולאז׳ מדורג", category: "נקי ומודרני", styles: ["creative", "classic"],
    bg: color("#f5f2ec"),
    objects: () => [
      img(0.4, 0.06, 0.54, 0.38, { stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.06, 0.3, 0.5, 0.34, { stroke: W, strokeWidth: 0.01, shadow: true }),
      img(0.32, 0.58, 0.6, 0.34, { stroke: W, strokeWidth: 0.01, shadow: true }),
      txt(0.04, 0.74, 0.26, 0.12, { fontFamily: "Frank Ruhl Libre", fontSize: 0.045, color: INK }),
    ],
  }),
  define({
    number: 90, name: "גלריה כהה", category: "נקי ומודרני", styles: ["elegant", "minimal"],
    bg: color(CHAR),
    objects: () => [
      ...grid(2, 2, { x: 0.1, y: 0.1, w: 0.8, h: 0.68 }, 0.04),
      txt(0.15, 0.83, 0.7, 0.07, { fontFamily: "Bellefair", fontSize: 0.05, color: "#e9dfcf" }),
    ],
  }),
];
