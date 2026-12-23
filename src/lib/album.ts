// Album = a cover plus double-page spreads. Each spread is ONE design that is
// twice as wide as a page; the middle is the fold/cut line. Spreads are built
// by composing two single-page templates side by side (RTL: odd page on the right).
import { adaptBackground, backgroundLightness } from "./colors";
import { countRange, eligibleTemplates, fillTemplate, scoreTemplate, seeded } from "./engine";
import { img, shp, txt } from "./templates/dsl";
import type { EditorObject, ImageObject, PageDesign, PageSettings, StoredImage, Template, TextObject } from "./types";

export const PAGE_COUNT_OPTIONS = [1, 2, 4, 6, 8, 10, 12, 16, 20, 24, 30, 40];

export const isAlbum = (page: PageSettings) => (page.pageCount ?? 1) >= 2;

/**
 * Physical size of the editable canvas. For new projects the chosen size IS the
 * open album page (two sheets with the fold in the middle); older albums stored
 * the size of one sheet, so their spread is twice as wide.
 */
export function canvasPage(page: PageSettings): PageSettings {
  return isAlbum(page) && !page.spread ? { ...page, widthCm: page.widthCm * 2 } : page;
}

/** One sheet (half of the open page) of an album; the page itself otherwise. */
export function sheetPage(page: PageSettings): PageSettings {
  const c = canvasPage(page);
  return isAlbum(page) ? { ...c, widthCm: c.widthCm / 2 } : c;
}

export const spreadCount = (page: PageSettings) => 1 + Math.ceil((page.pageCount ?? 0) / 2);

export function spreadLabel(i: number) {
  return i === 0 ? "כריכה" : `עמודים ${2 * i - 1} - ${2 * i}`;
}

/**
 * Place a single-page design into one half of a spread.
 * Sizes that are measured in "units" (shorter side) are rescaled so they keep
 * their physical size on the wider canvas.
 */
export function toHalf(d: PageDesign, side: "right" | "left", page: PageSettings): EditorObject[] {
  const c = canvasPage(page);
  const f = Math.min(c.widthCm / 2, c.heightCm) / Math.min(c.widthCm, c.heightCm);
  const off = side === "right" ? 0.5 : 0;
  return d.objects.map((o) => {
    const base = { ...o, id: `${o.id}${side[0]}`, x: off + o.x * 0.5, w: o.w * 0.5 };
    if (o.type === "image")
      return {
        ...base,
        radius: o.radius * f,
        strokeWidth: o.strokeWidth * f,
        innerStroke: o.innerStroke && { ...o.innerStroke, width: o.innerStroke.width * f, gap: o.innerStroke.gap * f },
        matte: o.matte && { ...o.matte, pad: o.matte.pad * f, bottom: o.matte.bottom * f },
      } as EditorObject;
    if (o.type === "text") return { ...base, fontSize: o.fontSize * f, letterSpacing: o.letterSpacing * f } as EditorObject;
    return { ...base, strokeWidth: o.strokeWidth * f, radius: (o.radius ?? 0) * f } as EditorObject;
  });
}

/** Replace whatever sits on one half of a spread with a single-page design. */
export function replaceHalf(spread: PageDesign, pageDesign: PageDesign, side: "right" | "left", page: PageSettings): PageDesign {
  const keep = spread.objects.filter((o) => (o.x + o.w / 2 >= 0.5) !== (side === "right"));
  return { ...spread, objects: [...keep, ...toHalf(pageDesign, side, page)] };
}

function compose(right: PageDesign, left: PageDesign, page: PageSettings): PageDesign {
  return adaptBackground({ background: right.background, objects: [...toHalf(left, "left", page), ...toHalf(right, "right", page)] });
}

// ---------------------------------------------------------------- covers
interface CoverInk {
  dark: boolean;
  /** title colour on the page background */
  ink: string;
  /** small text colour on the page background */
  sub: string;
  font: string;
  year: string;
}
type CoverLayout = { name: string; front: (photo: string | null, c: CoverInk) => EditorObject[]; back?: (c: CoverInk) => EditorObject[] };

