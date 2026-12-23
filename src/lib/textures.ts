"use client";
import type { TextureKind } from "./types";

const cache = new Map<string, HTMLCanvasElement>();
export const TEXTURE_TILE = 96;

function noise(ctx: CanvasRenderingContext2D, size: number, ink: string, amount: number, alpha: number) {
  ctx.fillStyle = ink;
  let s = 12345;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < amount; i++) {
    ctx.globalAlpha = alpha * r();
    ctx.fillRect(r() * size, r() * size, 1 + r(), 1 + r());
  }
  ctx.globalAlpha = 1;
}

/** Creates (and caches) a seamless pattern tile for Konva's fillPatternImage. */
export function textureTile(kind: TextureKind, color: string, ink: string): HTMLCanvasElement {
  const key = `${kind}|${color}|${ink}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const S = TEXTURE_TILE;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  switch (kind) {
    case "linen":
      ctx.globalAlpha = 0.09;
      for (let i = 0; i < S; i += 3) {
        ctx.fillRect(0, i, S, 1);
        ctx.fillRect(i, 0, 1, S);
      }
      ctx.globalAlpha = 1;
      noise(ctx, S, ink, 500, 0.12);
      break;
    case "dots":
      ctx.globalAlpha = 0.35;
      for (let y = 0; y < S; y += 16)
        for (let x = 0; x < S; x += 16) {
          ctx.beginPath();
          ctx.arc(x + ((y / 16) % 2 ? 8 : 0) + 4, y + 4, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      ctx.globalAlpha = 1;
      break;
    case "paper":
      noise(ctx, S, ink, 1600, 0.1);
      break;
    case "kraft":
      noise(ctx, S, ink, 2600, 0.18);
      ctx.globalAlpha = 0.06;
      for (let i = 0; i < 14; i++) ctx.fillRect(0, (i * 37) % S, S, 1);
      ctx.globalAlpha = 1;
      break;
    case "grid":
      ctx.globalAlpha = 0.18;
      ctx.lineWidth = 1;
      for (let i = 0; i <= S; i += 24) {
        ctx.beginPath();
        ctx.moveTo(i + 0.5, 0);
        ctx.lineTo(i + 0.5, S);
        ctx.moveTo(0, i + 0.5);
        ctx.lineTo(S, i + 0.5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    case "stripes":
      ctx.globalAlpha = 0.12;
      ctx.lineWidth = 10;
      for (let i = -S; i < S * 2; i += 24) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + S, S);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
  }
  cache.set(key, c);
  return c;
}

export const TEXTURE_OPTIONS: { id: TextureKind; label: string; color: string; ink: string }[] = [
  { id: "linen", label: "פשתן", color: "#f1ebe0", ink: "#7a6a55" },
  { id: "paper", label: "נייר", color: "#faf7f1", ink: "#8b7d6b" },
  { id: "kraft", label: "קרפט", color: "#cdb38f", ink: "#5a4430" },
  { id: "dots", label: "נקודות", color: "#f7f2ea", ink: "#b08d57" },
  { id: "grid", label: "משבצות", color: "#fbfaf6", ink: "#6b7c6a" },
  { id: "stripes", label: "פסים", color: "#f4efe7", ink: "#c96f53" },
];
