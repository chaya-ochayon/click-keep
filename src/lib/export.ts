"use client";
import type Konva from "konva";
import { coverCrop } from "./geometry";
import { MIN_PRINT_DPI } from "./constants";
import type { ImageObject, PageDesign, PageSettings, RuntimeImage } from "./types";

export type ExportFormat = "png" | "jpeg" | "pdf";

export const DPI_OPTIONS = [
  { dpi: 96, label: "מסך / שיתוף דיגיטלי · 96 DPI" },
  { dpi: 150, label: "הדפסה ביתית · 150 DPI" },
  { dpi: 300, label: "דפוס מקצועי · 300 DPI" },
];

export function pixelSize(page: PageSettings, dpi: number) {
  return {
    w: Math.round((page.widthCm / 2.54) * dpi),
    h: Math.round((page.heightCm / 2.54) * dpi),
  };
}

/** Effective print resolution of every placed photo – used for low-quality warnings. */
export function qualityReport(design: PageDesign, page: PageSettings, images: Record<string, RuntimeImage>) {
  return design.objects
    .filter((o): o is ImageObject => o.type === "image" && !!o.imageId && !!images[o.imageId])
    .map((o) => {
      const img = images[o.imageId!];
      const boxWcm = o.w * page.widthCm, boxHcm = o.h * page.heightCm;
      const c = coverCrop(img.width, img.height, boxWcm, boxHcm, o.crop);
      const dpi = Math.round(c.width / (boxWcm / 2.54));
      return { id: o.id, name: img.name, dpi, low: dpi < MIN_PRINT_DPI };
    });
}

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("export failed"))), type, q));

export const safeFileName = (name: string) =>
  name.replace(/[^\p{L}\p{N} ._-]/gu, "").replace(/\s+/g, " ").trim() || "album-page";

/** Render a stage at full print resolution. */
export function renderStage(stage: Konva.Stage, page: PageSettings, dpi: number) {
  const target = pixelSize(page, dpi);
  return stage.toCanvas({ pixelRatio: target.w / stage.width() }) as HTMLCanvasElement;
}

export async function downloadImage(canvas: HTMLCanvasElement, format: "png" | "jpeg", baseName: string) {
  const safe = safeFileName(baseName);
  if (format === "png") return download(await toBlob(canvas, "image/png"), `${safe}.png`);
  return download(await toBlob(canvas, "image/jpeg", 0.95), `${safe}.jpg`);
}

/** Multi-page PDF builder: pages are added one by one so big albums never hold every canvas in memory. */
export async function createPdf(page: PageSettings) {
  const { jsPDF } = await import("jspdf");
  const wMm = page.widthCm * 10, hMm = page.heightCm * 10;
  const pdf = new jsPDF({ unit: "mm", format: [wMm, hMm], orientation: wMm > hMm ? "landscape" : "portrait", compress: true });
  let pages = 0;
  return {
    add(canvas: HTMLCanvasElement) {
      if (pages++) pdf.addPage([wMm, hMm], wMm > hMm ? "landscape" : "portrait");
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, wMm, hMm, undefined, "FAST");
    },
    save(baseName: string) {
      const safe = safeFileName(baseName);
      pdf.setProperties({ title: safe, creator: "Click & Keep" });
      download(pdf.output("blob"), `${safe}.pdf`);
    },
  };
}

/** One page/spread as a file blob in the chosen format (PDF = a one-page PDF in physical size). */
export async function canvasToFile(canvas: HTMLCanvasElement, page: PageSettings, format: ExportFormat): Promise<{ blob: Blob; ext: string }> {
  if (format === "png") return { blob: await toBlob(canvas, "image/png"), ext: "png" };
  if (format === "jpeg") return { blob: await toBlob(canvas, "image/jpeg", 0.95), ext: "jpg" };
  const { jsPDF } = await import("jspdf");
  const wMm = page.widthCm * 10, hMm = page.heightCm * 10;
  const pdf = new jsPDF({ unit: "mm", format: [wMm, hMm], orientation: wMm > hMm ? "landscape" : "portrait", compress: true });
  pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, wMm, hMm, undefined, "FAST");
  return { blob: pdf.output("blob"), ext: "pdf" };
}

/** Where the files of a whole-album export go. */
export interface AlbumSink {
  write(fileName: string, blob: Blob): Promise<void>;
  /** finishes the export; returns a short message for the user */
  close(): Promise<string>;
}

type DirHandle = {
  getDirectoryHandle(name: string, o: { create: boolean }): Promise<DirHandle>;
  getFileHandle(name: string, o: { create: boolean }): Promise<{ createWritable(): Promise<{ write(b: Blob): Promise<void>; close(): Promise<void> }> }>;
};

/**
 * A folder named after the album, holding every spread as its own file.
 * Chrome/Edge: the user picks a location and the folder is created there.
 * Other browsers: a ZIP file that contains the folder.
 * Must be called from a click (the folder picker needs a user gesture). Returns null if the user cancelled.
 */
export async function openAlbumSink(albumName: string): Promise<AlbumSink | null> {
  const folderName = safeFileName(albumName);
  const picker = (window as unknown as { showDirectoryPicker?: (o: object) => Promise<DirHandle> }).showDirectoryPicker;
  if (picker) {
    let root: DirHandle;
    try {
      root = await picker.call(window, { id: "album-export", mode: "readwrite", startIn: "downloads" });
    } catch (e) {
      if ((e as Error).name === "AbortError") return null;
      throw e;
    }
    const dir = await root.getDirectoryHandle(folderName, { create: true });
    return {
      async write(fileName, blob) {
        const w = await (await dir.getFileHandle(fileName, { create: true })).createWritable();
        await w.write(blob);
        await w.close();
      },
      async close() {
        return `האלבום נשמר בתיקייה "${folderName}" ✓`;
      },
    };
  }
  const { ZipWriter } = await import("./zip");
  const zip = new ZipWriter();
  return {
    write: (fileName, blob) => zip.add(`${folderName}/${fileName}`, blob),
    async close() {
      download(zip.finish(), `${folderName}.zip`);
      return `ירד קובץ ZIP עם התיקייה "${folderName}" ✓`;
    },
  };
}