const photo = (x: number, y: number, w: number, h: number, id: string | null, o: Partial<ImageObject> = {}) =>
  img(x, y, w, h, { imageId: id, crop: { zoom: 1, fx: 0.5, fy: 0.45 }, ...o });
const title = (x: number, y: number, w: number, h: number, color: string, font: string, size = 0.07, o: Partial<TextObject> = {}) =>
  txt(x, y, w, h, { text: "האלבום שלנו", fontSize: size, fontStyle: "bold", fontFamily: font, color, ...o });
const yearText = (x: number, y: number, w: number, h: number, c: CoverInk, color = c.sub, o: Partial<TextObject> = {}) =>
  txt(x, y, w, h, { text: c.year, fontFamily: "Assistant", fontSize: 0.03, letterSpacing: 4, color, ...o });
const line = (x: number, y: number, w: number, color: string) => shp("rect", x, y, w, 0.003, { fill: color, stroke: "transparent", strokeWidth: 0 });
const backMark = (c: CoverInk) => [yearText(0.3, 0.88, 0.4, 0.05, c, c.sub, { fontSize: 0.025 })];

/** Front-cover designs (the front is the left sheet of the open cover). */
const COVERS: CoverLayout[] = [
  {
    name: "מסגרת קלאסית",
    front: (id, c) => [
      photo(0.1, 0.1, 0.8, 0.62, id, { stroke: "#ffffff", strokeWidth: 0.01, shadow: true }),
      title(0.1, 0.77, 0.8, 0.1, c.ink, c.font),
      yearText(0.2, 0.87, 0.6, 0.05, c),
    ],
  },
  {
    name: "תמונה מלאה ופס כותרת",
    front: (id, c) => [
      photo(0, 0, 1, 1, id),
      shp("rect", 0, 0.7, 1, 0.18, { fill: "#1f1c19", stroke: "transparent", strokeWidth: 0, opacity: 0.72 }),
      title(0.08, 0.715, 0.84, 0.1, "#ffffff", c.font, 0.065),
      yearText(0.3, 0.815, 0.4, 0.05, c, "#e9dfcf"),
    ],
    back: backMark,
  },
  {
    name: "תמונה מלאה וכותרת במרכז",
    front: (id, c) => [
      photo(0, 0, 1, 1, id),
      shp("rect", 0, 0, 1, 1, { fill: "#000000", stroke: "transparent", strokeWidth: 0, opacity: 0.28 }),
      title(0.06, 0.4, 0.88, 0.13, "#ffffff", c.font, 0.1),
      line(0.4, 0.55, 0.2, "#ffffff"),
      yearText(0.3, 0.57, 0.4, 0.05, c, "#ffffff"),
    ],
  },
  {
    name: "עיגול",
    front: (id, c) => [
      photo(0.18, 0.1, 0.64, 0.64, id, { shape: "circle", stroke: "#ffffff", strokeWidth: 0.012, shadow: true }),
      title(0.1, 0.78, 0.8, 0.1, c.ink, c.font),
      yearText(0.2, 0.88, 0.6, 0.05, c),
    ],
    back: backMark,
  },
  {
    name: "כותרת למעלה",
    front: (id, c) => [
      title(0.08, 0.07, 0.84, 0.1, c.ink, c.font, 0.075),
      yearText(0.3, 0.17, 0.4, 0.05, c),
      line(0.35, 0.235, 0.3, c.sub),
      photo(0.1, 0.28, 0.8, 0.62, id, { shadow: true }),
    ],
  },
  {
    name: "פולארויד",
    front: (id, c) => [
      photo(0.16, 0.1, 0.68, 0.6, id, { rotation: -4, shadow: true, matte: { color: "#ffffff", pad: 0.025, bottom: 0.09 } }),
      title(0.08, 0.77, 0.84, 0.12, c.ink, "Karantina", 0.1),
      yearText(0.2, 0.89, 0.6, 0.05, c),
    ],
  },
  {
    name: "חצי תמונה",
    front: (id, c) => [
      photo(0.42, 0, 0.58, 1, id),
      title(0.03, 0.36, 0.37, 0.24, c.ink, c.font, 0.075, { text: "האלבום\nשלנו", lineHeight: 1.1 }),
      line(0.1, 0.62, 0.23, c.sub),
      yearText(0.03, 0.64, 0.37, 0.05, c),
    ],
    back: backMark,
  },
  {
    name: "מסגרת כפולה",
    front: (id, c) => [
      shp("rect", 0.04, 0.04, 0.92, 0.92, { fill: "transparent", stroke: c.sub, strokeWidth: 0.003 }),
      photo(0.14, 0.12, 0.72, 0.58, id, { stroke: "#ffffff", strokeWidth: 0.008, innerStroke: { color: c.sub, width: 0.002, gap: 0.012 } }),
      title(0.1, 0.75, 0.8, 0.1, c.ink, c.font),
      yearText(0.2, 0.85, 0.6, 0.05, c),
    ],
  },
  {
    name: "קשת",
    front: (id, c) => [
      photo(0.2, 0.08, 0.6, 0.66, id, { shape: "arch", shadow: true }),
      title(0.1, 0.78, 0.8, 0.1, c.ink, c.font),
      yearText(0.2, 0.88, 0.6, 0.05, c),
    ],
    back: backMark,
  },
  {
    name: "מינימלי",
    front: (id, c) => [
      photo(0.3, 0.16, 0.4, 0.4, id, { stroke: "#ffffff", strokeWidth: 0.008 }),
      title(0.06, 0.62, 0.88, 0.14, c.ink, c.font, 0.095),
      line(0.42, 0.78, 0.16, c.sub),
      yearText(0.2, 0.8, 0.6, 0.05, c),
    ],
  },
  {
    name: "רצועה",
    front: (id, c) => [
      photo(0, 0.16, 1, 0.52, id),
      title(0.08, 0.72, 0.84, 0.1, c.ink, c.font),
      yearText(0.2, 0.82, 0.6, 0.05, c),
      line(0.08, 0.1, 0.84, c.sub),
    ],
    back: backMark,
  },
  {
    name: "משיכת מכחול",
    front: (id, c) => [
      photo(0.08, 0.08, 0.84, 0.66, id, { edge: { kind: "brush", size: 0.12, sides: "all", seed: 7 } }),
      title(0.08, 0.76, 0.84, 0.12, c.ink, "Amatic SC", 0.1),
      yearText(0.2, 0.88, 0.6, 0.05, c),
    ],
  },
];
export const COVER_NAMES = COVERS.map((c) => c.name);

