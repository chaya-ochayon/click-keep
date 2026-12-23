import type { ClipShape, Crop, ImageObject, ShapeKind } from "./types";

/** Minimal 2D path context shared by Konva.Context and CanvasRenderingContext2D */
export interface PathCtx {
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  arc(x: number, y: number, r: number, a0: number, a1: number, ccw?: boolean): void;
  arcTo(x1: number, y1: number, x2: number, y2: number, r: number): void;
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void;
  bezierCurveTo(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): void;
  rect(x: number, y: number, w: number, h: number): void;
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Source-pixel crop rectangle that makes the image COVER a w×h box (no stretching). */
export function coverCrop(natW: number, natH: number, boxW: number, boxH: number, crop: Crop) {
  const boxAspect = Math.max(boxW, 1e-6) / Math.max(boxH, 1e-6);
  const srcAspect = natW / natH;
  let cw: number, ch: number;
  if (srcAspect > boxAspect) {
    ch = natH;
    cw = natH * boxAspect;
  } else {
    cw = natW;
    ch = natW / boxAspect;
  }
  const z = Math.max(1, crop.zoom);
  cw /= z;
  ch /= z;
  const x = clamp(crop.fx * natW - cw / 2, 0, natW - cw);
  const y = clamp(crop.fy * natH - ch / 2, 0, natH - ch);
  return { x, y, width: cw, height: ch };
}

/** deterministic pseudo random generator (so decorative edges are stable) */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function roundRectPath(ctx: PathCtx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function ellipsePath(ctx: PathCtx, cx: number, cy: number, rx: number, ry: number) {
  const k = 0.5522848;
  ctx.moveTo(cx + rx, cy);
  ctx.bezierCurveTo(cx + rx, cy + ry * k, cx + rx * k, cy + ry, cx, cy + ry);
  ctx.bezierCurveTo(cx - rx * k, cy + ry, cx - rx, cy + ry * k, cx - rx, cy);
  ctx.bezierCurveTo(cx - rx, cy - ry * k, cx - rx * k, cy - ry, cx, cy - ry);
  ctx.bezierCurveTo(cx + rx * k, cy - ry, cx + rx, cy - ry * k, cx + rx, cy);
  ctx.closePath();
}

/** Traces a clipping shape inside the box (x,y,w,h). Does NOT call beginPath. */
export function traceClip(ctx: PathCtx, shape: ClipShape, x: number, y: number, w: number, h: number, radius: number) {
  switch (shape) {
    case "circle": {
      const r = Math.min(w, h) / 2;
      ellipsePath(ctx, x + w / 2, y + h / 2, r, r);
      return;
    }
    case "ellipse":
      ellipsePath(ctx, x + w / 2, y + h / 2, w / 2, h / 2);
      return;
    case "arch": {
      const r = Math.min(w / 2, h);
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + r);
      ctx.arc(x + w / 2, y + r, w / 2, Math.PI, 0, false);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      return;
    }
    case "hexagon": {
      const d = Math.min(w * 0.25, h * 0.5);
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + w - d, y);
      ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(x + w - d, y + h);
      ctx.lineTo(x + d, y + h);
      ctx.lineTo(x, y + h / 2);
      ctx.closePath();
      return;
    }
    case "diamond":
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w, y + h / 2);
      ctx.lineTo(x + w / 2, y + h);
      ctx.lineTo(x, y + h / 2);
      ctx.closePath();
      return;
    case "wave": {
      const amp = Math.min(h * 0.05, w * 0.05);
      const waves = Math.max(2, Math.round(w / Math.max(h, 1) * 2.5));
      const step = w / (waves * 2);
      ctx.moveTo(x, y + amp);
      for (let i = 0; i < waves * 2; i++) {
        const sx = x + i * step;
        ctx.quadraticCurveTo(sx + step / 2, y + (i % 2 ? amp * 2 : 0), sx + step, y + amp);
      }
      ctx.lineTo(x + w, y + h - amp);
      for (let i = 0; i < waves * 2; i++) {
        const sx = x + w - i * step;
        ctx.quadraticCurveTo(sx - step / 2, y + h - (i % 2 ? amp * 2 : 0), sx - step, y + h - amp);
      }
      ctx.closePath();
      return;
    }
    case "torn": {
      const r = rng(Math.round(w * 7 + h * 13));
      const j = Math.min(w, h) * 0.025;
      const n = 28;
      ctx.moveTo(x + r() * j, y + r() * j);
      for (let i = 1; i <= n; i++) ctx.lineTo(x + (w * i) / n, y + r() * j);
      for (let i = 1; i <= n; i++) ctx.lineTo(x + w - r() * j, y + (h * i) / n);
      for (let i = 1; i <= n; i++) ctx.lineTo(x + w - (w * i) / n, y + h - r() * j);
      for (let i = 1; i < n; i++) ctx.lineTo(x + r() * j, y + h - (h * i) / n);
      ctx.closePath();
      return;
    }
    case "blob": {
      const cx = x + w / 2, cy = y + h / 2;
      const radii = [1, 0.9, 0.97, 0.86, 1, 0.92, 0.95, 0.88];
      const pts = radii.map((k, i) => {
        const a = (i / radii.length) * Math.PI * 2;
        return [cx + Math.cos(a) * (w / 2) * k, cy + Math.sin(a) * (h / 2) * k];
      });
      const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const start = mid(pts[pts.length - 1], pts[0]);
      ctx.moveTo(start[0], start[1]);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const m = mid(p, pts[(i + 1) % pts.length]);
        ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
      }
      ctx.closePath();
      return;
    }
    default:
      roundRectPath(ctx, x, y, w, h, radius);
  }
}

