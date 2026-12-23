// Hand-drawn style doodles: 26 families × 7 shapes × 6 styles = 1092 decorations.
// Every shape is drawn in a 100×100 box as a list of parts:
//   c = closed (can be filled / hatched), o = open line, s = small solid dot.
// The same data draws on the page canvas (Konva) and in the SVG picker.
import type { DoodleStyle } from "./types";

type Pt = [number, number];
type Cmd = ["M" | "L", number, number] | ["C", number, number, number, number, number, number] | ["Q", number, number, number, number] | ["Z"];
type Path = Cmd[];
export interface Part {
  k: "c" | "o" | "s";
  p: Path;
}

export const DOODLE_STYLES: { id: DoodleStyle; label: string }[] = [
  { id: "line", label: "קו" },
  { id: "bold", label: "מודגש" },
  { id: "dashed", label: "מקווקו" },
  { id: "fill", label: "צבעוני" },
  { id: "hatch", label: "פסים" },
  { id: "sketch", label: "סקיצה" },
];

export const DOODLE_INK = "#3a3430";
export const DOODLE_PASTELS = ["#f4c7c3", "#fbe3a4", "#cce5cc", "#c7dcf2", "#e0d0f0", "#f8d4b4", "#cdeae6"];
export const DOODLE_DEEP = ["#7a5bb5", "#d07a3a", "#2f8f86", "#b85a86", "#c75a5a", "#c9a13a", "#5a9a6a"];

// ------------------------------------------------------------------ path helpers
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

function parse(s: string): Path {
  const t = s.match(/[MLCQZ]|-?\d*\.?\d+/g) ?? [];
  const out: Path = [];
  let i = 0;
  while (i < t.length) {
    const c = t[i++] as Cmd[0];
    const n = c === "C" ? 6 : c === "Q" ? 4 : c === "Z" ? 0 : 2;
    out.push([c, ...t.slice(i, i + n).map(Number)] as Cmd);
    i += n;
  }
  return out;
}

function mapPath(p: Path, f: (x: number, y: number) => Pt): Path {
  return p.map((c) => {
    if (c[0] === "Z") return c;
    const out: number[] = [];
    for (let i = 1; i < c.length; i += 2) out.push(...f(c[i] as number, c[i + 1] as number));
    return [c[0], ...out] as Cmd;
  });
}

/** scale a unit shape by (sx, sy), rotate it and move it to (cx, cy) */
function place(p: Path, cx: number, cy: number, sx: number, rot = 0, sy = sx): Path {
  const cs = Math.cos(rad(rot)), sn = Math.sin(rad(rot));
  return mapPath(p, (x, y) => {
    const X = x * sx, Y = y * sy;
    return [cx + X * cs - Y * sn, cy + X * sn + Y * cs];
  });
}

