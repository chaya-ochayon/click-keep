import Konva from "konva";

/** blur strength 1 = a gaussian blur of this fraction of the page's shorter side */
export const BLUR_MAX = 0.03;

const WORK_RADIUS = 10;

/**
 * The cropped photo, blurred. Strong blurs are computed on a smaller bitmap (there is no
 * detail left to lose), so a 300-DPI export is as quick as the screen and looks the same.
 */
export function blurredCanvas(source: CanvasImageSource, crop: { x: number; y: number; width: number; height: number }, cw: number, ch: number, radius: number): HTMLCanvasElement {
  const k = Math.min(1, WORK_RADIUS / radius);
  const w = Math.max(1, Math.round(cw * k)), h = Math.max(1, Math.round(ch * k)), r = radius * k;
  // the photo is continued beyond its borders, otherwise the blur would fade them out
  const pad = Math.ceil(r * 3);
  const wide = document.createElement("canvas");
  wide.width = w + pad * 2;
  wide.height = h + pad * 2;
  const g = wide.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, wide.width, wide.height);
  g.drawImage(source, crop.x, crop.y, crop.width, crop.height, pad, pad, w, h);
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const o = out.getContext("2d")!;
  if ("filter" in o) {
    o.filter = `blur(${r}px)`;
  } else {
    // Safari has no canvas filters
    const data = g.getImageData(0, 0, wide.width, wide.height);
    const soften = Konva.Filters.Blur as (this: { blurRadius(): number }, data: ImageData) => void;
    soften.call({ blurRadius: () => Math.round(r * 2) }, data);
    g.putImageData(data, 0, 0);
  }
  (o as CanvasRenderingContext2D).drawImage(wide, -pad, -pad);
  wide.width = wide.height = 0; // free memory
  return out;
}