/** Fill/stroke helpers for decorative shapes. Returns "fill" | "stroke" | "both" hint. */
export function traceShape(ctx: PathCtx, kind: ShapeKind, w: number, h: number, radius: number): "fill" | "stroke" | "both" {
  switch (kind) {
    case "rect":
      roundRectPath(ctx, 0, 0, w, h, radius);
      return "both";
    case "circle":
      ellipsePath(ctx, w / 2, h / 2, w / 2, h / 2);
      return "both";
    case "arch":
      traceClip(ctx, "arch", 0, 0, w, h, 0);
      return "both";
    case "marks": {
      // four corner marks (photo-mount style)
      const l = Math.min(w, h) * 0.08;
      ctx.moveTo(0, l); ctx.lineTo(0, 0); ctx.lineTo(l, 0);
      ctx.moveTo(w - l, 0); ctx.lineTo(w, 0); ctx.lineTo(w, l);
      ctx.moveTo(w, h - l); ctx.lineTo(w, h); ctx.lineTo(w - l, h);
      ctx.moveTo(l, h); ctx.lineTo(0, h); ctx.lineTo(0, h - l);
      return "stroke";
    }
    case "line":
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      return "stroke";
    case "diamond":
      traceClip(ctx, "diamond", 0, 0, w, h, 0);
      return "both";
    case "star": {
      const cx = w / 2, cy = h / 2;
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const k = i % 2 ? 0.42 : 1;
        const px = cx + Math.cos(a) * (w / 2) * k;
        const py = cy + Math.sin(a) * (h / 2) * k + h * 0.04;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      return "both";
    }
    case "heart": {
      ctx.moveTo(w / 2, h * 0.92);
      ctx.bezierCurveTo(w * 0.05, h * 0.62, -w * 0.02, h * 0.2, w * 0.28, h * 0.1);
      ctx.bezierCurveTo(w * 0.42, h * 0.05, w * 0.5, h * 0.2, w / 2, h * 0.27);
      ctx.bezierCurveTo(w * 0.5, h * 0.2, w * 0.58, h * 0.05, w * 0.72, h * 0.1);
      ctx.bezierCurveTo(w * 1.02, h * 0.2, w * 0.95, h * 0.62, w / 2, h * 0.92);
      ctx.closePath();
      return "both";
    }
    case "divider": {
      const cy = h / 2, d = Math.min(h * 0.45, w * 0.04);
      ctx.moveTo(0, cy);
      ctx.lineTo(w / 2 - d * 1.8, cy);
      ctx.moveTo(w / 2 + d * 1.8, cy);
      ctx.lineTo(w, cy);
      ctx.moveTo(w / 2, cy - d);
      ctx.lineTo(w / 2 + d, cy);
      ctx.lineTo(w / 2, cy + d);
      ctx.lineTo(w / 2 - d, cy);
      ctx.closePath();
      return "stroke";
    }
    case "flourish": {
      const cy = h / 2;
      // centre leaf
      ctx.moveTo(w * 0.42, cy);
      ctx.bezierCurveTo(w * 0.46, cy - h * 0.45, w * 0.54, cy - h * 0.45, w * 0.58, cy);
      ctx.bezierCurveTo(w * 0.54, cy + h * 0.45, w * 0.46, cy + h * 0.45, w * 0.42, cy);
      // left scroll
      ctx.moveTo(w * 0.42, cy);
      ctx.bezierCurveTo(w * 0.3, cy - h * 0.5, w * 0.18, cy + h * 0.45, w * 0.08, cy);
      ctx.bezierCurveTo(w * 0.05, cy - h * 0.18, w * 0.11, cy - h * 0.3, w * 0.14, cy - h * 0.08);
      ctx.moveTo(w * 0.08, cy);
      ctx.lineTo(0, cy);
      // right scroll
      ctx.moveTo(w * 0.58, cy);
      ctx.bezierCurveTo(w * 0.7, cy - h * 0.5, w * 0.82, cy + h * 0.45, w * 0.92, cy);
      ctx.bezierCurveTo(w * 0.95, cy - h * 0.18, w * 0.89, cy - h * 0.3, w * 0.86, cy - h * 0.08);
      ctx.moveTo(w * 0.92, cy);
      ctx.lineTo(w, cy);
      return "stroke";
    }
    case "corner": {
      // ornament for the top-right corner (RTL reading start); rotate for others
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h);
      ctx.moveTo(w * 0.15, h * 0.12);
      ctx.lineTo(w * 0.88, h * 0.12);
      ctx.lineTo(w * 0.88, h * 0.85);
      ctx.moveTo(w * 0.88, h * 0.12);
      ctx.bezierCurveTo(w * 0.55, h * 0.2, w * 0.62, h * 0.5, w * 0.72, h * 0.32);
      ctx.bezierCurveTo(w * 0.8, h * 0.2, w * 0.66, h * 0.12, w * 0.62, h * 0.24);
      return "stroke";
    }
    case "dots": {
      const r = Math.min(w, h) * 0.03 + 0.5;
      const rnd = rng(Math.round(w * 3 + h));
      for (let i = 0; i < 26; i++) {
        const px = rnd() * w, py = rnd() * h, pr = r * (0.5 + rnd());
        ctx.moveTo(px + pr, py);
        ctx.arc(px, py, pr, 0, Math.PI * 2);
      }
      return "fill";
    }
    case "wave-band": {
      const amp = h * 0.18;
      ctx.moveTo(0, h);
      ctx.lineTo(0, amp);
      ctx.bezierCurveTo(w * 0.25, -amp * 0.6, w * 0.4, amp * 2.4, w * 0.62, amp);
      ctx.bezierCurveTo(w * 0.8, 0, w * 0.9, amp * 0.6, w, amp * 0.4);
      ctx.lineTo(w, h);
      ctx.closePath();
      return "fill";
    }
    case "doodle":
      // drawn by drawDoodle (lib/doodles); this is only its bounding box
      ctx.rect(0, 0, w, h);
      return "stroke";
    case "sprockets":
      // handled specially (strip + holes)
      ctx.rect(0, 0, w, h);
      return "fill";
  }
}