/** the title font of a template (its first text), so the cover matches the album */
function titleFont(t: Template) {
  const tx = t.build().objects.find((o): o is TextObject => o.type === "text");
  return tx?.fontFamily ?? "Frank Ruhl Libre";
}

/**
 * Several photos on the cover: the photo frame of the design is divided into a grid
 * (right to left, top to bottom) that fills exactly the same area, in the same style.
 */
function splitFrame(o: ImageObject, ids: string[], sheetAspect: number): ImageObject[] {
  const n = ids.length;
  const aspect = (o.w * sheetAspect) / o.h;
  const rows = Math.min(n, Math.max(1, Math.round(Math.sqrt(n / aspect))));
  const gapY = 0.014, gapX = gapY / sheetAspect;
  const h = (o.h - gapY * (rows - 1)) / rows;
  const out: ImageObject[] = [];
  for (let r = 0, i = 0; r < rows; r++) {
    const cols = Math.floor(n / rows) + (r >= rows - (n % rows) ? 1 : 0);
    const w = (o.w - gapX * (cols - 1)) / cols;
    for (let c = 0; c < cols; c++, i++) {
      const tile = photo(o.x + o.w - w - c * (w + gapX), o.y + r * (h + gapY), w, h, ids[i]);
      const k = Math.min(1, h / o.h);
      out.push({ ...o, id: tile.id, x: tile.x, y: tile.y, w, h, imageId: ids[i], matte: o.matte && { ...o.matte, pad: o.matte.pad * k, bottom: o.matte.bottom * k } });
    }
  }
  return out;
}