const path = (pts: Pt[], close = false): Path => {
  const p: Path = pts.map((q, i) => [i ? "L" : "M", q[0], q[1]] as Cmd);
  if (close) p.push(["Z"]);
  return p;
};
const flat = (a: number[]): Pt[] => Array.from({ length: a.length / 2 }, (_, i) => [a[2 * i], a[2 * i + 1]] as Pt);
const poly = (a: number[], close = true) => path(flat(a), close);
const line = (x1: number, y1: number, x2: number, y2: number) => poly([x1, y1, x2, y2], false);
const sample = (n: number, f: (t: number) => Pt): Pt[] => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const arcPts = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 24): Pt[] =>
  sample(n, (t) => {
    const a = rad(a0 + (a1 - a0) * t);
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
const rotPt = ([x, y]: Pt, cx: number, cy: number, d: number): Pt => {
  const cs = Math.cos(rad(d)), sn = Math.sin(rad(d));
  return [cx + (x - cx) * cs - (y - cy) * sn, cy + (x - cx) * sn + (y - cy) * cs];
};

const K = 0.5523;
const CIRC = parse(`M 1 0 C 1 ${K} ${K} 1 0 1 C -${K} 1 -1 ${K} -1 0 C -1 -${K} -${K} -1 0 -1 C ${K} -1 1 -${K} 1 0 Z`);
const HEART = parse(
  "M 0 1 C -0.4 0.7 -1 0.35 -1 -0.25 C -1 -0.75 -0.5 -0.95 -0.25 -0.85 C -0.1 -0.8 0 -0.65 0 -0.55 C 0 -0.65 0.1 -0.8 0.25 -0.85 C 0.5 -0.95 1 -0.75 1 -0.25 C 1 0.35 0.4 0.7 0 1 Z",
);
const DROP = parse("M 0 -1 C 0.15 -0.6 0.62 -0.15 0.62 0.36 C 0.62 0.76 0.32 1 0 1 C -0.32 1 -0.62 0.76 -0.62 0.36 C -0.62 -0.15 -0.15 -0.6 0 -1 Z");
const LOOP = parse("M 0 0 C 0.25 -1 1.15 -0.85 1 0 C 1.15 0.85 0.25 1 0 0 Z");

const circle = (cx: number, cy: number, r: number) => place(CIRC, cx, cy, r);
const ell = (cx: number, cy: number, rx: number, ry: number, rot = 0) => place(CIRC, cx, cy, rx, rot, ry);
const heart = (cx: number, cy: number, s: number, rot = 0, sy = s) => place(HEART, cx, cy, s, rot, sy);
const drop = (cx: number, cy: number, s: number, rot = 0) => place(DROP, cx, cy, s, rot);
const loop = (cx: number, cy: number, len: number, wid: number, rot: number) => place(LOOP, cx, cy, len, rot, wid);
const leaf = (cx: number, cy: number, half: number, w: number, rot: number) => place(parse(`M -1 0 Q 0 ${-2 * w} 1 0 Q 0 ${2 * w} -1 0 Z`), cx, cy, half, rot);
/** leaf growing from a point on a stem towards an angle */
const leafAt = (x: number, y: number, half: number, w: number, ang: number) =>
  leaf(x + half * Math.cos(rad(ang)), y + half * Math.sin(rad(ang)), half, w, ang);

function starPts(cx: number, cy: number, n: number, r1: number, r2: number, rot = 0): Pt[] {
  return Array.from({ length: 2 * n }, (_, i) => {
    const a = rad(-90 + rot + (i * 180) / n);
    const r = i % 2 ? r2 : r1;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as Pt;
  });
}
const star = (cx: number, cy: number, n: number, r1: number, r2: number, rot = 0) => path(starPts(cx, cy, n, r1, r2, rot), true);
const ngon = (cx: number, cy: number, n: number, r: number, rot = -90, sy = 1) =>
  path(Array.from({ length: n }, (_, i) => [cx + r * Math.cos(rad(rot + (360 * i) / n)), cy + r * sy * Math.sin(rad(rot + (360 * i) / n))] as Pt), true);

/** polygon with softly rounded corners */
function rpoly(pts: Pt[], t = 0.25): Path {
  const n = pts.length;
  const lerp = (a: Pt, b: Pt, u: number): Pt => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const p: Path = [];
  pts.forEach((cur, i) => {
    const a = lerp(cur, pts[(i - 1 + n) % n], t);
    const b = lerp(cur, pts[(i + 1) % n], t);
    p.push([i ? "L" : "M", a[0], a[1]], ["Q", cur[0], cur[1], b[0], b[1]]);
  });
  p.push(["Z"]);
  return p;
}

const rect = (x: number, y: number, w: number, h: number) => poly([x, y, x + w, y, x + w, y + h, x, y + h]);
const rrect = (x: number, y: number, w: number, h: number, r: number) =>
  parse(
    `M ${x + r} ${y} L ${x + w - r} ${y} Q ${x + w} ${y} ${x + w} ${y + r} L ${x + w} ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} ` +
      `L ${x + r} ${y + h} Q ${x} ${y + h} ${x} ${y + h - r} L ${x} ${y + r} Q ${x} ${y} ${x + r} ${y} Z`,
  );

const spiralPts = (cx: number, cy: number, r: number, turns: number, a0 = 0, dir = 1) =>
  sample(Math.round(40 * turns), (t) => {
    const a = rad(a0) + dir * t * turns * 2 * Math.PI;
    return [cx + r * t * Math.cos(a), cy + r * t * Math.sin(a)];
  });
const spiral = (cx: number, cy: number, r: number, turns: number, a0 = 0, dir = 1) => path(spiralPts(cx, cy, r, turns, a0, dir));
const wavePts = (x1: number, x2: number, y: number, amp: number, periods: number) =>
  sample(Math.round(24 * periods), (t) => [x1 + (x2 - x1) * t, y - amp * Math.sin(2 * Math.PI * periods * t)]);
const wave = (x1: number, x2: number, y: number, amp: number, periods: number) => path(wavePts(x1, x2, y, amp, periods));
const zig = (x1: number, x2: number, y: number, amp: number, n: number) =>
  path(Array.from({ length: n + 1 }, (_, k) => [x1 + ((x2 - x1) * k) / n, k % 2 ? y - amp : y + amp] as Pt));

function arrowHead(x: number, y: number, a: number, s = 9, spread = 28): Path {
  const p = (d: number): Pt => [x - s * Math.cos(rad(a + d)), y - s * Math.sin(rad(a + d))];
  return path([p(-spread), [x, y], p(spread)]);
}
const headFor = (pts: Pt[], s = 9) => {
  const a = pts[pts.length - 2], b = pts[pts.length - 1];
  return arrowHead(b[0], b[1], deg(Math.atan2(b[1] - a[1], b[0] - a[0])), s);
};

/** cloud: flat-ish bottom and scalloped top */
function cloud(cx: number, cy: number, w: number, h: number, bumps = 4): Path {
  const pts = sample(160, (t) => {
    const th = t * 2 * Math.PI;
    const s = Math.sin(th), c = Math.cos(th);
    if (s >= 0) return [cx + (w / 2) * c, cy + (h / 2) * s * 0.45] as Pt;
    const k = 1 + 0.25 * Math.abs(Math.sin(bumps * (th - Math.PI)));
    return [cx + (w / 2) * c * (1 + (k - 1) * 0.4), cy + (h / 2) * s * k] as Pt;
  });
  return path(pts.slice(0, -1), true);
}

const scallop = (cx: number, cy: number, r: number, n: number) =>
  path(
    sample(240, (t) => {
      const th = t * 2 * Math.PI;
      const rr = r * (0.92 + 0.08 * Math.abs(Math.sin((n * th) / 2)));
      return [cx + rr * Math.cos(th), cy + rr * Math.sin(th)] as Pt;
    }).slice(0, -1),
    true,
  );

/** rectangle with a zig-zag (postage stamp) edge */
function stamp(x: number, y: number, w: number, h: number, step: number): Path {
  const corners: Pt[] = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const pts: Pt[] = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(2, Math.round(len / step));
    const nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len;
    for (let k = 0; k < n; k++) {
      const u = k / n, o = k % 2 ? 1.6 : 0;
      pts.push([a[0] + (b[0] - a[0]) * u - nx * o, a[1] + (b[1] - a[1]) * u - ny * o]);
    }
  });
  return path(pts, true);
}

function crescent(cx: number, cy: number, r: number, k: number, rot = 0): Path {
  const c78 = r * Math.cos(rad(78));
  const outer = arcPts(cx, cy, r, r, -78, -282, 40);
  const inner = sample(40, (t) => {
    const a = rad(-282 + 204 * t);
    return [cx + c78 + (r * Math.cos(a) - c78) * k, cy + r * Math.sin(a)] as Pt;
  });
  return path([...outer, ...inner.slice(1)].map((p) => rotPt(p, cx, cy, rot)), true);
}

function bubble(cx: number, cy: number, rx: number, ry: number, g0: number, g1: number, tip: Pt): Path {
  return path([...arcPts(cx, cy, rx, ry, g1, g0 + 360, 48), tip], true);
}

const C = (p: Path): Part => ({ k: "c", p });
const O = (p: Path): Part => ({ k: "o", p });
const S = (p: Path): Part => ({ k: "s", p });
const mapParts = (parts: Part[], f: (x: number, y: number) => Pt): Part[] => parts.map((q) => ({ k: q.k, p: mapPath(q.p, f) }));
const rotParts = (parts: Part[], cx: number, cy: number, d: number) => mapParts(parts, (x, y) => rotPt([x, y], cx, cy, d));
const scaleParts = (parts: Part[], cx: number, cy: number, s: number) => mapParts(parts, (x, y) => [cx + (x - 50) * s, cy + (y - 50) * s]);
const ring = <T,>(n: number, f: (a: number, i: number) => T, start = -90): T[] => Array.from({ length: n }, (_, i) => f(start + (360 * i) / n, i));
const polar = (cx: number, cy: number, r: number, a: number): Pt => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];
const rays = (cx: number, cy: number, n: number, r1: number, r2: number, start = -90) =>
  ring(n, (a) => O(path([polar(cx, cy, r1, a), polar(cx, cy, r2, a)])), start);