// ---------------------------------------------------------------- free crop
/** which frame edges a crop handle moves: -1 = left / top, 1 = right / bottom, 0 = none */
export interface CropHandle {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

/** The photo area inside its object (the paper margins are around it), in px from the object's corner. */
export function photoArea(o: ImageObject, W: number, H: number) {
  const unit = Math.min(W, H);
  const m = o.edge ? null : o.matte;
  const pad = m ? m.pad * unit : 0, bottom = m ? m.bottom * unit : 0;
  return { x: pad, y: pad, w: Math.max(1, o.w * W - pad * 2), h: Math.max(1, o.h * H - pad - bottom), pad, bottom };
}

/**
 * Crop without keeping proportions: the photo stays where it is, at the same scale, and only
 * the dragged edges of its frame move (never beyond the photo itself).
 * dx, dy = pointer movement in page px.
 */
export function freeCrop(o: ImageObject, W: number, H: number, natW: number, natH: number, handle: CropHandle, dx: number, dy: number): Pick<ImageObject, "x" | "y" | "w" | "h" | "crop"> {
  const a = photoArea(o, W, H);
  const c = coverCrop(natW, natH, a.w, a.h, o.crop);
  const s = a.w / c.width; // page px per photo px
  const full = { l: a.x - c.x * s, t: a.y - c.y * s };
  const rad = (o.rotation * Math.PI) / 180, cos = Math.cos(rad), sin = Math.sin(rad);
  const lx = dx * cos + dy * sin, ly = dy * cos - dx * sin; // movement along the object's own axes
  const minSize = 12;
  let l = a.x, t = a.y, r = a.x + a.w, b = a.y + a.h;
  if (handle.x < 0) l = clamp(l + lx, full.l, r - minSize);
  if (handle.x > 0) r = clamp(r + lx, l + minSize, full.l + natW * s);
  if (handle.y < 0) t = clamp(t + ly, full.t, b - minSize);
  if (handle.y > 0) b = clamp(b + ly, t + minSize, full.t + natH * s);

  const cw = (r - l) / s, ch = (b - t) / s;
  const zoom = coverCrop(natW, natH, r - l, b - t, { zoom: 1, fx: 0.5, fy: 0.5 }).width / cw;
  // the object turns around its centre, so the centre's shift is rotated with it
  const w = r - l + a.pad * 2, h = b - t + a.pad + a.bottom;
  const sx = l - a.pad + w / 2 - (o.w * W) / 2, sy = t - a.pad + h / 2 - (o.h * H) / 2;
  const cx = (o.x + o.w / 2) * W + sx * cos - sy * sin, cy = (o.y + o.h / 2) * H + sx * sin + sy * cos;
  return {
    x: (cx - w / 2) / W,
    y: (cy - h / 2) / H,
    w: w / W,
    h: h / H,
    crop: { zoom: Math.max(1, zoom), fx: ((l - full.l) / s + cw / 2) / natW, fy: ((t - full.t) / s + ch / 2) / natH },
  };
}
