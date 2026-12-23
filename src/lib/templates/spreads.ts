import { define, img, shp, txt } from "./dsl";
import type { Background, EditorObject, ImageObject, StyleTag, Template, TextObject } from "../types";

// ---------------------------------------------------------------------------
// Whole-page ("open album") templates: each one is laid over BOTH sheets of an
// open album page – the fold runs down the middle (x = 240).
// Coordinates are written in a 480 × 186 design space (the proportions of the
// reference sheets) and converted to page fractions; sizes in px of that space.
// Ideas 13–62 of the "עוד 50 רעיונות" sheets, and layouts after sample albums.
// ---------------------------------------------------------------------------

const SW = 480;
const SH = 186;
/** px of the design space → unit (fraction of the shorter side = height) */
const u = (px: number) => px / SH;

const W = "#ffffff";
const CREAM = "#f4f1ec";
const PAPER = "#fbfaf8";
const NAVY = "#252b45";
const BURG = "#3d151b";
const SAGE = "#6f7d68";
const PURPLE = "#7f6190";
const ROSE = "#a87b76";
const TAN = "#d9c8ad";
const BROWN = "#5c4838";
const CHAR = "#2b2b2b";
const TEAL = "#2d4f4d";
const STEEL = "#7d97b3";
const GREY = "#7a7068";

const SCRIPT = "Great Vibes";
const SERIF = "Frank Ruhl Libre";
const SANS = "Assistant";

type ImgOpts = Partial<ImageObject>;
type TxtOpts = Partial<TextObject>;

const I = (x: number, y: number, w: number, h: number, o: ImgOpts = {}) => img(x / SW, y / SH, w / SW, h / SH, o);
const T = (x: number, y: number, w: number, h: number, text: string, o: TxtOpts = {}) =>
  txt(x / SW, y / SH, w / SW, h / SH, { text, fontFamily: SERIF, color: W, ...o, fontSize: u(o.fontSize ?? 14) });
const B = (x: number, y: number, w: number, h: number, fill: string) =>
  shp("rect", x / SW, y / SH, w / SW, h / SH, { fill, stroke: "transparent", strokeWidth: 0 });
/** outline only */
const O = (x: number, y: number, w: number, h: number, stroke: string, width = 1) =>
  shp("rect", x / SW, y / SH, w / SW, h / SH, { fill: "transparent", stroke, strokeWidth: u(width) });
const C = (x: number, y: number, d: number, fill: string, stroke = "transparent", width = 0) =>
  shp("circle", x / SW, y / SH, d / SW, d / SH, { fill, stroke, strokeWidth: u(width) });

/** script title (sizes in px) */
const script = (x: number, y: number, w: number, h: number, text: string, size: number, color = W, o: TxtOpts = {}) =>
  T(x, y, w, h, text, { fontFamily: SCRIPT, fontSize: size, color, lineHeight: 1, ...o });
/** small spaced caption */
const cap = (x: number, y: number, w: number, h: number, text: string, color = GREY, size = 7, o: TxtOpts = {}) =>
  T(x, y, w, h, text, { fontFamily: SANS, fontSize: size, color, letterSpacing: 2, ...o });

const thin: ImgOpts = { stroke: W, strokeWidth: u(1.5) };
const framed: ImgOpts = { stroke: W, strokeWidth: u(3), shadow: true };
const soft: ImgOpts = { shadow: true };
const LEFT = (o: ImgOpts = {}) => I(0, 0, 240, 186, o);
const RIGHT = (o: ImgOpts = {}) => I(240, 0, 240, 186, o);

const color = (c: string): Background => ({ type: "color", color: c });

function S(
  n: number,
  name: string,
  category: string,
  styles: StyleTag[],
  bg: string | Background,
  objects: () => EditorObject[],
  priority = 30,
): Template {
  return define({
    number: 100 + n,
    name,
    category,
    styles,
    orientations: ["landscape"],
    spread: true,
    priority,
    bg: typeof bg === "string" ? color(bg) : bg,
    objects,
  });
}