/** rays at the given angles only */
const fan = (cx: number, cy: number, r1: number, r2: number, angles: number[]) => angles.map((a) => O(path([polar(cx, cy, r1, a), polar(cx, cy, r2, a)])));
const quad = (p0: Pt, p1: Pt, p2: Pt, t: number): Pt => [
  (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
  (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1],
];

// ------------------------------------------------------------------ building blocks
const balloon = (cx: number, cy: number, rx: number, ry: number, len: number): Part[] => [
  C(ell(cx, cy, rx, ry)),
  C(poly([cx - 3, cy + ry + 4, cx + 3, cy + ry + 4, cx, cy + ry])),
  O(path(sample(30, (t) => [cx + 2.5 * Math.sin(t * 4 * Math.PI), cy + ry + 4 + len * t]))),
];

const antennae = (): Part[] => [O(line(50, 30, 50, 72)), O(parse("M 50 30 Q 46 20 40 16")), O(parse("M 50 30 Q 54 20 60 16"))];
const butterfly = (): Part[] => [C(ell(36, 40, 14, 12)), C(ell(64, 40, 14, 12)), C(ell(39, 62, 10, 9)), C(ell(61, 62, 10, 9)), ...antennae()];

const bird = (cx: number, cy: number, s: number) => parse(`M ${cx - s} ${cy} Q ${cx - s / 2} ${cy - s * 0.7} ${cx} ${cy} Q ${cx + s / 2} ${cy - s * 0.7} ${cx + s} ${cy}`);
const sideBird = (): Part[] => [
  C(ell(46, 54, 20, 12)),
  C(circle(68, 44, 8)),
  C(poly([75, 41, 85, 45, 75, 48])),
  O(line(27, 50, 14, 43)),
  O(line(27, 57, 14, 62)),
  O(parse("M 36 52 Q 46 40 56 52")),
  S(circle(70, 42, 1.6)),
];

const flake = (cx: number, cy: number, r: number, v: number[] = [], vl = 8): Part[] => [
  ...ring(3, (a) => O(path([polar(cx, cy, r, a), polar(cx, cy, r, a + 180)])), -90),
  ...ring(6, (a) =>
    v.map((d) => {
      const m = polar(cx, cy, r * d, a);
      return O(path([polar(m[0], m[1], vl, a + 140), m, polar(m[0], m[1], vl, a - 140)]));
    }),
  ).flat(),
];

const bowTails = (s = 1): Part[] => [
  C(poly([47, 46, 50 - 14 * s, 46 + 34 * s, 50 - 8 * s, 46 + 29 * s, 50 - 4 * s, 46 + 36 * s, 51, 48])),
  C(poly([53, 46, 50 + 14 * s, 46 + 34 * s, 50 + 8 * s, 46 + 29 * s, 50 + 4 * s, 46 + 36 * s, 49, 48])),
];
const bow = (len: number, wid: number, cy = 42): Part[] => [C(loop(50, cy, len, wid, -8)), C(loop(50, cy, len, wid, 188)), C(circle(50, cy + 1, 4.5))];

const crown1 = () => poly([18, 30, 34, 52, 50, 28, 66, 52, 82, 30, 82, 74, 18, 74]);
const crown4 = () => poly([16, 32, 27, 54, 38.7, 32, 50, 54, 61.3, 32, 73, 54, 84, 32, 84, 74, 16, 74]);
const crownBalls = (): Part[] => [C(crown4()), ...[16, 38.7, 61.3, 84].map((x) => C(circle(x, 27.5, 4.5)))];

const noteHead = (cx: number, cy: number) => C(ell(cx, cy, 9, 6.5, -20));
const eighth = (cx: number, cy: number, s = 1): Part[] =>
  mapParts([noteHead(0, 0), O(line(8, -2, 8, -50)), O(parse("M 8 -50 Q 20 -42 22 -30"))], (x, y) => [cx + x * s, cy + y * s]);

const rhombus = (cx: number, cy: number, w: number, h: number) => poly([cx, cy - h, cx + w, cy, cx, cy + h, cx - w, cy]);

interface Family {
  id: string;
  name: string;
  shapes: (() => Part[])[];
}

export const DOODLE_FAMILIES: Family[] = [
  {
    id: "hearts",
    name: "לבבות",
    shapes: [
      () => [C(heart(50, 52, 38))],
      () => [C(heart(50, 54, 44, 0, 32))],
      () => [C(heart(36, 46, 22, -14)), C(heart(63, 57, 22, 12))],
      () => [C(heart(52, 52, 26)), O(line(14, 84, 86, 18)), O(arrowHead(86, 18, -42.5, 11)), O(line(20, 78, 15, 70)), O(line(20, 78, 28, 83))],
      () => [C(heart(50, 52, 38)), O(poly([50, 31, 44, 44, 55, 55, 45, 67, 50, 90], false))],
      () => [C(heart(50, 52, 38)), C(heart(50, 54, 22))],
      () => [C(heart(28, 72, 13, -15)), C(heart(50, 52, 12, 8)), C(heart(72, 30, 11, 22))],
    ],
  },
  {
    id: "stars",
    name: "כוכבים",
    shapes: [
      () => [C(star(50, 54, 5, 42, 17))],
      () => [C(rpoly(starPts(50, 54, 5, 42, 22), 0.2))],
      () => [C(ngon(50, 50, 3, 42, -90)), C(ngon(50, 50, 3, 42, 90))],
      () => [C(star(50, 50, 4, 44, 9))],
      () => [C(star(50, 50, 8, 42, 24))],
      () => [C(star(50, 50, 12, 42, 32))],
      () => [C(star(72, 28, 5, 16, 7)), O(line(60, 36, 14, 62)), O(line(64, 42, 22, 80)), O(line(58, 30, 22, 46))],
    ],
  },
  {
    id: "flowers",
    name: "פרחים",
    shapes: [
      () => [...ring(5, (a) => C(circle(...polar(50, 50, 18, a), 15))), C(circle(50, 50, 7))],
      () => [...ring(8, (a) => C(ell(...polar(50, 50, 22, a), 17, 6, a))), C(circle(50, 50, 6))],
      () => [...ring(6, (a) => C(ell(...polar(50, 50, 20, a), 15, 11, a))), C(circle(50, 50, 9)), C(circle(50, 50, 4))],
      () => [...ring(4, (a) => C(circle(...polar(50, 50, 15, a), 16)), -45), C(circle(50, 50, 4))],
      () => [...ring(12, (a) => C(ell(...polar(50, 50, 25, a), 16, 5, a))), C(circle(50, 50, 7))],
      () => [O(parse("M 50 58 Q 48 76 46 94")), C(leafAt(47, 84, 11, 0.32, -150)), C(parse("M 34 22 L 42 34 L 50 20 L 58 34 L 66 22 L 66 42 Q 66 58 50 58 Q 34 58 34 42 Z"))],
      () => [O(parse("M 54 38 Q 50 66 46 92")), C(leafAt(49, 72, 10, 0.32, -160)), ...ring(5, (a) => C(circle(...polar(54, 28, 9, a), 7.5))), C(circle(54, 28, 3.5))],
    ],
  },
  {
    id: "leaves",
    name: "עלים וענפים",
    shapes: [
      () => [C(leaf(50, 52, 40, 0.32, -40))],
      () => [C(leaf(50, 50, 34, 0.6, -62)), O(line(36, 78, 64, 22))],
      () => [C(leaf(50, 50, 42, 0.16, -18))],
      () => [O(line(18, 86, 72, 28)), C(leafAt(72, 28, 12, 0.32, -47)), C(leafAt(48, 54, 11, 0.32, -100)), C(leafAt(40, 62, 11, 0.32, 5))],
      () => [
        O(line(16, 84, 84, 16)),
        ...[0.3, 0.52, 0.74].flatMap((t) => [C(leafAt(16 + 68 * t, 84 - 68 * t, 7, 0.36, -95)), C(leafAt(16 + 68 * t, 84 - 68 * t, 7, 0.36, 5))]),
        C(leafAt(84, 16, 8, 0.36, -45)),
      ],
      () => [C(heart(50, 44, 30, 180)), O(line(50, 60, 50, 94))],
      () => [
        O(parse("M 52 94 Q 40 60 54 40 Q 64 24 58 8")),
        C(leafAt(46, 76, 8, 0.38, 200)),
        C(leafAt(48, 58, 8, 0.38, -20)),
        C(leafAt(56, 38, 8, 0.38, 200)),
        C(leafAt(60, 22, 8, 0.38, -20)),
      ],
    ],
  },
  {
    id: "swirls",
    name: "סלסולים",
    shapes: [
      () => [O(spiral(50, 52, 30, 2.2))],
      () => [O(spiral(50, 50, 40, 3))],
      () => [O(spiral(30, 40, 16, 1.6, 0, 1)), O(spiral(70, 62, 16, 1.6, 180, 1)), O(line(46, 40, 54, 62))],
      () => [O(path(sample(120, (t) => [22 + 56 * t - 12 * Math.sin(2 * Math.PI * 3 * t), 52 - 14 * Math.cos(2 * Math.PI * 3 * t)])))],
      () => [O(wave(12, 64, 54, 11, 1.25)), O(spiral(74, 44, 10, 1.4, 180, -1))],
      () => [C(circle(50, 50, 40)), O(spiral(50, 50, 31, 2.6))],
      () => [
        C(
          path(
            sample(120, (t) => {
              const a = t * 2 * Math.PI, d = 1 + Math.sin(a) ** 2;
              return [50 + (38 * Math.cos(a)) / d, 50 + (38 * Math.sin(a) * Math.cos(a)) / d] as Pt;
            }).slice(0, -1),
            true,
          ),
        ),
      ],
    ],
  },
  {
    id: "arrows",
    name: "חיצים",
    shapes: [
      () => [O(line(12, 50, 86, 50)), O(arrowHead(86, 50, 0))],
      () => [O(parse("M 16 70 Q 50 8 84 68")), O(arrowHead(84, 68, 60.5))],
      () => {
        const p = wavePts(12, 82, 50, 9, 1.75);
        return [O(path(p)), O(headFor(p))];
      },
      () => [O(line(12, 62, 86, 62)), C(circle(44, 50, 12)), O(arrowHead(86, 62, 0))],
      () => [O(line(14, 50, 86, 50)), O(arrowHead(86, 50, 0)), O(arrowHead(14, 50, 180))],
      () => [O(line(12, 50, 86, 50)), O(arrowHead(86, 50, 0)), O(poly([18, 42, 26, 50, 18, 58], false)), O(poly([10, 42, 18, 50, 10, 58], false))],
      () => {
        const p = flat([14, 64, 28, 38, 42, 64, 56, 38, 70, 64, 84, 40]);
        return [O(path(p)), O(headFor(p))];
      },
    ],
  },
  {
    id: "clouds",
    name: "עננים",
    shapes: [
      () => [C(cloud(50, 56, 72, 44, 4))],
      () => [C(cloud(50, 56, 76, 38, 5))],
      () => [C(rrect(16, 38, 68, 26, 13))],
      () => [C(cloud(50, 46, 68, 38, 4)), O(line(36, 70, 32, 82)), O(line(50, 70, 46, 82)), O(line(64, 70, 60, 82))],
      () => [...fan(62, 36, 17, 25, [-160, -120, -80, -40, 0]), C(circle(62, 36, 13)), C(cloud(42, 62, 60, 34, 4))],
      () => [C(cloud(50, 44, 68, 38, 4)), O(poly([52, 60, 44, 74, 54, 74, 46, 92], false))],
      () => [C(cloud(36, 36, 42, 24, 3)), C(cloud(62, 68, 46, 26, 3))],
    ],
  },
  {
    id: "suns",
    name: "שמשות",
    shapes: [
      () => [C(circle(50, 50, 16)), ...rays(50, 50, 8, 24, 38)],
      () => [C(circle(50, 50, 15)), ...ring(12, (a, i) => O(path([polar(50, 50, 22, a), polar(50, 50, i % 2 ? 31 : 37, a)])))],
      () => [
        C(circle(50, 50, 15)),
        ...ring(8, (a) =>
          O(
            path(
              sample(16, (t) => {
                const r = 22 + 16 * t, off = 2.4 * Math.sin(t * 4 * Math.PI);
                return [50 + r * Math.cos(rad(a)) - off * Math.sin(rad(a)), 50 + r * Math.sin(rad(a)) + off * Math.cos(rad(a))] as Pt;
              }),
            ),
          ),
        ),
      ],
      () => [C(star(50, 50, 12, 41, 28)), C(circle(50, 50, 20))],
      () => [C(path(arcPts(50, 64, 22, 22, 180, 360), true)), O(line(10, 64, 90, 64)), O(line(24, 72, 76, 72)), ...fan(50, 64, 28, 38, [-160, -125, -90, -55, -20])],
      () => [C(circle(50, 50, 18)), O(spiral(50, 50, 13, 2)), ...rays(50, 50, 8, 25, 38)],
      () => [C(circle(50, 50, 18)), ...ring(8, (a) => C(circle(...polar(50, 50, 31, a), 3.5)))],
    ],
  },
  {
    id: "moons",
    name: "ירחים",
    shapes: [
      () => [C(crescent(54, 50, 38, 0.5))],
      () => [C(crescent(58, 50, 38, 0.72))],
      () => [C(crescent(46, 50, 34, 0.5)), C(star(76, 34, 5, 7, 3)), C(star(80, 64, 5, 5, 2.2))],
      () => [C(crescent(56, 38, 26, 0.5)), C(cloud(48, 72, 58, 24, 4))],
      () => [C(circle(50, 50, 36)), C(circle(40, 40, 6)), C(circle(60, 46, 4)), C(circle(46, 62, 5))],
      () => [O(line(38, 6, 38, 46)), O(line(60, 6, 60, 66)), C(crescent(44, 58, 18, 0.45, -90)), C(star(60, 75, 5, 8, 3.5))],
      () => [C(crescent(50, 52, 40, 0.25, -25))],
    ],
  },
  {
    id: "banners",
    name: "כרזות ודגלים",
    shapes: [
      () => [C(poly([30, 48, 12, 48, 19, 56, 12, 64, 30, 64])), C(poly([70, 48, 88, 48, 81, 56, 88, 64, 70, 64])), C(rect(26, 40, 48, 18))],
      () => [C(parse("M 18 42 Q 50 32 82 42 L 82 58 Q 50 48 18 58 Z"))],
      () => [O(line(28, 8, 28, 94)), C(poly([28, 12, 80, 28, 28, 44]))],
      () => {
        const p0: Pt = [10, 28], p1: Pt = [50, 52], p2: Pt = [90, 28];
        return [
          O(parse("M 10 28 Q 50 52 90 28")),
          ...[0.12, 0.31, 0.5, 0.69, 0.88].map((t) => {
            const [x, y] = quad(p0, p1, p2, t);
            return C(poly([x - 6, y, x + 6, y, x, y + 14]));
          }),
        ];
      },
      () => [C(poly([14, 36, 68, 36, 84, 52, 68, 68, 14, 68])), C(circle(70, 52, 3.5)), O(parse("M 72 50 Q 80 36 88 28"))],
      () => [C(rect(30, 34, 40, 32)), C(ell(30, 50, 6, 16)), C(ell(70, 50, 6, 16))],
      () => [C(parse("M 16 40 Q 33 30 50 40 Q 67 50 84 40 L 84 58 Q 67 68 50 58 Q 33 48 16 58 Z"))],
    ],
  },
  {
    id: "frames",
    name: "מסגרות",
    shapes: [
      () => [C(circle(50, 50, 38))],
      () => [C(scallop(50, 50, 40, 16))],
      () => [C(stamp(20, 26, 60, 48, 3.4))],
      () => [C(rrect(18, 28, 64, 44, 8))],
      () => [C(ell(50, 50, 38, 26))],
      () => [C(ngon(50, 50, 6, 40, 0, 0.85))],
      () => [C(parse("M 16 30 L 84 30 L 84 43 Q 77 50 84 57 L 84 70 L 16 70 L 16 57 Q 23 50 16 43 Z"))],
    ],
  },
  {
    id: "dividers",
    name: "מפרידים",
    shapes: [
      () => [O(wave(12, 88, 50, 6, 2.5))],
      () => [O(zig(14, 86, 50, 6, 10))],
      () => [O(line(10, 50, 39, 50)), O(line(61, 50, 90, 50)), C(heart(50, 50, 10))],
      () => [O(line(10, 50, 37, 50)), O(line(63, 50, 90, 50)), C(poly([50, 40, 60, 50, 50, 60, 40, 50])), S(circle(32, 50, 2.6)), S(circle(68, 50, 2.6))],
      () => [O(path([21, 39, 57, 75].flatMap((x, i) => arcPts(x, 56, 9, 10, 180, 360, 12).slice(i ? 1 : 0))))],
      () => [O(line(12, 46, 88, 46)), O(line(12, 54, 88, 54)), S(circle(36, 50, 2.4)), S(circle(50, 50, 2.4)), S(circle(64, 50, 2.4))],
      () => [O(line(26, 50, 74, 50)), O(spiral(19, 46, 7, 1.3, 90, 1)), O(spiral(81, 46, 7, 1.3, 90, -1))],
    ],
  },
  {
    id: "sparkles",
    name: "נצנוצים",
    shapes: [
      () => [C(star(50, 50, 4, 44, 8))],
      () => [C(star(40, 56, 4, 32, 6)), C(star(72, 26, 4, 13, 3)), C(star(74, 76, 4, 11, 2.5))],
      () => ring(16, (a, i) => O(path([polar(50, 50, 14, a), polar(50, 50, i % 2 ? 32 : 42, a)]))),
      () => ring(10, (a) => C(circle(...polar(50, 50, 32, a), 4.5))),
      () => [C(circle(50, 50, 38)), C(star(50, 50, 4, 28, 6))],
      () => [C(circle(50, 70, 10)), O(line(50, 50, 50, 32)), O(line(38, 54, 27, 41)), O(line(62, 54, 73, 41))],
      () => [C(star(50, 50, 8, 44, 8))],
    ],
  },
  {
    id: "bows",
    name: "פפיונים",
    shapes: [
      () => [...bowTails(), ...bow(26, 16)],
      () => bow(26, 15, 50),
      () => [...bowTails(1.15), ...bow(33, 22)],
      () => [...bowTails(0.9), ...bow(30, 9)],
      () => [C(loop(50, 50, 30, 16, -6)), C(loop(50, 50, 30, 16, 186)), C(loop(50, 50, 18, 9, -6)), C(loop(50, 50, 18, 9, 186)), C(circle(50, 50, 4.5))],
      () => [O(parse("M 48 46 Q 36 60 46 70 Q 56 80 42 92")), O(parse("M 52 46 Q 66 58 56 70 Q 46 82 62 90")), ...bow(26, 15)],
      () => [O(line(8, 47, 92, 47)), O(line(8, 53, 92, 53)), ...bow(20, 12, 50)],
    ],
  },
  {
    id: "balloons",
    name: "בלונים",
    shapes: [
      () => balloon(50, 34, 20, 26, 40),
      () => [C(heart(50, 36, 22)), C(poly([47, 62, 53, 62, 50, 58])), O(path(sample(30, (t) => [50 + 2.5 * Math.sin(t * 4 * Math.PI), 62 + 34 * t])))],
      () => [...balloon(36, 32, 15, 19, 46), ...balloon(64, 32, 15, 19, 46)],
      () => [...balloon(34, 40, 13, 16, 40), ...balloon(66, 40, 13, 16, 40), ...balloon(50, 26, 13, 16, 54)],
      () => [
        C(parse("M 50 10 C 78 10 80 42 60 60 L 40 60 C 20 42 22 10 50 10 Z")),
        O(parse("M 50 10 Q 38 34 44 60")),
        O(parse("M 50 10 Q 62 34 56 60")),
        O(line(41, 60, 44, 74)),
        O(line(59, 60, 56, 74)),
        C(rect(42, 74, 16, 12)),
      ],
      () => rotParts(balloon(50, 34, 19, 25, 40), 50, 50, 14),
      () => [...balloon(50, 34, 20, 26, 40), O(path(arcPts(50, 34, 13, 18, 195, 250, 10)))],
    ],
  },
  {
    id: "butterflies",
    name: "פרפרים",
    shapes: [
      butterfly,
      () => [
        C(rpoly(flat([50, 46, 16, 22, 22, 52]), 0.18)),
        C(rpoly(flat([50, 46, 84, 22, 78, 52]), 0.18)),
        C(rpoly(flat([50, 50, 28, 78, 44, 74]), 0.2)),
        C(rpoly(flat([50, 50, 72, 78, 56, 74]), 0.2)),
        ...antennae(),
      ],
      () => [...butterfly(), C(circle(36, 40, 5)), C(circle(64, 40, 5)), C(circle(39, 62, 3.5)), C(circle(61, 62, 3.5))],
      () => scaleParts(butterfly(), 50, 54, 0.72),
      () => [C(ell(44, 40, 15, 22, -25)), C(ell(42, 64, 9, 13, -45)), O(line(52, 36, 58, 78)), O(parse("M 53 38 Q 54 24 62 18"))],
      () => [C(heart(32, 50, 18, -90)), C(heart(68, 50, 18, 90)), ...antennae()],
      () => [...scaleParts(butterfly(), 66, 28, 0.45), ...[[20, 60], [26, 68], [33, 74], [40, 80], [48, 83]].map(([x, y]) => S(circle(x, y, 1.8)))],
    ],
  },
  {
    id: "birds",
    name: "ציפורים",
    shapes: [
      () => [O(bird(50, 52, 26))],
      () => [O(bird(56, 36, 14)), O(bird(34, 58, 12)), O(bird(68, 64, 11))],
      () => [O(bird(36, 34, 11)), O(bird(62, 30, 12)), O(bird(50, 52, 12)), O(bird(76, 50, 10)), O(bird(30, 70, 10))],
      sideBird,
      () => [O(parse("M 12 38 Q 34 36 50 60 Q 66 36 88 38")), O(parse("M 40 46 Q 46 52 50 60 Q 54 52 60 46"))],
      () => [
        C(heart(50, 36, 12)),
        O(
          path(
            [30, 50, 70].flatMap((x, i) => {
              const p = sample(12, (t) => [x - 10 + 20 * t, 66 - 7 * Math.sin(Math.PI * t)] as Pt);
              return i ? p.slice(1) : p;
            }),
          ),
        ),
      ],
      () => [O(line(10, 76, 90, 68)), O(line(62, 71, 72, 84)), ...scaleParts(sideBird(), 50, 48, 0.75)],
    ],
  },
  {
    id: "drops",
    name: "טיפות",
    shapes: [
      () => [C(drop(50, 50, 40))],
      () => [C(drop(30, 56, 16)), C(drop(52, 62, 20)), C(drop(73, 40, 14))],
      () => [O(line(26, 18, 22, 30)), O(line(46, 14, 42, 26)), O(line(66, 20, 62, 32)), O(line(32, 46, 28, 58)), O(line(72, 50, 68, 62)), C(drop(50, 74, 10))],
      () => [C(drop(50, 50, 40)), O(path(arcPts(50, 64, 15, 15, 140, 195, 10)))],
      () => [C(ell(50, 80, 30, 6)), C(drop(50, 42, 13)), C(drop(36, 58, 8, -40)), C(drop(64, 58, 8, 40)), C(drop(27, 68, 6, -60)), C(drop(73, 68, 6, 60))],
      () => [C(drop(50, 50, 40, -35))],
      () => [C(drop(26, 22, 7)), C(drop(39, 22, 7)), C(drop(46, 48, 9)), C(drop(60, 48, 9)), C(drop(70, 76, 11))],
    ],
  },
  {
    id: "snowflakes",
    name: "פתיתי שלג",
    shapes: [
      () => flake(50, 50, 40, [0.78], 10),
      () => flake(50, 50, 40, [0.45, 0.78], 9),
      () => [C(circle(50, 50, 8)), ...flake(50, 50, 40, [0.62], 9)],
      () => [...flake(50, 50, 34), ...ring(6, (a) => C(rhombus(...polar(50, 50, 38, a), 3.5, 3.5)))],
      () => [...flake(50, 50, 34, [0.55], 8), ...ring(6, (a) => C(circle(...polar(50, 50, 38, a), 3)))],
      () => [C(ngon(50, 50, 6, 16, -90)), ...flake(50, 50, 40)],
      () => [...flake(32, 34, 14, [0.6], 5), ...flake(66, 30, 13, [0.6], 5), ...flake(52, 68, 15, [0.6], 5)],
    ],
  },
  {
    id: "gems",
    name: "אבני חן",
    shapes: [
      () => [C(rhombus(50, 50, 26, 40))],
      () => [C(poly([20, 40, 34, 24, 66, 24, 80, 40, 50, 80])), O(line(20, 40, 80, 40)), O(poly([34, 24, 42, 40, 50, 24, 58, 40, 66, 24], false)), O(poly([42, 40, 50, 80, 58, 40], false))],
      () => [C(poly([50, 8, 64, 22, 64, 78, 50, 92, 36, 78, 36, 22])), O(poly([36, 22, 50, 32, 64, 22], false)), O(line(50, 32, 50, 92))],
      () => [C(rhombus(40, 58, 18, 28)), C(star(72, 26, 4, 13, 3))],
      () => [C(ngon(50, 50, 8, 40, 22.5)), C(ngon(50, 50, 8, 24, 22.5)), ...ring(8, (a) => O(path([polar(50, 50, 24, a), polar(50, 50, 40, a)])), 22.5)],
      () => [C(heart(50, 50, 38)), O(line(22, 34, 78, 34)), O(poly([33, 34, 50, 88, 67, 34], false)), O(poly([44, 34, 50, 52, 56, 34], false))],
      () => [C(rhombus(30, 62, 10, 14)), C(rhombus(50, 36, 10, 14)), C(rhombus(70, 62, 10, 14))],
    ],
  },
  {
    id: "crowns",
    name: "כתרים",
    shapes: [
      () => [C(crown1())],
      () => [C(crown4())],
      crownBalls,
      () => [C(crown1()), O(line(18, 62, 82, 62)), C(circle(34, 68, 2.6)), C(circle(50, 68, 2.6)), C(circle(66, 68, 2.6))],
      () => [O(path(arcPts(50, 92, 38, 30, 200, 340))), O(path(arcPts(50, 98, 40, 30, 205, 335))), C(star(50, 44, 5, 9, 4)), C(drop(33, 52, 5)), C(drop(67, 52, 5))],
      () => rotParts(crownBalls(), 50, 52, -14),
      () => [C(poly([34, 50, 42, 62, 50, 48, 58, 62, 66, 50, 66, 76, 34, 76])), C(star(22, 38, 4, 10, 2.5)), C(star(78, 38, 4, 10, 2.5))],
    ],
  },
  {
    id: "music",
    name: "מוזיקה",
    shapes: [
      () => eighth(42, 76),
      () => [noteHead(32, 74), noteHead(66, 70), O(line(40, 72, 40, 26)), O(line(74, 68, 74, 22)), O(line(40, 26, 74, 22)), O(line(40, 33, 74, 29))],
      () => [noteHead(44, 74), O(line(52, 72, 52, 16))],
      () => [...eighth(26, 64, 0.6), ...eighth(48, 54, 0.6), ...eighth(70, 74, 0.6)],
      () => [...[30, 38, 46, 54, 62].map((y) => O(line(12, y, 88, y))), noteHead(38, 58), noteHead(62, 46), O(line(46, 56, 46, 22)), O(line(70, 44, 70, 14))],
      () => [...[22, 40, 58, 76].map((x) => noteHead(x, 74)), ...[30, 48, 66, 84].map((x) => O(line(x, 72, x, 30))), O(line(30, 30, 84, 30))],
      () => [...eighth(44, 76), C(star(24, 40, 4, 10, 2.5)), C(star(76, 26, 4, 12, 3))],
    ],
  },
  {
    id: "bubbles",
    name: "בועות דיבור",
    shapes: [
      () => [C(bubble(50, 44, 36, 26, 105, 125, [28, 88]))],
      () => [C(poly([16, 22, 84, 22, 84, 64, 40, 64, 30, 84, 32, 64, 16, 64]))],
      () => [C(cloud(52, 48, 72, 40, 4)), C(circle(28, 76, 5)), C(circle(20, 88, 3))],
      () => [C(bubble(48, 44, 36, 26, 55, 75, [78, 88]))],
      () => [C(star(50, 50, 14, 40, 30))],
      () => [C(poly([36, 70, 28, 92, 50, 78])), C(heart(50, 46, 34))],
      () => [C(bubble(40, 40, 27, 20, 100, 120, [22, 72])), C(bubble(64, 62, 22, 16, 55, 75, [82, 88]))],
    ],
  },
  {
    id: "marks",
    name: "סימנים והדגשות",
    shapes: [
      () => [O(poly([18, 52, 40, 76, 84, 22], false))],
      () => [O(path(sample(90, (t) => rotPt([50 + 36 * Math.cos(t * 2.3 * 2 * Math.PI) + 6 * t, 50 + 20 * Math.sin(t * 2.3 * 2 * Math.PI) - 5 * t], 50, 50, -12))))],
      () => [O(poly([14, 48, 84, 50, 22, 57, 82, 58], false))],
      () => [O(line(14, 46, 86, 44)), O(line(18, 54, 82, 53))],
      () => [O(poly([32, 18, 22, 18, 22, 82, 32, 82], false)), O(poly([68, 18, 78, 18, 78, 82, 68, 82], false))],
      () => [C(circle(36, 58, 8)), O(parse("M 44 58 Q 46 40 36 30")), C(circle(64, 58, 8)), O(parse("M 72 58 Q 74 40 64 30"))],
      () => ring(3, (a) => O(path([polar(50, 50, 38, a), polar(50, 50, 38, a + 180)])), -90),
    ],
  },
  {
    id: "confetti",
    name: "קונפטי",
    shapes: [
      () => [[26, 30, 4], [70, 26, 3], [56, 46, 5], [30, 70, 4], [76, 66, 3.5], [46, 80, 3]].map(([x, y, r]) => C(circle(x, y, r))),
      () => [[28, 28, 0], [62, 24, 40], [48, 50, 80], [24, 66, 20], [74, 60, 60], [56, 82, 10]].map(([x, y, r]) => C(ngon(x, y, 3, 6, r - 90))),
      () => [[20, 30], [56, 24], [30, 56], [64, 60], [36, 80]].map(([x, y]) => O(wave(x, x + 20, y, 3, 1.5))),
      () => [C(ngon(28, 28, 4, 6, 20)), C(ngon(66, 26, 3, 6, -60)), O(wave(40, 60, 52, 3, 1.5)), C(circle(26, 70, 4)), C(ngon(70, 70, 4, 5, 45)), S(circle(52, 84, 2.4))],
      () => [[26, 28], [66, 24], [46, 52], [24, 72], [72, 66]].map(([x, y], i) => O(spiral(x, y, 7, 1.2, i * 70))),
      () =>
        sample(16, (t) => {
          const a = t * 2 * Math.PI;
          return [50 + 2.2 * 16 * Math.sin(a) ** 3, 48 - 2.2 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))] as Pt;
        })
          .slice(0, -1)
          .map(([x, y]) => C(circle(x, y, 2.6))),
      () => [[28, 26], [68, 22], [50, 48], [24, 66], [74, 62], [48, 80]].map(([x, y]) => C(star(x, y, 5, 7, 3))),
    ],
  },
  {
    id: "objects",
    name: "חפצים קטנים",
    shapes: [
      () => [C(poly([34, 34, 40, 24, 58, 24, 64, 34])), C(rrect(16, 34, 68, 44, 6)), C(circle(50, 56, 14)), C(circle(50, 56, 8)), C(rect(70, 40, 8, 5))],
      () => [C(rect(14, 28, 72, 46)), O(poly([14, 28, 50, 56, 86, 28], false)), C(heart(50, 54, 6))],
      () => [C(rect(24, 44, 52, 44)), C(rect(20, 34, 60, 12)), O(line(50, 46, 50, 88)), C(loop(50, 34, 14, 10, -150)), C(loop(50, 34, 14, 10, -30))],
      () => [C(poly([18, 46, 50, 16, 82, 46])), C(rect(26, 46, 48, 42)), C(rect(44, 64, 12, 24)), C(rect(60, 54, 9, 9)), C(heart(50, 34, 5))],
      () => [C(poly([28, 58, 72, 58, 66, 90, 34, 90])), O(line(40, 58, 42, 90)), O(line(50, 58, 50, 90)), O(line(60, 58, 58, 90)), C(cloud(50, 52, 54, 26, 3)), C(circle(50, 31, 4)), O(line(51, 27, 55, 20))],
      () => [C(circle(24, 50, 12)), C(circle(24, 50, 5)), O(line(36, 50, 86, 50)), O(line(72, 50, 72, 58)), O(line(80, 50, 80, 60))],
      () => [C(poly([10, 48, 90, 18, 58, 84])), O(line(90, 18, 42, 58)), O(line(42, 58, 46, 74))],
    ],
  },
];