/** The open cover: back cover on the right, front cover on the left (RTL book laid flat). */
export function coverDesign(variant: number, photoIds: string[], bg: PageDesign["background"], page: PageSettings, font = "Frank Ruhl Libre"): PageDesign {
  const dark = backgroundLightness(bg) < 0.45;
  const c: CoverInk = { dark, ink: dark ? "#ffffff" : "#2f2a25", sub: dark ? "#e9dfcf" : "#6b6258", font, year: new Date().getFullYear().toString() };
  const layout = COVERS[((variant % COVERS.length) + COVERS.length) % COVERS.length];
  const front: PageDesign = { background: bg, objects: layout.front(photoIds[0] ?? null, c) };
  const sheet = sheetPage(page);
  if (photoIds.length > 1) front.objects = front.objects.flatMap((o): EditorObject[] => (o.type === "image" ? splitFrame(o, photoIds, sheet.widthCm / sheet.heightCm) : [o]));
  const back: PageDesign = { background: bg, objects: layout.back?.(c) ?? [] };
  return adaptBackground({ background: bg, objects: [...toHalf(back, "right", page), ...toHalf(front, "left", page)] });
}

/** the cover of the plan, in its own design (or the one the user picked) */
export function planCover(plan: AlbumPlan, page: PageSettings, variant = plan.coverVariant): PageDesign {
  return coverDesign(variant, plan.cover.map((i) => i.id), plan.chosen.build().background, page, titleFont(plan.chosen));
}

// ---------------------------------------------------------------- album plan
/** one open page: a whole-page template, or two one-sheet templates (right, left) */
export interface AlbumUnit {
  templates: Template[];
  photos: StoredImage[];
}

export interface AlbumPlan {
  chosen: Template;
  /** photos of the cover (usually one; none when there are too few photos) */
  cover: StoredImage[];
  units: AlbumUnit[];
  /** photos that did not fit into the album */
  unused: number;
  /** which cover design (index into the cover designs) */
  coverVariant: number;
}

export const unitCapacity = (u: AlbumUnit) => u.templates.reduce((n, t) => n + t.slotCount, 0);

const lightCache = new WeakMap<Template, boolean>();
const isLight = (t: Template) => {
  let v = lightCache.get(t);
  if (v === undefined) lightCache.set(t, (v = backgroundLightness(t.build().background) >= 0.45));
  return v;
};

const plain = (p: PageSettings): PageSettings => ({ ...p, pageCount: 1, desiredCount: null, countMin: null, countMax: null });

/**
 * Templates of one kind (whole open page or one sheet) that suit the album,
 * the ones most related to the chosen template first: same light / dark look,
 * same category and style, plus a little randomness for variety.
 */
