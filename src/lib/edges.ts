// Painted photo edges: instead of a hard cut, the photo ends in brush strokes
// (or a soft fade). Everything is drawn procedurally into an alpha mask, so the
// result is sharp at any resolution – the same strokes appear on screen and in
// a 300-DPI export, because every size is relative to the photo, never to pixels.
import type { EdgeEffect, EdgeKind, EdgeSides } from "./types";

export const EDGE_OPTIONS: { kind: EdgeKind; label: string }[] = [
  { kind: "brush", label: "מריחת מכחול" },
  { kind: "dry", label: "מכחול יבש" },
  { kind: "fade", label: "דהייה רכה" },
];

export const DEFAULT_EDGE: EdgeEffect = { kind: "brush", size: 0.16, sides: "all", seed: 7 };

/** The four sides an edge effect paints, whatever form `sides` is stored in. */
export function edgeSides(s: EdgeEffect["sides"]): EdgeSides {
  if (s === "all") return { top: true, right: true, bottom: true, left: true };
  if (s === "x") return { top: false, right: true, bottom: false, left: true };
  if (s === "y") return { top: true, right: false, bottom: true, left: false };
  return { top: !!s?.top, right: !!s?.right, bottom: !!s?.bottom, left: !!s?.left };
}

/** Stores a side choice in its shortest form ("all" / "x" / "y" when it matches one). */
export function packSides(s: EdgeSides): EdgeEffect["sides"] {
  const { top: t, right: r, bottom: b, left: l } = s;
  if (t && r && b && l) return "all";
  if (r && l && !t && !b) return "x";
  if (t && b && !r && !l) return "y";
  return { top: t, right: r, bottom: b, left: l };
}

/** stable text for a cache key */
export function sidesKey(s: EdgeEffect["sides"] | undefined): string {
  if (!s) return "";
  const x = edgeSides(s);
  return `${+x.top}${+x.right}${+x.bottom}${+x.left}`;
}

/** small deterministic PRNG (mulberry32) */
function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Map2 = (u: number, v: number) => [number, number];

