"use client";
// Photo-aware background colours: each photo gets a dominant colour (computed
// once from its small preview), and a page background is re-tinted toward the
// photos' shared hue while keeping the template's lightness – so text and
// ornaments designed for a light (or dark) page stay readable.
import { loadElement } from "./images";
import type { Background, EditorObject, PageDesign, RuntimeImage } from "./types";

type HSL = [number, number, number]; // h 0..360, s 0..1, l 0..1

const dominant = new Map<string, HSL>();

export function rgbToHsl(r: number, g: number, b: number): HSL {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

export function hslToHex([h, s, l]: HSL) {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `#${[f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
}

export function hexToHsl(hex: string): HSL | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const v = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  return rgbToHsl(parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16));
}

/** Most prominent (saturation-weighted) hue of a photo. */
async function measure(img: RuntimeImage): Promise<HSL> {
  const el = await loadElement(img.previewUrl);
  const N = 40;
  const c = document.createElement("canvas");
  c.width = N;
  c.height = N;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(el, 0, 0, N, N);
  const px = ctx.getImageData(0, 0, N, N).data;
  const BINS = 18;
  const bins = Array.from({ length: BINS }, () => ({ w: 0, x: 0, y: 0, s: 0, l: 0 }));
  let total = 0, lSum = 0;
  for (let i = 0; i < px.length; i += 4) {
    const [h, s, l] = rgbToHsl(px[i], px[i + 1], px[i + 2]);
    lSum += l;
    total++;
    if (l < 0.08 || l > 0.96 || s < 0.08) continue; // ignore near-black/white/grey pixels
    const w = s * (1 - Math.abs(l - 0.55));
    const b = bins[Math.floor(h / (360 / BINS)) % BINS];
    const rad = (h * Math.PI) / 180;
    b.w += w;
    b.x += Math.cos(rad) * w;
    b.y += Math.sin(rad) * w;
    b.s += s * w;
    b.l += l * w;
  }
  // best bin, merged with its two neighbours
  let best = 0, bestW = -1;
  for (let i = 0; i < BINS; i++) {
    const w = bins[i].w + bins[(i + 1) % BINS].w * 0.5 + bins[(i + BINS - 1) % BINS].w * 0.5;
    if (w > bestW) { bestW = w; best = i; }
  }
  const group = [bins[(best + BINS - 1) % BINS], bins[best], bins[(best + 1) % BINS]];
  const W = group.reduce((a, b) => a + b.w, 0);
  if (W < total * 0.02) return [0, 0, lSum / total]; // essentially a neutral photo
  const x = group.reduce((a, b) => a + b.x, 0), y = group.reduce((a, b) => a + b.y, 0);
  const h = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return [h, group.reduce((a, b) => a + b.s, 0) / W, group.reduce((a, b) => a + b.l, 0) / W];
}

/** Measure (once) every photo that has not been measured yet. */
export async function ensureColors(imgs: RuntimeImage[]) {
  await Promise.all(
    imgs
      .filter((i) => !dominant.has(i.id))
      .map(async (i) => {
        try {
          dominant.set(i.id, await measure(i));
        } catch {
          /* unreadable preview – skip */
        }
      }),
  );
}

/** Shared tint of a group of photos, or null when they are colourless / unmeasured. */
export function paletteOf(imageIds: string[]): { h: number; s: number } | null {
  let x = 0, y = 0, s = 0, n = 0;
  for (const id of imageIds) {
    const c = dominant.get(id);
    if (!c) continue;
    n++;
    s += c[1];
    const rad = (c[0] * Math.PI) / 180;
    x += Math.cos(rad) * c[1];
    y += Math.sin(rad) * c[1];
  }
  if (!n || s / n < 0.06 || Math.hypot(x, y) < 0.02) return null;
  return { h: ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360, s: s / n };
}

function tint(hex: string, p: { h: number; s: number }, strength = 1) {
  const base = hexToHsl(hex);
  if (!base) return hex;
  const l = Math.min(0.94, Math.max(0.1, base[2]));
  const light = l > 0.5;
  const s = Math.min(light ? 0.42 : 0.35, Math.max(0.12, Math.max(base[1] * 0.6, p.s * (light ? 0.5 : 0.4)))) * strength;
  return hslToHex([p.h, s, l]);
}

export function adaptBackgroundTo(bg: Background, p: { h: number; s: number }): Background {
  switch (bg.type) {
    case "color":
      return { ...bg, color: tint(bg.color, p) };
    case "gradient":
      return { ...bg, from: tint(bg.from, p), to: tint(bg.to, p) };
    case "texture":
      return { ...bg, color: tint(bg.color, p), ink: tint(bg.ink, p, 0.8) };
    default:
      return bg;
  }
}

export function imageIdsOf(design: PageDesign) {
  return design.objects.flatMap((o) => (o.type === "image" && o.imageId ? [o.imageId] : []));
}

/** Tint one colour of an element; white, transparent and non-hex colours stay as they are. */
function tintColor(c: string, p: { h: number; s: number }) {
  const hsl = hexToHsl(c);
  if (!hsl || hsl[2] >= 0.96) return c;
  return tint(c, p);
}

/** Re-tint every colour of the elements (panels, bands, lines, frames and text) toward the photos' colours. */
export function adaptObjectsTo(objects: EditorObject[], p: { h: number; s: number }): EditorObject[] {
  return objects.map((o) => {
    switch (o.type) {
      case "shape":
        return { ...o, fill: tintColor(o.fill, p), stroke: tintColor(o.stroke, p) };
      case "text":
        return { ...o, color: tintColor(o.color, p), background: o.background ? tintColor(o.background, p) : o.background };
      case "image":
        return {
          ...o,
          stroke: tintColor(o.stroke, p),
          innerStroke: o.innerStroke ? { ...o.innerStroke, color: tintColor(o.innerStroke.color, p) } : o.innerStroke,
          matte: o.matte ? { ...o.matte, color: tintColor(o.matte.color, p) } : o.matte,
        };
      default:
        return o;
    }
  });
}

/** Re-tint the page – background and all element colours, text included – toward the colours of its photos. */
export function adaptBackground(design: PageDesign, imageIds = imageIdsOf(design)): PageDesign {
  const p = paletteOf(imageIds);
  return p ? { ...design, background: adaptBackgroundTo(design.background, p), objects: adaptObjectsTo(design.objects, p) } : design;
}

/** Lightness 0..1 of a background (used to keep album pages consistent). */
export function backgroundLightness(bg: Background) {
  const hex = bg.type === "color" ? bg.color : bg.type === "gradient" ? bg.from : bg.type === "texture" ? bg.color : "#ffffff";
  return hexToHsl(hex)?.[2] ?? 1;
}