function rankedPool(chosen: Template, images: StoredImage[], page: PageSettings, spread: boolean): Template[] {
  const target = plain(spread ? canvasPage(page) : sheetPage(page));
  const rand = seeded(chosen.number * 131 + images.length * 7 + 3);
  const light = isLight(chosen);
  return eligibleTemplates(target, 0, (t) => !!t.spread === spread)
    .map((t) => ({
      t,
      s:
        scoreTemplate(t, images, target, t.slotCount) +
        (isLight(t) === light ? 25 : 0) +
        (t.category === chosen.category ? 12 : 0) +
        (t.styles.some((x) => chosen.styles.includes(x)) ? 8 : 0) +
        rand() * 10,
    }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.t);
}

/**
 * "Layout signature": where the photo frames sit, rounded. Two templates with the
 * same signature look alike (e.g. one layout in two colours), so an album uses each
 * signature once where it can.
 */
const sigCache = new WeakMap<Template, string>();
export function layoutSig(t: Template): string {
  let v = sigCache.get(t);
  if (v === undefined) {
    v = designSig(t.build()) + (t.spread ? "|S" : "");
    sigCache.set(t, v);
  }
  return v;
}
export function designSig(d: PageDesign): string {
  const r = (n: number) => Math.round(n * 8);
  return d.objects
    .filter((o) => o.type === "image")
    .map((o) => [r(o.x), r(o.y), r(o.w), r(o.h)].join(","))
    .sort()
    .join("|");
}

/**
 * pick a template with `count` photos, as different as possible from what the album already has:
 * a new layout, from another set than the page before, never the same template twice.
 */
function pickTemplate(pool: Template[], count: number, used: Set<string>, prev?: Template, sigs?: Set<string>): Template | undefined {
  if (!pool.length) return undefined;
  const exact = pool.filter((t) => t.slotCount === count);
  const tiers: ((t: Template) => boolean)[] = [
    (t) => !used.has(t.id) && !sigs?.has(layoutSig(t)) && t.category !== prev?.category,
    (t) => !used.has(t.id) && !sigs?.has(layoutSig(t)),
    (t) => !used.has(t.id),
    (t) => t !== prev,
  ];
  for (const ok of tiers) {
    const t = exact.find(ok);
    if (t) return t;
  }
  const near = [...pool].sort(
    (a, b) =>
      Math.abs(a.slotCount - count) - Math.abs(b.slotCount - count) ||
      +used.has(a.id) - +used.has(b.id) ||
      +!!sigs?.has(layoutSig(a)) - +!!sigs?.has(layoutSig(b)),
  );
  return near[0];
}

/**
 * Plans a whole album from the template the user picked.
 * - the photos go over the pages in upload order and each photo is used once;
 * - the number of photos on every open page stays inside the chosen range
 *   (automatic: about the same on every page), varied from page to page;
 * - a page with its own chosen count (page.pageCounts) gets exactly that many photos;
 * - every page gets a different template, related to the chosen one.
 */
export function planAlbum(chosen: Template, images: StoredImage[], page: PageSettings): AlbumPlan {
  const nUnits = Math.ceil(Math.max(2, page.pageCount ?? 2) / 2);
  // the cover gets its own photo when there are enough photos for the pages too
  const coverCount = page.pageCounts?.[0] ?? (images.length > nUnits ? 1 : 0);
  const cover = images.slice(0, coverCount);
  const inner = images.slice(coverCount);
  /** the count the user chose for open page i (0-based), or null */
  const fixedAt = (i: number) => page.pageCounts?.[i + 1] || null;
  /** photos and number of the automatic pages from page i on, after setting aside what the chosen counts need */
  const autoFrom = (i: number, photosLeft: number) => {
    let units = 0, reserved = 0;
    for (let j = i; j < nUnits; j++) {
      const f = fixedAt(j);
      if (f) reserved += f;
      else units++;
    }
    return Math.max(0, photosLeft - reserved) / Math.max(1, units);
  };
  const spread = !!chosen.spread;
  const pool = rankedPool(chosen, inner, page, spread);
  // whole-page albums borrow pairs of one-sheet templates once the whole-page layouts for a count run out
  let sheetPool: Template[] | null = null;
  const sheets = () => (sheetPool ??= rankedPool(chosen, inner, page, false));
  const isFresh = (t: Template | undefined, n: number) => !!t && t.slotCount === n && !used.has(t.id) && !sigs.has(layoutSig(t));
  const rand = seeded(chosen.number * 17 + inner.length);

  // photo counts that templates exist for (per open page): one whole-page template, or two sheets side by side
  const sheetCounts = new Set(sheets().map((t) => t.slotCount));
  const counts = new Set<number>();
  if (spread) pool.forEach((t) => counts.add(t.slotCount));
  sheetCounts.forEach((a) => sheetCounts.forEach((b) => a + b <= 30 && counts.add(a + b)));
  const chosenCount = spread ? chosen.slotCount : chosen.slotCount * 2;

  const per = autoFrom(0, inner.length);
  const [lo, hi] =
    countRange(page) ??
    (inner.length ? [Math.max(1, Math.floor(per * 0.75)), Math.min(30, Math.max(1, Math.ceil(per * 1.25)))] : [chosenCount, chosenCount]);
  let allowed = [...counts].filter((c) => c >= lo && c <= hi).sort((a, b) => a - b);
  if (!allowed.length) allowed = [...counts].sort((a, b) => Math.abs(a - (lo + hi) / 2) - Math.abs(b - (lo + hi) / 2)).slice(0, 1);

  // the chosen template is the first open page, unless another number of photos was asked for there
  const first = fixedAt(0);
  const useChosen = !first || (spread ? chosen.slotCount === first : chosen.slotCount <= first);
  const used = new Set<string>(useChosen ? [chosen.id] : []);
  const sigs = new Set<string>(useChosen ? [layoutSig(chosen)] : []);
  const units: AlbumUnit[] = [];
  let prev: Template | undefined;

  /** templates for an open page with n photos, all of them new to the album – or null */
  const freshUnit = (n: number): Template[] | null => {
    if (n < 1) return null;
    if (spread) {
      const t = pickTemplate(pool, n, used, prev, sigs);
      if (isFresh(t, n)) return [t!];
    }
    // two sheets: try every split of the photos, the most even first
    const splits = Array.from({ length: n - 1 }, (_, k) => k + 1).sort((x, y) => Math.abs(x - n / 2) - Math.abs(y - n / 2) || y - x);
    for (const a of splits) {
      const b = n - a;
      const r = pickTemplate(sheets(), a, used, prev, sigs);
      if (!isFresh(r, a)) continue;
      const l = pickTemplate(sheets(), b, new Set([...used, r!.id]), r, new Set([...sigs, layoutSig(r!)]));
      if (l && l.slotCount === b && l.id !== r!.id && !used.has(l.id) && !sigs.has(layoutSig(l)) && layoutSig(l) !== layoutSig(r!)) return [r!, l];
    }
    return null;
  };
  let spreadPool: Template[] | null = spread ? pool : null;
  /** templates for exactly n photos: a new layout when there is one, else one that repeats */
  const exactUnit = (n: number): Template[] => {
    const fresh = freshUnit(n);
    if (fresh) return fresh;
    const whole = (spreadPool ??= rankedPool(chosen, inner, page, true));
    const t = pickTemplate(whole, n, used, prev, sigs);
    if (t?.slotCount === n) return [t];
    // two sheets, or (a = n) one sheet with an empty one beside it
    for (let a = Math.ceil(n / 2); a <= n; a++) {
      const r = pickTemplate(sheets(), a, used, prev, sigs);
      if (a === n) {
        if (r?.slotCount === n) return [r];
        break;
      }
      const l = pickTemplate(sheets(), n - a, new Set([...used, ...(r ? [r.id] : [])]), r, sigs);
      if (r?.slotCount === a && l?.slotCount === n - a) return [r, l];
    }
    return [t ?? chosen];
  };
  let cursor = 0;
  let prevCount = -1;
  for (let i = 0; i < nUnits; i++) {
    const left = inner.length - cursor;
    let templates: Template[];
    const fixed = fixedAt(i);
    if (fixed && !(i === 0 && useChosen)) templates = exactUnit(fixed);
    else if (i === 0) {
      if (spread) templates = [chosen];
      else if (fixed) {
        const rest = fixed - chosen.slotCount;
        const partner = rest > 0 ? pickTemplate(pool, rest, used, chosen, sigs) : undefined;
        templates = rest === 0 ? [chosen] : partner?.slotCount === rest ? [chosen, partner] : exactUnit(fixed);
      }
      else {
        const target = Math.min(hi, Math.max(lo, Math.round(per)));
        const partner = pickTemplate(pool, Math.max(1, target - chosen.slotCount), used, chosen, sigs);
        templates = partner ? [chosen, partner] : [chosen];
      }
    } else {
      const ideal = autoFrom(i, left);
      const c = [...allowed]
        .map((n) => ({ n, d: Math.abs(n - ideal) + rand() * 1.6 + (n === prevCount ? 0.9 : 0) }))
        .sort((a, b) => a.d - b.d)[0].n;
      // a page with a layout the album does not have yet: first with exactly c photos,
      // then with one photo more or less (still inside the range); repeat a layout only when nothing new is left
      const tries = [c, c - 1, c + 1, c - 2, c + 2].filter((n, k) => k === 0 || allowed.includes(n));
      let found: Template[] | null = null;
      for (const n of tries) if ((found = freshUnit(n))) break;
      if (found) templates = found;
      else if (spread) templates = [pickTemplate(pool, c, used, prev, sigs) ?? chosen];
      else {
        const a = Math.ceil(c / 2), b = c - a;
        const r = pickTemplate(pool, a, used, prev, sigs) ?? chosen;
        const l = b > 0 ? pickTemplate(pool, b, new Set([...used, r.id]), r, sigs) : undefined;
        templates = [r, ...(l ? [l] : [])];
      }
    }
    templates.forEach((t) => {
      used.add(t.id);
      sigs.add(layoutSig(t));
    });
    const unit: AlbumUnit = { templates, photos: [] };
    const cap = unitCapacity(unit);
    const take = Math.min(cap, fixed ?? cap);
    unit.photos = inner.slice(cursor, cursor + take);
    cursor += take;
    prevCount = cap;
    prev = templates[templates.length - 1];
    units.push(unit);
  }
  return { chosen, cover, units, unused: Math.max(0, inner.length - cursor), coverVariant: (chosen.number * 7 + 3) % COVERS.length };
}

/** Renders one open page of the plan. */
export function renderUnit(u: AlbumUnit, page: PageSettings): PageDesign {
  const [a, b] = u.templates;
  if (a.spread) return adaptBackground(fillTemplate(a, u.photos, canvasPage(page)).design);
  const sheet = sheetPage(page);
  const right = fillTemplate(a, u.photos, sheet).design;
  const left = b ? fillTemplate(b, u.photos.slice(a.slotCount), sheet).design : { background: right.background, objects: [] };
  return compose(right, left, page);
}

export function renderAlbum(plan: AlbumPlan, page: PageSettings): PageDesign[] {
  return [planCover(plan, page), ...plan.units.map((u) => renderUnit(u, page))];
}

/**
 * Other designs for one open page of the album, showing the same photos.
 * Whole-page templates with exactly that many photos, related to the album first;
 * templates already used on other pages are left out.
 */
export function unitAlternatives(plan: AlbumPlan, index: number, images: StoredImage[], page: PageSettings): AlbumUnit[] {
  const unit = plan.units[index];
  const n = unit.photos.length || unitCapacity(unit);
  const usedElsewhere = new Set(plan.units.flatMap((u, i) => (i === index ? [] : u.templates.map((t) => t.id))));
  const current = new Set(unit.templates.map((t) => t.id));
  const seen = new Set(unit.templates.map(layoutSig));
  const ok = (t: Template) => !usedElsewhere.has(t.id) && !current.has(t.id);
  const out: AlbumUnit[] = [];
  /** one option per layout, and none that looks like the page as it is */
  const fresh = (...ts: Template[]) => {
    const key = ts.map(layoutSig).join("+");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };

  if (!plan.chosen.spread) {
    // pairs of one-sheet templates in the album's look
    const sheets = rankedPool(plan.chosen, images, page, false).filter(ok);
    const a = Math.ceil(n / 2), b = n - a;
    const rights = sheets.filter((t) => t.slotCount === a);
    const lefts = sheets.filter((t) => t.slotCount === b);
    rights.slice(0, 12).forEach((r, i) => {
      const l = lefts.filter((t) => t !== r)[i % Math.max(1, lefts.length)];
      if ((b === 0 || l) && fresh(...(b ? [r, l!] : [r]))) out.push({ templates: b ? [r, l!] : [r], photos: unit.photos });
    });
  }
  const spreads = rankedPool(plan.chosen, images, page, true).filter(ok);
  for (let d = 0; d <= 3 && out.length < 6; d++) {
    for (const t of spreads) if (Math.abs(t.slotCount - n) === d && !(d > 0 && t.slotCount > n + 1) && fresh(t)) out.push({ templates: [t], photos: unit.photos });
  }
  return out;
}

/** Builds a whole album (cover + every open page) from the template the user picked. */
export function buildAlbum(chosen: Template, images: StoredImage[], page: PageSettings): PageDesign[] {
  return renderAlbum(planAlbum(chosen, images, page), page);
}