// ------------------------------------------------------------------ lookup
const cache = new Map<string, Part[]>();

/** key = "<family id>:<shape index 0..6>" */
export function doodleParts(key: string): Part[] | null {
  const hit = cache.get(key);
  if (hit) return hit;
  const [fam, idx] = key.split(":");
  const f = DOODLE_FAMILIES.find((x) => x.id === fam)?.shapes[Number(idx)];
  if (!f) return null;
  const parts = f();
  cache.set(key, parts);
  return parts;
}

/** catalogue number 1..1092: family, then style row, then shape */
export function doodleNumber(key: string, style: DoodleStyle) {
  const [fam, idx] = key.split(":");
  const fi = DOODLE_FAMILIES.findIndex((x) => x.id === fam);
  const si = DOODLE_STYLES.findIndex((s) => s.id === style);
  return fi * 42 + si * 7 + Number(idx) + 1;
}

/** shapes made only of lines are coloured through their line, not filled */
export const isOpenDoodle = (key: string) => !(doodleParts(key) ?? []).some((p) => p.k === "c");

export function toD(p: Path, sx = 1, sy = 1): string {
  return p
    .map((c) => {
      if (c[0] === "Z") return "Z";
      const n: number[] = [];
      for (let i = 1; i < c.length; i += 2) n.push(+((c[i] as number) * sx).toFixed(2), +((c[i + 1] as number) * sy).toFixed(2));
      return `${c[0]}${n.join(" ")}`;
    })
    .join("");
}

