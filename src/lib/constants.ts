import type { Orientation, StyleTag } from "./types";

export const PAGE_PRESETS = [
  { id: "20x20", label: "20×20 ס״מ", w: 20, h: 20 },
  { id: "30x30", label: "30×30 ס״מ", w: 30, h: 30 },
  { id: "20x30", label: "20×30 ס״מ", w: 20, h: 30 },
  { id: "25x35", label: "25×35 ס״מ", w: 25, h: 35 },
  { id: "30x40", label: "30×40 ס״מ", w: 30, h: 40 },
  { id: "a4", label: "A4 · 21×29.7 ס״מ", w: 21, h: 29.7 },
  { id: "a3", label: "A3 · 29.7×42 ס״מ", w: 29.7, h: 42 },
  { id: "15x20", label: "15×20 ס״מ", w: 15, h: 20 },
  { id: "40x20", label: "40×20 ס״מ (פתוח)", w: 40, h: 20 },
  { id: "50x25", label: "50×25 ס״מ (פתוח)", w: 50, h: 25 },
  { id: "60x30", label: "60×30 ס״מ (פתוח)", w: 60, h: 30 },
  { id: "60x40", label: "60×40 ס״מ (פתוח)", w: 60, h: 40 },
] as const;

export const STYLE_OPTIONS: { id: StyleTag; label: string }[] = [
  { id: "classic", label: "קלאסי" },
  { id: "elegant", label: "אלגנטי" },
  { id: "minimal", label: "מינימליסטי" },
  { id: "creative", label: "יצירתי" },
  { id: "colorful", label: "צבעוני" },
  { id: "festive", label: "חגיגי" },
];

export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const ACCEPTED_LABEL = "JPG, PNG, WEBP";
export const MAX_FILE_MB = 30;
export const MAX_FILES = 80;
export const PREVIEW_MAX_PX = 1600;

export const SUGGESTIONS_PER_ROUND = 6;
export const DEFAULT_TEXT = "דוגמא";

/** below this effective DPI we warn that the photo may print blurry */
export const MIN_PRINT_DPI = 150;

export function orientationOf(w: number, h: number): Orientation {
  const r = w / h;
  if (Math.abs(r - 1) < 0.04) return "square";
  return r > 1 ? "landscape" : "portrait";
}

export type FontInfo = { family: string; label: string; group: string };