/** Paints the alpha mask: opaque = photo visible. */
export function drawEdgeMask(g: CanvasRenderingContext2D, W: number, H: number, e: EdgeEffect) {
  const m = Math.max(1, e.size * Math.min(W, H));
  const S = edgeSides(e.sides);
  g.save();
  g.clearRect(0, 0, W, H);
  g.fillStyle = g.strokeStyle = "#000";

  if (e.kind === "fade") {
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "destination-in";
    const fade = (x0: number, y0: number, x1: number, y1: number) => {
      const gr = g.createLinearGradient(x0, y0, x1, y1);
      // smoothstep curve, so the fade has no visible start or end line
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        gr.addColorStop(t, `rgba(0,0,0,${(t * t * (3 - 2 * t)).toFixed(3)})`);
      }
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    };
    if (S.left) fade(0, 0, m, 0);
    if (S.right) fade(W, 0, W - m, 0);
    if (S.top) fade(0, 0, 0, m);
    if (S.bottom) fade(0, H, 0, H - m);
    g.restore();
    return;
  }

  const dry = e.kind === "dry";
  const rand = rng(e.seed);
  // solid core
  const c0 = m * 0.98;
  const x0 = S.left ? c0 : 0, x1 = S.right ? W - c0 : W;
  const y0 = S.top ? c0 : 0, y1 = S.bottom ? H - c0 : H;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);

  // u = position along the edge, v = distance from the outer edge (v = m is the core).
  // c0 / c1 = the side's start / end corner meets another painted side.
  // (order left, right, top, bottom is kept so existing designs keep their strokes)
  const sides: { len: number; map: Map2; c0: boolean; c1: boolean }[] = [];
  if (S.left) sides.push({ len: H, map: (u, v) => [v, u], c0: S.top, c1: S.bottom });
  if (S.right) sides.push({ len: H, map: (u, v) => [W - v, u], c0: S.top, c1: S.bottom });
  if (S.top) sides.push({ len: W, map: (u, v) => [u, v], c0: S.left, c1: S.right });
  if (S.bottom) sides.push({ len: W, map: (u, v) => [u, H - v], c0: S.left, c1: S.right });

  g.lineCap = "round";
  const line = (map: Map2, u0: number, v0: number, u1: number, v1: number, width: number, alpha: number, bend = 0, cap: CanvasLineCap = "round") => {
    g.lineCap = cap;
    const [x0, y0] = map(u0, v0), [x1, y1] = map(u1, v1);
    const [qx, qy] = map((u0 + u1) / 2 + bend, (v0 + v1) / 2);
    g.globalAlpha = alpha;
    g.lineWidth = Math.max(0.5, width);
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(qx, qy, x1, y1);
    g.stroke();
  };

  for (const s of sides) {
    const band = m * (dry ? 0.17 : 0.22);
    // where two painted edges meet, keep the corner itself unpainted so it stays ragged
    const from = s.c0 ? m * 0.55 : -band;
    const to = s.c1 ? s.len - m * 0.55 : s.len + band;
    for (let u = from; u < to; u += band * (0.42 + rand() * 0.3)) {
      const thick = band * (0.75 + rand() * 0.7);
      // how far towards the outer edge this stroke reaches (0 = all the way)
      const reach = m * (dry ? 0.12 + rand() * 0.7 : 0.04 + rand() * 0.55);
      const bend = (rand() - 0.5) * thick * 0.5;
      const start = m * 1.08;
      // tapered body: three passes, each narrower and a little longer
      line(s.map, u, start, u + bend * 0.3, reach + m * 0.12, thick, dry ? 0.8 : 0.97, bend, "butt");
      line(s.map, u + (rand() - 0.5) * thick * 0.2, start, u + bend * 0.5, reach + m * 0.05, thick * 0.7, dry ? 0.75 : 0.95, bend, "butt");
      line(s.map, u + (rand() - 0.5) * thick * 0.3, start, u + bend * 0.6, Math.max(0, reach - m * 0.02), thick * 0.4, 0.9, bend, "butt");
      // bristle marks: thin streaks that run out past the stroke, giving the ragged painted end
      const n = dry ? 18 : 16;
      for (let k = 0; k < n; k++) {
        const du = (rand() - 0.5) * thick;
        const end = Math.max(0, reach - rand() * m * (dry ? 0.35 : 0.22));
        line(s.map, u + du, start * 0.9, u + du + bend * (0.6 + rand() * 0.4), end, thick * (0.03 + rand() * 0.1), 0.3 + rand() * 0.6, bend);
      }
    }
    if (dry) {
      // scratch gaps into the strokes (not into the core)
      g.globalCompositeOperation = "destination-out";
      for (let u = Math.max(0, from); u < Math.min(s.len, to); u += band * 0.2) {
        if (rand() < 0.45) continue;
        const v0 = m * (0.05 + rand() * 0.4);
        line(s.map, u, v0, u + (rand() - 0.5) * band * 0.2, v0 + m * (0.15 + rand() * 0.35), band * (0.02 + rand() * 0.06), 0.25 + rand() * 0.45);
      }
      g.globalCompositeOperation = "source-over";
    }
  }
  g.restore();
}

let maskCanvas: HTMLCanvasElement | null = null;

/**
 * The photo (or a flat placeholder colour) cropped to cw×ch pixels, with the
 * painted edge applied as transparency.
 */
export function edgedCanvas(
  source: CanvasImageSource | null,
  crop: { x: number; y: number; width: number; height: number } | null,
  fill: string | null,
  cw: number,
  ch: number,
  e: EdgeEffect,
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  const g = c.getContext("2d")!;
  if (source && crop) {
    g.imageSmoothingQuality = "high";
    g.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, cw, ch);
  } else if (fill) {
    g.fillStyle = fill;
    g.fillRect(0, 0, cw, ch);
  } else return c;
  maskCanvas ??= document.createElement("canvas");
  maskCanvas.width = cw;
  maskCanvas.height = ch;
  drawEdgeMask(maskCanvas.getContext("2d")!, cw, ch, e);
  g.globalCompositeOperation = "destination-in";
  g.drawImage(maskCanvas, 0, 0);
  maskCanvas.width = maskCanvas.height = 1; // free memory
  return c;
}
