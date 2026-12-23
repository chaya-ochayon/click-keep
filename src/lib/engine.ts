import { adaptBackground } from "./colors";
import { SUGGESTIONS_PER_ROUND, orientationOf } from "./constants";
import { TEMPLATES } from "./templates/library";
import type { ImageObject, PageDesign, PageSettings, StoredImage, Template } from "./types";

export interface Suggestion {
  key: string;
  template: Template;
  design: PageDesign;
  usedImageIds: string[];
}

export function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
}

/** wanted photos per page (album: per open page) as [min, max]; null = automatic */
export function countRange(page: PageSettings): [number, number] | null {
  if (page.countMin != null || page.countMax != null) {
    const a = page.countMin ?? page.countMax!, b = page.countMax ?? a;
    return [Math.min(a, b), Math.max(a, b)];
  }
  return page.desiredCount != null ? [page.desiredCount, page.desiredCount] : null;
}

/** photos a template shows on one page; in an album a one-sheet template is used in pairs */
export const effCount = (t: Template, page: PageSettings) => ((page.pageCount ?? 1) >= 2 && !t.spread ? t.slotCount * 2 : t.slotCount);

const outside = (n: number, [lo, hi]: [number, number]) => (n < lo ? lo - n : n > hi ? n - hi : 0);

/** Score how well a template fits the photos + page settings (higher is better). */
export function scoreTemplate(t: Template, images: StoredImage[], page: PageSettings, count = images.length): number {
  const k = count;
  const n = effCount(t, page);
  const range = countRange(page);
  let score = 100 + (t.priority ?? 0);

  if (range) {
    score -= outside(n, range) * 12;
  } else if (n > k) {
    score -= (n - k) * 14; // empty slots are worse than unused photos
  } else {
    score -= Math.min(k - n, 8) * 3.2;
  }

  if (page.style && t.styles.includes(page.style)) score += 14;

  // portrait-heavy photo sets prefer templates with tall slots, etc.
  const portraitShare = images.length ? images.filter((i) => i.height > i.width).length / images.length : 0.5;
  const pageAspect = page.widthCm / page.heightCm;
  const slots = t.build().objects.filter((o): o is ImageObject => o.type === "image");
  const tallSlots = slots.filter((s) => (s.w * pageAspect) / s.h < 1).length / Math.max(1, slots.length);
  score -= Math.abs(portraitShare - tallSlots) * 8;
  return score;
}

/** Templates allowed for the page orientation and the wanted photo count. */
export function eligibleTemplates(page: PageSettings, imageCount: number, only?: (t: Template) => boolean): Template[] {
  const orient = orientationOf(page.widthCm, page.heightCm);
  let list = TEMPLATES.filter((t) => (!only || only(t)) && (t.orientations.length === 0 || t.orientations.includes(orient)));
  const range = countRange(page);
  if (range) {
    const exact = list.filter((t) => outside(effCount(t, page), range) === 0);
    if (exact.length >= SUGGESTIONS_PER_ROUND) list = exact;
    else {
      // too few matches: take the templates with the closest photo counts
      const dist = (t: Template) => outside(effCount(t, page), range) / Math.max(1, range[1]);
      const sorted = [...list].sort((a, b) => dist(a) - dist(b));
      const limit = Math.max(dist(sorted[Math.min(sorted.length, SUGGESTIONS_PER_ROUND) - 1]), 0.15);
      list = sorted.filter((t) => dist(t) <= limit);
    }
  } else if (imageCount > 0) {
    // never offer templates with many more slots than photos
    const ok = list.filter((t) => effCount(t, page) <= imageCount + 1);
    if (ok.length >= SUGGESTIONS_PER_ROUND) list = ok;
    // with many photos, prefer layouts that actually show most of them
    if (imageCount >= 12) {
      const big = list.filter((t) => effCount(t, page) >= Math.min(imageCount, 30) * 0.6);
      if (big.length >= SUGGESTIONS_PER_ROUND) list = big;
    }
  }
  return list;
}

/**
 * Pick the next round of suggestions.
 * - ranks eligible templates
 * - skips templates already shown (resets when exhausted)
 * - spreads choices over categories for variety
 */