/** Every font the editor offers (all self-hosted in src/app/fonts.ts), in display groups. */
export const FONTS: FontInfo[] = [
  // עברית · סנס
  { family: "Heebo", label: "חיבו", group: "עברית · סנס" },
  { family: "Assistant", label: "אסיסטנט", group: "עברית · סנס" },
  { family: "Rubik", label: "רוביק", group: "עברית · סנס" },
  { family: "Open Sans", label: "אופן סנס", group: "עברית · סנס" },
  { family: "Noto Sans Hebrew", label: "נוטו סנס", group: "עברית · סנס" },
  { family: "IBM Plex Sans Hebrew", label: "IBM פלקס", group: "עברית · סנס" },
  { family: "Alef", label: "אלף", group: "עברית · סנס" },
  { family: "Arimo", label: "ארימו", group: "עברית · סנס" },
  { family: "Varela Round", label: "ורלה עגול", group: "עברית · סנס" },
  { family: "Fredoka", label: "פרדוקה", group: "עברית · סנס" },
  { family: "Miriam Libre", label: "מרים", group: "עברית · סנס" },
  { family: "Secular One", label: "סקולר", group: "עברית · סנס" },
  { family: "Karantina", label: "קרנטינה", group: "עברית · סנס" },
  // עברית · סריף
  { family: "Frank Ruhl Libre", label: "פרנק רוהל", group: "עברית · סריף" },
  { family: "David Libre", label: "דוד", group: "עברית · סריף" },
  { family: "Noto Serif Hebrew", label: "נוטו סריף", group: "עברית · סריף" },
  { family: "Tinos", label: "טינוס", group: "עברית · סריף" },
  { family: "Bona Nova", label: "בונה נובה", group: "עברית · סריף" },
  { family: "Bellefair", label: "בלפייר", group: "עברית · סריף" },
  { family: "Suez One", label: "סואץ", group: "עברית · סריף" },
  { family: "Noto Rashi Hebrew", label: "כתב רש\"י", group: "עברית · סריף" },
  { family: "Cousine", label: "קוזין (מכונת כתיבה)", group: "עברית · סריף" },
  // עברית · כתב יד ומעוצב
  { family: "Amatic SC", label: "אמטיק (כתב יד)", group: "עברית · כתב יד ומעוצב" },
  { family: "Playpen Sans Hebrew", label: "פלייפן (כתב יד)", group: "עברית · כתב יד ומעוצב" },
  { family: "Solitreo", label: "סוליטראו (כתב רהוט)", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik Bubbles", label: "רוביק בועות", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik Doodle Shadow", label: "רוביק שרבוט", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik Scribble", label: "רוביק קשקוש", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik Marker Hatch", label: "רוביק טוש", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik Spray Paint", label: "רוביק ספריי", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik Wet Paint", label: "רוביק צבע רטוב", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik Dirt", label: "רוביק מחוספס", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik Puddles", label: "רוביק שלוליות", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik Moonrocks", label: "רוביק סלעי ירח", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik Vinyl", label: "רוביק ויניל", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik Gemstones", label: "רוביק אבני חן", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik Glitch", label: "רוביק גליץ'", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik 80s Fade", label: "רוביק שנות ה-80", group: "עברית · כתב יד ומעוצב" },
  { family: "Rubik Beastly", label: "רוביק פרוע", group: "עברית · כתב יד ומעוצב" },
  // English · Sans
  { family: "Montserrat", label: "Montserrat", group: "English · Sans" },
  { family: "Poppins", label: "Poppins", group: "English · Sans" },
  { family: "Raleway", label: "Raleway", group: "English · Sans" },
  { family: "Lato", label: "Lato", group: "English · Sans" },
  { family: "Roboto", label: "Roboto", group: "English · Sans" },
  { family: "Inter", label: "Inter", group: "English · Sans" },
  { family: "Nunito", label: "Nunito", group: "English · Sans" },
  { family: "Quicksand", label: "Quicksand", group: "English · Sans" },
  { family: "Josefin Sans", label: "Josefin Sans", group: "English · Sans" },
  { family: "Comfortaa", label: "Comfortaa", group: "English · Sans" },
  { family: "Oswald", label: "Oswald", group: "English · Sans" },
  { family: "Bebas Neue", label: "Bebas Neue", group: "English · Sans" },
  { family: "Righteous", label: "Righteous", group: "English · Sans" },
  // English · Serif
  { family: "Playfair Display", label: "Playfair Display", group: "English · Serif" },
  { family: "Lora", label: "Lora", group: "English · Serif" },
  { family: "Merriweather", label: "Merriweather", group: "English · Serif" },
  { family: "Cormorant Garamond", label: "Cormorant Garamond", group: "English · Serif" },
  { family: "Cormorant", label: "Cormorant", group: "English · Serif" },
  { family: "EB Garamond", label: "EB Garamond", group: "English · Serif" },
  { family: "Libre Baskerville", label: "Libre Baskerville", group: "English · Serif" },
  { family: "DM Serif Display", label: "DM Serif Display", group: "English · Serif" },
  { family: "Abril Fatface", label: "Abril Fatface", group: "English · Serif" },
  { family: "Cinzel", label: "Cinzel", group: "English · Serif" },
  { family: "Marcellus", label: "Marcellus", group: "English · Serif" },
  { family: "Italiana", label: "Italiana", group: "English · Serif" },
  { family: "Courier Prime", label: "Courier Prime", group: "English · Serif" },
  { family: "Special Elite", label: "Special Elite", group: "English · Serif" },
  // English · Script
  { family: "Great Vibes", label: "Great Vibes", group: "English · Script" },
  { family: "Dancing Script", label: "Dancing Script", group: "English · Script" },
  { family: "Parisienne", label: "Parisienne", group: "English · Script" },
  { family: "Allura", label: "Allura", group: "English · Script" },
  { family: "Alex Brush", label: "Alex Brush", group: "English · Script" },
  { family: "Pinyon Script", label: "Pinyon Script", group: "English · Script" },
  { family: "Tangerine", label: "Tangerine", group: "English · Script" },
  { family: "Sacramento", label: "Sacramento", group: "English · Script" },
  { family: "Satisfy", label: "Satisfy", group: "English · Script" },
  { family: "Pacifico", label: "Pacifico", group: "English · Script" },
  { family: "Lobster", label: "Lobster", group: "English · Script" },
  { family: "Kaushan Script", label: "Kaushan Script", group: "English · Script" },
  { family: "Cookie", label: "Cookie", group: "English · Script" },
  { family: "Yellowtail", label: "Yellowtail", group: "English · Script" },
  { family: "Caveat", label: "Caveat", group: "English · Script" },
  { family: "Shadows Into Light", label: "Shadows Into Light", group: "English · Script" },
  { family: "Indie Flower", label: "Indie Flower", group: "English · Script" },
  { family: "Permanent Marker", label: "Permanent Marker", group: "English · Script" },
  { family: "Homemade Apple", label: "Homemade Apple", group: "English · Script" },
  { family: "La Belle Aurore", label: "La Belle Aurore", group: "English · Script" },
];

export const FONT_GROUPS = [...new Set(FONTS.map((f) => f.group))];

export const SWATCHES = [
  "#ffffff", "#faf6ef", "#f3ebe0", "#e9dfcf", "#d9c7ab", "#b08d57",
  "#c9a24a", "#8a6a3b", "#2f2a25", "#111111", "#6b7c6a", "#9bb1a0",
  "#3f5a4c", "#7d9bb5", "#2e4a66", "#c96f53", "#a43f3f", "#e8b4a0",
  "#f2d7b6", "#d6e3e8", "#e4e9d8", "#5b4b6b",
];

/** Isolates a left-to-right fragment (e.g. "30×20") inside Hebrew text. */
export const ltr = (s: string | number) => `\u2066${s}\u2069`;
export const dims = (w: number, h: number) => ltr(`${w}×${h}`);