const COLOR = "פריסה מלאה · בלוקי צבע";
const FRAMES = "פריסה מלאה · מסגרות";
const BANDS = "פריסה מלאה · פסים וכותרות";
const ROUND = "פריסה מלאה · עיגולים וקשתות";
const SAMPLE = "פריסה מלאה · השראה מאלבומים";

export const SPREAD_TEMPLATES: Template[] = [
  // ============================ חלק א׳ (13–37) ============================
  S(13, "סגול Sweet Dreams", COLOR, ["colorful", "creative"], PURPLE, () => [
    I(16, 24, 98, 120, thin),
    I(126, 24, 98, 120, thin),
    script(110, 146, 125, 30, "Sweet Dreams", 21),
    I(256, 16, 208, 154, thin),
  ]),
  S(14, "חותמת עגולה", ROUND, ["elegant", "minimal"], CREAM, () => [
    LEFT(),
    I(300, 20, 120, 120, { shape: "circle", stroke: "#e2dbd2", strokeWidth: u(1.5), shadow: true }),
    T(270, 148, 180, 22, "ברוך הבא לעולם", { color: BURG, fontSize: 12 }),
  ]),
  S(15, "פס תחתון", BANDS, ["minimal", "elegant"], NAVY, () => [
    I(0, 0, 480, 133),
    B(0, 133, 480, 53, NAVY),
    T(140, 140, 200, 26, "הרגעים הקטנים", { fontSize: 15 }),
    B(222, 171, 36, 0.8, "#c9c3d6"),
  ]),
  S(16, "כותרת ענקית", COLOR, ["elegant", "festive"], BURG, () => [
    script(20, 40, 200, 80, "Baby", 64),
    B(95, 124, 50, 0.8, "#d8c0c0"),
    cap(40, 130, 160, 18, "הפרק הראשון", "#e9dada", 7),
    RIGHT(),
  ]),
  S(17, "מסגרת כפולה", FRAMES, ["elegant", "classic"], CREAM, () => [
    O(13, 13, 214, 160, "#cfc5b8", 1),
    I(26, 26, 187, 134, soft),
    I(266, 16, 187, 126, soft),
    cap(280, 148, 160, 20, "שם · תאריך"),
  ]),
  S(18, "שלוש נקודות", COLOR, ["minimal", "elegant"], SAGE, () => [
    I(26, 19, 187, 127, framed),
    T(90, 152, 60, 20, "•••", { fontFamily: SANS, fontSize: 14, letterSpacing: 2 }),
    RIGHT(),
  ]),
  S(19, "פולארויד", FRAMES, ["creative", "festive"], TAN, () => [
    I(53, 15, 134, 156, { matte: { color: W, pad: u(8), bottom: u(30) }, shadow: true }),
    T(60, 145, 120, 22, "היום הראשון", { color: "#3b2c1e", fontSize: 13, fontFamily: "Amatic SC", fontStyle: "bold" }),
    I(293, 15, 134, 156, { matte: { color: W, pad: u(8), bottom: u(30) }, shadow: true }),
    script(300, 145, 120, 24, "Hello World", 15, "#3b2c1e"),
  ]),
  S(20, "קו אנכי וטקסט", FRAMES, ["minimal", "elegant"], "#f9f7f3", () => [
    I(16, 16, 146, 155, soft),
    B(175, 27, 0.8, 135, "#9b928a"),
    T(180, 70, 56, 44, "חלומות\nפז", { color: "#3f3a36", fontSize: 12, lineHeight: 1.3 }),
    RIGHT(),
  ]),
  S(21, "שלושה עיגולים", ROUND, ["colorful", "creative"], ROSE, () => [
    LEFT(),
    I(259, 46, 60, 60, { shape: "circle", ...framed, strokeWidth: u(1.5) }),
    I(329, 46, 60, 60, { shape: "circle", ...framed, strokeWidth: u(1.5) }),
    I(399, 46, 60, 60, { shape: "circle", ...framed, strokeWidth: u(1.5) }),
    script(280, 116, 160, 32, "Little Miracle", 20),
  ]),
  S(22, "בלוק צבע חוצה", COLOR, ["elegant", "festive"], CREAM, () => [
    B(187, 20, 106, 146, BURG),
    I(27, 40, 173, 105, framed),
    I(280, 40, 173, 105, framed),
    T(200, 78, 80, 26, "אהבה", { fontSize: 15 }),
  ]),
  S(23, "כרטיס כותרת", BANDS, ["classic", "elegant"], NAVY, () => [
    B(40, 40, 159, 106, W),
    T(45, 60, 149, 30, "ספר התינוק", { color: NAVY, fontSize: 17 }),
    cap(60, 98, 119, 16, "פרק ראשון", "#6a6f86", 7),
    RIGHT(),
  ]),
  S(24, "רצועת כיתוב", COLOR, ["colorful", "elegant"], PURPLE, () => [
    I(0, 0, 166, 186),
    script(168, 62, 70, 60, "Sweet\nLove", 17, W, { lineHeight: 1.1 }),
    I(256, 16, 99, 154, thin),
    I(364, 16, 100, 154, thin),
  ]),
  S(25, "שוליים רחבים", FRAMES, ["minimal", "classic"], PAPER, () => [
    I(47, 27, 146, 120, soft),
    I(287, 27, 146, 120, soft),
    cap(140, 158, 200, 18, "רגע אחד · אלף מילים"),
  ]),
  S(26, "ארבעה בשורה", BANDS, ["elegant", "minimal"], CHAR, () => [
    I(16, 34, 99, 86),
    I(124, 34, 99, 86),
    I(256, 34, 99, 86),
    I(364, 34, 100, 86),
    script(150, 128, 180, 38, "Sweet Dreams", 26),
  ]),
  S(27, "מילה ברקע", FRAMES, ["minimal", "elegant"], CREAM, () => [
    I(53, 16, 133, 106, soft),
    T(20, 126, 200, 44, "LOVE", { fontFamily: "Cormorant Garamond", fontSize: 36, color: "#c9b8a0", letterSpacing: 2 }),
    RIGHT(),
  ]),
  S(28, "מסגרת קו", FRAMES, ["elegant", "festive"], BURG, () => [
    LEFT(),
    O(256, 16, 208, 154, "#c9a8a8", 0.8),
    I(267, 27, 186, 98),
    T(300, 134, 120, 26, "יום מיוחד", { fontSize: 15 }),
  ]),
  S(29, "מדורג", COLOR, ["creative", "minimal"], SAGE, () => [
    I(21, 27, 98, 71, framed),
    I(74, 62, 98, 73, framed),
    I(127, 99, 99, 73, framed),
    script(135, 18, 100, 30, "Little Steps", 15),
    RIGHT(),
  ]),
  S(30, "עמוד ציטוט", BANDS, ["elegant", "classic"], CREAM, () => [
    T(20, 46, 200, 34, "״כל רגע הוא מתנה״", { color: BURG, fontSize: 15 }),
    B(105, 106, 30, 0.8, "#b8aca0"),
    cap(70, 112, 100, 16, "המשפחה", GREY, 6),
    I(256, 16, 208, 154, soft),
  ]),
  S(31, "אחת ושתיים + כותרת", BANDS, ["classic", "elegant"], NAVY, () => [
    I(16, 16, 208, 72),
    I(16, 97, 100, 72),
    I(125, 97, 99, 72),
    I(256, 16, 208, 120),
    T(280, 142, 160, 26, "הבית הראשון", { fontSize: 15 }),
  ]),
  S(32, "עיגול וקו", ROUND, ["elegant", "creative"], BROWN, () => [
    LEFT(),
    I(306, 16, 108, 108, { shape: "circle", stroke: W, strokeWidth: u(2), shadow: true }),
    script(290, 126, 140, 32, "Baby Boy", 21),
    B(335, 166, 50, 0.8, "#d7c9bb"),
  ]),
  S(33, "פס צבע עליון", BANDS, ["classic", "minimal"], PAPER, () => [
    B(0, 0, 480, 26, TAN),
    cap(180, 4, 120, 18, "חודש ראשון", "#5a4430", 7),
    I(16, 40, 207, 130),
    I(256, 40, 99, 130),
    I(364, 40, 99, 130),
  ]),
  S(34, "צרה וגבוהה", COLOR, ["creative", "colorful"], ROSE, () => [
    T(12, 70, 70, 40, "בוקר\nטוב", { fontSize: 12, lineHeight: 1.25 }),
    I(87, 14, 67, 159, thin),
    cap(160, 80, 70, 20, "06:30", W, 8, { letterSpacing: 1 }),
    RIGHT(),
  ]),
  S(35, "חלון קשת", ROUND, ["elegant", "minimal"], CREAM, () => [
    LEFT(),
    I(266, 17, 101, 153, { shape: "arch", shadow: true }),
    script(372, 64, 96, 60, "Sweet\nHome", 19, BROWN, { lineHeight: 1.05 }),
  ]),
  S(36, "שתיים חופפות", COLOR, ["creative", "colorful"], PURPLE, () => [
    I(20, 17, 133, 98, framed),
    I(87, 70, 133, 99, framed),
    script(16, 126, 70, 40, "Us", 26),
    RIGHT(),
  ]),
  S(37, "תווית על התפר", BANDS, ["festive", "classic"], W, () => [
    LEFT(),
    RIGHT(),
    B(227, 0, 26, 186, NAVY),
    B(187, 73, 106, 39, W),
    T(190, 76, 100, 33, "מזל טוב", { color: NAVY, fontSize: 14 }),
  ]),

  // ============================ חלק ב׳ (38–62) ============================
  S(38, "פינות מסגרת", FRAMES, ["elegant", "classic"], CREAM, () => [
    B(20, 20, 24, 0.9, "#6b2a30"),
    B(20, 20, 0.9, 24, "#6b2a30"),
    B(196, 165, 24, 0.9, "#6b2a30"),
    B(219, 142, 0.9, 24, "#6b2a30"),
    I(40, 37, 160, 100, soft),
    T(60, 142, 120, 20, "הבית שלנו", { color: "#3f3a36", fontSize: 10 }),
    I(256, 16, 208, 154, soft),
  ]),
  S(39, "פנורמה עם פס", BANDS, ["colorful", "creative"], "#8a6d95", () => [
    I(0, 0, 480, 131),
    B(0, 131, 480, 55, "#8a6d95"),
    script(140, 136, 200, 44, "Sweet Dreams", 26),
  ]),
  S(40, "מספר", BANDS, ["minimal", "elegant"], CHAR, () => [
    I(16, 16, 207, 120),
    I(256, 16, 207, 120),
    T(16, 142, 50, 28, "01", { fontFamily: "Playfair Display", fontSize: 18, align: "left" }),
    cap(140, 146, 83, 20, "הלידה", "#cfc9c2", 7, { align: "right" }),
    T(256, 142, 50, 28, "02", { fontFamily: "Playfair Display", fontSize: 18, align: "left" }),
    cap(380, 146, 83, 20, "הבית", "#cfc9c2", 7, { align: "right" }),
  ]),
  S(41, "מרכז בהיר", COLOR, ["elegant", "festive"], BURG, () => [
    B(107, 20, 266, 146, CREAM),
    I(121, 33, 113, 120, soft),
    I(247, 33, 113, 120, soft),
    T(20, 70, 80, 44, "אחי\nהקטן", { fontSize: 11, lineHeight: 1.3 }),
    cap(385, 80, 80, 24, "2026", W, 10, { letterSpacing: 1 }),
  ]),
  S(42, "שלוש אנכיות", COLOR, ["minimal", "creative"], SAGE, () => [
    script(40, 48, 160, 60, "Grow", 44),
    cap(40, 108, 160, 18, "כל יום קצת יותר", "#e8ece4", 7),
    I(256, 16, 64, 154, thin),
    I(328, 16, 64, 154, thin),
    I(400, 16, 64, 154, thin),
  ]),
  S(43, "ריבועים מרכזיים", FRAMES, ["minimal", "classic"], PAPER, () => [
    I(53, 19, 133, 134, soft),
    I(293, 19, 133, 134, soft),
    cap(50, 160, 140, 16, "· הידיים הקטנות ·", GREY, 6),
    cap(290, 160, 140, 16, "· הרגליים הקטנות ·", GREY, 6),
  ]),
  S(44, "עיגול על התפר", ROUND, ["classic", "minimal"], W, () => [
    LEFT(),
    RIGHT(),
    C(200, 53, 80, W),
    cap(205, 66, 70, 14, "חודש", GREY, 6),
    T(205, 80, 70, 34, "1", { fontFamily: "Playfair Display", color: BURG, fontSize: 24 }),
  ]),
  S(45, "רשת אסימטרית", COLOR, ["elegant", "creative"], NAVY, () => [
    I(16, 16, 133, 154),
    I(158, 16, 66, 154),
    I(256, 16, 208, 100),
    script(290, 120, 176, 34, "First Smile", 21, W, { align: "right" }),
    B(256, 162, 208, 0.8, "#8f93a8"),
  ]),
  S(46, "מסגרות לבנות", FRAMES, ["classic", "festive"], TAN, () => [
    I(26, 13, 187, 150, { matte: { color: W, pad: u(10), bottom: u(10) } }),
    I(266, 13, 187, 150, { matte: { color: W, pad: u(10), bottom: u(10) } }),
    cap(70, 166, 100, 16, "בבוקר", "#5a4430", 7),
    cap(310, 166, 100, 16, "בערב", "#5a4430", 7),
  ]),
  S(47, "אותיות בטור", COLOR, ["creative", "elegant"], PAPER, () => [
    B(0, 0, 240, 186, BROWN),
    T(10, 12, 30, 110, "S\nL\nE\nE\nP", { fontFamily: "Playfair Display", fontSize: 13, lineHeight: 1.45 }),
    I(47, 16, 177, 154),
    RIGHT(),
  ]),
  S(48, "קולאז׳ חופף", FRAMES, ["creative", "minimal"], CREAM, () => [
    LEFT(),
    I(266, 16, 121, 92, soft),
    I(333, 61, 120, 93, soft),
    script(262, 156, 90, 26, "Tiny Toes", 15, BROWN),
  ]),
  S(49, "כותרת בראש", BANDS, ["festive", "elegant"], BURG, () => [
    T(170, 6, 140, 30, "הברית", { fontSize: 17 }),
    B(213, 40, 54, 0.8, "#c9a8a8"),
    I(16, 53, 207, 116),
    I(256, 53, 99, 116),
    I(364, 53, 99, 116),
  ]),
  S(50, "מונוגרמה", BANDS, ["elegant", "classic"], CREAM, () => [
    C(94, 33, 52, "transparent", "#6b2a30", 0.9),
    T(94, 40, 52, 38, "א", { color: "#6b2a30", fontSize: 18 }),
    T(30, 96, 180, 28, "אלבום משפחתי", { color: "#6b2a30", fontSize: 16 }),
    cap(80, 126, 80, 14, "תשפ״ו", GREY, 6),
    I(256, 16, 208, 154, soft),
  ]),
  S(51, "פס צד", COLOR, ["colorful", "elegant"], TEAL, () => [
    I(0, 0, 201, 186),
    B(201, 0, 5, 186, TAN),
    I(256, 20, 208, 133),
    script(290, 154, 140, 28, "Little Explorer", 16),
  ]),
  S(52, "מדרגות", COLOR, ["creative", "minimal"], NAVY, () => [
    LEFT(),
    I(256, 16, 63, 63, framed),
    I(328, 62, 63, 63, framed),
    I(400, 107, 63, 63, framed),
    T(256, 132, 90, 36, "צעד\nאחר צעד", { fontFamily: SANS, fontSize: 9, align: "right", lineHeight: 1.3 }),
  ]),
  S(53, "מדבקת תאריך", FRAMES, ["minimal", "classic"], PAPER, () => [
    I(16, 16, 208, 120),
    T(40, 142, 160, 28, "הקיץ שלנו", { color: "#3f3a36", fontSize: 14 }),
    I(256, 16, 208, 154),
    B(373, 130, 91, 26, W),
    cap(373, 133, 91, 20, "2026", "#3f3a36", 7, { letterSpacing: 1 }),
  ]),
  S(54, "עיגול גדול", ROUND, ["colorful", "creative"], STEEL, () => [
    I(47, 20, 146, 146, { shape: "circle", stroke: "#f1f1f1", strokeWidth: u(3), shadow: true }),
    I(256, 16, 99, 154, framed),
    I(364, 16, 99, 154, framed),
  ]),
  S(55, "דף פתיחה", BANDS, ["elegant", "festive"], PAPER, () => [
    B(0, 0, 240, 186, NAVY),
    script(20, 34, 200, 60, "Welcome", 40),
    T(60, 94, 120, 26, "ברוך הבא", { fontSize: 15 }),
    B(90, 126, 60, 0.8, "#8f93a8"),
    cap(50, 134, 140, 16, "שם · תאריך לידה", "#cfd2e0", 6),
    I(256, 16, 208, 154, soft),
  ]),
  S(56, "צמודות לתפר", COLOR, ["colorful", "elegant"], ROSE, () => [
    I(134, 27, 106, 132, thin),
    I(240, 27, 106, 132, thin),
    script(30, 60, 80, 60, "Two\nof Us", 19, W, { lineHeight: 1.05 }),
    T(372, 76, 80, 30, "יחד", { fontSize: 17 }),
  ]),
  S(57, "צל צבעוני", FRAMES, ["creative", "elegant"], CREAM, () => [
    B(37, 35, 173, 119, TAN),
    I(26, 24, 173, 119),
    cap(100, 158, 110, 16, "הבוקר הראשון", GREY, 7, { align: "right" }),
    RIGHT(),
  ]),
  S(58, "חלון כיתוב", COLOR, ["elegant", "creative"], W, () => [
    LEFT(),
    RIGHT(),
    B(300, 27, 153, 133, "#3a3e57"),
    script(310, 40, 133, 80, "Sweet\nDreams", 25, W, { lineHeight: 1.05 }),
    cap(320, 126, 113, 18, "חלומות פז", "#dcdde6", 7),
  ]),
  S(59, "שלוש על שמנת", BANDS, ["elegant", "minimal"], PAPER, () => [
    I(16, 16, 64, 154),
    I(88, 16, 64, 154),
    I(160, 16, 64, 154),
    B(240, 0, 240, 186, CREAM),
    T(280, 50, 160, 40, "רגעים", { color: BURG, fontSize: 24, fontStyle: "bold" }),
    B(333, 95, 54, 0.9, BURG),
    script(290, 100, 140, 34, "Moments", 18, BURG),
  ]),
  S(60, "חותמת תאריך", ROUND, ["elegant", "festive"], BURG, () => [
    LEFT(),
    I(273, 20, 180, 126),
    C(207, 118, 52, BURG, W, 1),
    cap(207, 135, 52, 18, "12.26", W, 6, { letterSpacing: 0 }),
  ]),
  S(61, "שורת כיתוב עליונה", BANDS, ["minimal", "elegant"], CHAR, () => [
    cap(140, 6, 200, 20, "· SWEET DREAMS ·", "#bdb8b2", 6, { fontFamily: "Montserrat", letterSpacing: 6 }),
    I(16, 32, 207, 137),
    I(256, 32, 207, 137),
  ]),
  S(62, "סיום", COLOR, ["elegant", "minimal"], PAPER, () => [
    I(16, 16, 208, 153, soft),
    B(240, 0, 240, 186, SAGE),
    I(314, 16, 92, 65, framed),
    script(280, 86, 160, 40, "The End", 28),
    cap(280, 130, 160, 18, "ולהתראות באלבום הבא", "#eef0ea", 7),
  ]),

  // ======================= השראה מאלבומים לדוגמה =======================
  S(201, "ימי ים", SAMPLE, ["colorful", "creative"], W, () => [
    B(8, 34, 34, 136, "#1f3450"),
    I(22, 18, 192, 142),
    B(22, 168, 218, 1.4, "#c8202f"),
    I(252, 12, 92, 150),
    B(440, 34, 32, 136, "#1f3450"),
    I(352, 18, 104, 142),
    B(252, 168, 220, 1.4, "#c8202f"),
  ], 28),
  S(202, "פס אדום ועמודה", SAMPLE, ["colorful", "festive"], W, () => [
    B(0, 150, 480, 36, "#b52025"),
    I(0, 0, 292, 150),
    B(0, 132, 292, 0.9, W),
    B(298, 0, 1, 186, "#b52025"),
    I(306, 14, 108, 162),
    B(421, 0, 1, 186, "#b52025"),
  ], 28),
  S(203, "בורדו ומסגרת דקה", SAMPLE, ["elegant", "minimal"], BURG, () => [
    LEFT(),
    I(256, 14, 210, 158, { stroke: "#f3e9e9", strokeWidth: u(1.2) }),
  ], 28),
  S(204, "בלוק בורדו ותמונה מוקטנת", SAMPLE, ["elegant", "classic"], BURG, () => [
    I(0, 0, 330, 186),
    B(330, 0, 150, 186, BURG),
    B(316, 0, 1.2, 186, "#f3e9e9"),
    I(322, 22, 140, 140, { stroke: "#5a2a30", strokeWidth: u(1.2), shadow: true }),
  ], 28),
  S(205, "סגול ושלוש תמונות", SAMPLE, ["colorful", "elegant"], { type: "gradient", from: "#b08ec0", to: "#7b5a8a", angle: 20 }, () => [
    I(20, 40, 130, 84, thin),
    I(160, 40, 130, 84, thin),
    script(170, 128, 120, 30, "Sweet Dreams", 16),
    I(310, 10, 156, 166, thin),
  ], 28),
  S(206, "פיצול לרצועות", SAMPLE, ["creative", "elegant"], "#262a40", () => [
    I(60, 25, 20, 136, { stroke: "#e9e6f2", strokeWidth: u(1) }),
    I(86, 25, 66, 136, { stroke: "#e9e6f2", strokeWidth: u(1) }),
    I(158, 25, 20, 136, { stroke: "#e9e6f2", strokeWidth: u(1) }),
    RIGHT(),
  ], 28),
  S(207, "בלוק חרדל", SAMPLE, ["colorful", "festive"], W, () => [
    I(0, 0, 280, 186),
    B(270, 0, 210, 186, "#d9a53a"),
    I(286, 18, 180, 150),
  ], 28),
  S(208, "שמנת ופס", SAMPLE, ["classic", "elegant"], "#fde9b9", () => [
    LEFT(),
    B(240, 148, 240, 8, "#b89c76"),
    B(240, 160, 240, 2, W),
    I(254, 16, 212, 126),
  ], 28),
  S(209, "קווים אדומים ושלוש תמונות", SAMPLE, ["minimal", "festive"], W, () => [
    I(0, 0, 200, 186),
    I(208, 22, 84, 142),
    B(298, 0, 1, 186, "#b52025"),
    I(306, 14, 108, 162),
    B(421, 0, 1, 186, "#b52025"),
    B(306, 182, 108, 0.8, "#b52025"),
  ], 28),
];