export function nextSuggestions(
  images: StoredImage[],
  page: PageSettings,
  shown: Set<string>,
  round: number,
): { suggestions: Suggestion[]; shown: Set<string> } {
  const rand = seeded(round * 7919 + images.length * 31 + 17);
  // album: photos are shared between the open pages, so judge templates by the photos per page
  const pagesN = page.pageCount ?? 1;
  const perPage = pagesN >= 2 && images.length ? Math.max(1, Math.round(images.length / Math.ceil(pagesN / 2))) : images.length;
  // the suggested template becomes the first open page, so a count chosen for that page decides
  const first = pagesN >= 2 ? page.pageCounts?.[1] : null;
  const wanted = first ? { ...page, desiredCount: null, countMin: first, countMax: first } : page;
  const eligible = eligibleTemplates(wanted, perPage);
  const ranked = eligible
    .map((t) => ({ t, s: scoreTemplate(t, images, wanted, perPage) + rand() * 9 }))
    .sort((a, b) => b.s - a.s);

  let pool = ranked.filter((r) => !shown.has(r.t.id));
  let nextShown = new Set(shown);
  if (pool.length < SUGGESTIONS_PER_ROUND) {
    // all good templates were shown – start a new cycle but keep this round fresh
    const fresh = pool.map((p) => p.t.id);
    nextShown = new Set(fresh);
    pool = [...pool, ...ranked.filter((r) => !fresh.includes(r.t.id))];
  }

  const picked: Template[] = [];
  const usedCats = new Map<string, number>();
  for (const pass of [1, 2, 99]) {
    for (const { t } of pool) {
      if (picked.length >= SUGGESTIONS_PER_ROUND) break;
      if (picked.includes(t)) continue;
      if ((usedCats.get(t.category) ?? 0) >= pass) continue;
      picked.push(t);
      usedCats.set(t.category, (usedCats.get(t.category) ?? 0) + 1);
    }
  }
  picked.forEach((t) => nextShown.add(t.id));

  const suggestions = picked.map((t, i) => {
    // photos always go in upload order, starting from the first one
    const { design, used } = fillTemplate(t, images, page);
    return { key: `${t.id}-${round}-${i}`, template: t, design: adaptBackground(design, used), usedImageIds: used };
  });
  return { suggestions, shown: nextShown };
}

/**
 * Order of the photo slots the way the page is read: right to left, top to bottom.
 * On a whole open page (spread) the right-hand sheet comes first (Hebrew album).
 */
export function readingOrder(slots: ImageObject[], spread = false): number[] {
  const idx = slots.map((s, i) => ({ i, s, cx: s.x + s.w / 2, cy: s.y + s.h / 2 }));
  const half = (o: (typeof idx)[number]) => (spread ? (o.cx >= 0.5 ? 0 : 1) : 0);
  const out: number[] = [];
  for (const h of [0, 1]) {
    const rest = idx.filter((o) => half(o) === h).sort((a, b) => a.s.y - b.s.y);
    while (rest.length) {
      // a row = the top-most slot plus every slot that starts above its middle
      const top = rest[0];
      const row = rest.filter((o) => o.s.y < top.s.y + top.s.h * 0.5);
      row.sort((a, b) => b.cx - a.cx);
      out.push(...row.map((o) => o.i));
      for (const o of row) rest.splice(rest.indexOf(o), 1);
    }
  }
  return out;
}

/**
 * Builds the template and places photos in its slots.
 * Photos go in upload order, following the reading order of the page
 * (right to left, top to bottom), and every photo is used at most once.
 * When there are fewer photos than slots, the biggest slots get them.
 * Each photo gets a centred "cover" crop – never stretched.
 */
export function fillTemplate(t: Template, images: StoredImage[], page: PageSettings, startIndex = 0) {
  const design = t.build();
  const slots = design.objects.filter((o): o is ImageObject => o.type === "image");
  const chosen = images.slice(startIndex, startIndex + slots.length);
  if (!chosen.length) return { design, used: [] as string[] };

  const keep = new Set(
    slots
      .map((s, i) => ({ i, area: s.w * s.h }))
      .sort((a, b) => b.area - a.area)
      .slice(0, chosen.length)
      .map((x) => x.i),
  );
  const order = readingOrder(slots, !!t.spread && (page.pageCount ?? 1) >= 2).filter((i) => keep.has(i));
  order.forEach((si, n) => {
    slots[si].imageId = chosen[n].id;
    slots[si].crop = { zoom: 1, fx: 0.5, fy: 0.45 }; // slight upward bias keeps faces in frame
  });
  return { design, used: chosen.map((c) => c.id) };
}
