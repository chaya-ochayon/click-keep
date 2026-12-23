"use client";
import { nanoid } from "nanoid";
import { ACCEPTED_TYPES, MAX_FILE_MB, PREVIEW_MAX_PX } from "./constants";
import { registerRuntime, saveImage } from "./storage";
import type { RuntimeImage, StoredImage } from "./types";

export class UploadError extends Error {
  constructor(public fileName: string, message: string) {
    super(message);
  }
}

/** Validates, measures and stores a file. The original bytes are kept untouched. */
export async function ingestFile(file: File): Promise<RuntimeImage> {
  const lower = file.name.toLowerCase();
  if (!ACCEPTED_TYPES.includes(file.type)) {
    const heic = lower.endsWith(".heic") || lower.endsWith(".heif");
    throw new UploadError(file.name, heic ? "קובצי HEIC אינם נתמכים – יש להמיר ל-JPG" : "סוג קובץ שאינו נתמך");
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    throw new UploadError(file.name, `הקובץ גדול מ-${MAX_FILE_MB}MB`);
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
  } catch {
    throw new UploadError(file.name, "לא ניתן לפענח את התמונה");
  }
  const { width, height } = bitmap;
  const scale = Math.min(1, PREVIEW_MAX_PX / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const preview: Blob = await new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("preview"))), "image/jpeg", 0.88),
  );
  const meta: StoredImage = {
    id: nanoid(10),
    name: file.name,
    type: file.type,
    size: file.size,
    width,
    height,
    createdAt: Date.now(),
  };
  await saveImage(meta, file, preview);
  return registerRuntime(meta, file, preview);
}

// ---------- HTMLImageElement cache for canvas rendering ----------
const elCache = new Map<string, Promise<HTMLImageElement>>();

export function loadElement(url: string): Promise<HTMLImageElement> {
  let p = elCache.get(url);
  if (!p) {
    p = new Promise((res, rej) => {
      const el = new Image();
      el.decoding = "async";
      el.onload = () => res(el);
      el.onerror = rej;
      el.src = url;
    });
    elCache.set(url, p);
  }
  return p;
}

export function formatBytes(n: number) {
  if (n < 1024 * 1024) return `${Math.round(n / 1024)}KB`;
  return `${(n / 1024 / 1024).toFixed(1)}MB`;
}
