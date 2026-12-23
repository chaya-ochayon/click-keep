// Horizontal flip of a page LAYOUT: everything moves to the mirrored place, but
// photos and texts themselves are never mirrored (faces and letters stay as they are).
import type { EditorObject, PageDesign } from "./types";

/** doodles whose drawing has a correct reading direction (music notes, check marks) – moved, not mirrored */
const KEEP_DRAWING = /^(music|marks):/;

const normalize = (deg: number) => {
  const r = ((deg % 360) + 360) % 360;
  return r > 180 ? r - 360 : r;
};

/** Mirrored tilt. A photo / text standing on its side (about ±90°) keeps facing the same way. */
function flipTilt(deg: number): number {
  const r = normalize(deg);
  const side = r > 0 ? 90 : -90;
  return Math.abs(r - side) <= 15 ? 2 * side - r : r === 0 ? 0 : -r;
}

/** Mirrors one object inside the strip [from, to] of the page (fractions of the page width). */
function flipObject(o: EditorObject, from: number, to: number): EditorObject {
  const x = from + to - o.x - o.w;
  if (o.type === "image") return { ...o, x, rotation: flipTilt(o.rotation) };
  if (o.type === "text") {
    const align = o.align === "right" ? "left" : o.align === "left" ? "right" : "center";
    return { ...o, x, rotation: flipTilt(o.rotation), align };
  }
  if (o.kind === "doodle" && KEEP_DRAWING.test(o.doodle ?? "")) return { ...o, x, rotation: flipTilt(o.rotation) };
  // ornaments (corners, waves, branches…) are part of the layout, so their drawing is mirrored too
  return { ...o, x, rotation: normalize(-o.rotation), flipX: !o.flipX };
}

/**
 * Flips the whole design right <-> left. Flipping twice gives the original back.
 * `halves` (album cover): each sheet is flipped within itself, so the front cover stays the front;
 * objects lying across the fold are mirrored over the whole width.
 */
export function flipDesign(d: PageDesign, halves = false): PageDesign {
  const background = d.background.type === "gradient" ? { ...d.background, angle: (540 - d.background.angle) % 360 } : d.background;
  const objects = d.objects.map((o) => {
    const crossesFold = o.x < 0.49 && o.x + o.w > 0.51;
    if (!halves || crossesFold) return flipObject(o, 0, 1);
    return o.x + o.w / 2 >= 0.5 ? flipObject(o, 0.5, 1) : flipObject(o, 0, 0.5);
  });
  return { background, objects };
}