/** small deterministic wobble for the "sketch" style */
export function jitter(p: Path, seed: number, amt = 1.3): Path {
  let i = 0;
  return mapPath(p, (x, y) => {
    i++;
    const n1 = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    const n2 = Math.sin(i * 39.3468 + seed * 11.135) * 24634.6345;
    return [x + (n1 - Math.floor(n1) - 0.5) * 2 * amt, y + (n2 - Math.floor(n2) - 0.5) * 2 * amt];
  });
}

/**
 * Draw a doodle into a w×h box at the origin of a 2D canvas.
 * lw = base line width in pixels (the "bold" style doubles it).
 */
export function drawDoodle(
  c: CanvasRenderingContext2D,
  key: string,
  style: DoodleStyle,
  w: number,
  h: number,
  ink: string,
  fill: string,
  lw: number,
) {
  const parts = doodleParts(key);
  if (!parts) return;
  const sx = w / 100, sy = h / 100;
  const open = !parts.some((p) => p.k === "c");
  const width = style === "bold" ? lw * 2 : lw;
  const hasFill = !!fill && fill !== "transparent";
  const lineColor = style === "fill" && open && hasFill ? fill : ink;
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  parts.forEach((part, pi) => {
    const P = new Path2D(toD(style === "sketch" ? jitter(part.p, pi + 1) : part.p, sx, sy));
    if (part.k === "s") {
      c.fillStyle = lineColor;
      c.fill(P);
      return;
    }
    if (part.k === "c" && style === "fill" && hasFill) {
      c.fillStyle = fill;
      c.fill(P);
    }
    if (part.k === "c" && style === "hatch") {
      c.save();
      c.clip(P);
      const hatch = new Path2D();
      const step = Math.max(2.5, width * 2.6);
      for (let d = -h; d < w + h; d += step) {
        hatch.moveTo(d, h);
        hatch.lineTo(d + h, 0);
      }
      c.strokeStyle = ink;
      c.lineWidth = Math.max(0.5, width * 0.55);
      c.stroke(hatch);
      c.restore();
    }
    c.strokeStyle = lineColor;
    c.lineWidth = width;
    if (style === "dashed") c.setLineDash([width * 3, width * 2.4]);
    else if (style === "hatch" && open) c.setLineDash([0.01, width * 2.6]);
    else c.setLineDash([]);
    c.stroke(P);
    if (style === "sketch") {
      c.globalAlpha = 0.45;
      c.lineWidth = width * 0.6;
      c.stroke(new Path2D(toD(part.p, sx, sy)));
      c.globalAlpha = 1;
    }
  });
  c.setLineDash([]);
  c.restore();
}
