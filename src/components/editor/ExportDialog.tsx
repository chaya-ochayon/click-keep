"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { DPI_OPTIONS, canvasToFile, createPdf, downloadImage, openAlbumSink, pixelSize, qualityReport, renderStage, type AlbumSink, type ExportFormat } from "@/lib/export";
import { canvasPage, isAlbum, sheetPage, spreadLabel } from "@/lib/album";
import { MIN_PRINT_DPI, dims, ltr } from "@/lib/constants";
import { syncedProject, useEditor } from "@/store/editor";
import { PageCanvas, type PageCanvasHandle } from "../render/PageCanvas";
import { Icon } from "../ui/Icon";

const FORMATS: { id: ExportFormat; label: string; note: string }[] = [
  { id: "png", label: "PNG", note: "ללא דחיסה, לשימוש דיגיטלי ולדפוס" },
  { id: "jpeg", label: "JPEG", note: "קובץ קל יותר לשיתוף" },
  { id: "pdf", label: "PDF", note: "להדפסה, במידות הפיזיות של העמוד" },
];

export function ExportDialog({ onClose, onBeforeExport }: { onClose: () => void; onBeforeExport: () => Promise<void> }) {
  const { project, images } = useEditor();
  const [format, setFormat] = useState<ExportFormat>("pdf");
  const [dpi, setDpi] = useState(300);
  const [state, setState] = useState<"idle" | "rendering" | "done" | "error">("idle");
  // an album downloads whole (into a folder) by default
  const [scope, setScope] = useState<"current" | "all">(() => (project && isAlbum(project.page) ? "all" : "current"));
  // whole-album folder: one file per page (spreads are cut at the fold) or one per spread
  const [split, setSplit] = useState<"pages" | "spreads">("pages");
  // render queue: indices of album spreads (or [-1] = the page being edited)
  const [queue, setQueue] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  const pdfRef = useRef<Awaited<ReturnType<typeof createPdf>> | null>(null);
  const sinkRef = useRef<AlbumSink | null>(null);
  const [doneMsg, setDoneMsg] = useState("");
  const ref = useRef<PageCanvasHandle>(null);
  const album = !!project && isAlbum(project.page);
  const page = project ? canvasPage(project.page) : null;

  const onReady = useCallback(async () => {
    const stage = ref.current?.stage();
    if (!stage || !project || !page) return;
    try {
      const idx = queue[pos];
      const canvas = renderStage(stage, page, dpi);
      if (sinkRef.current) {
        // whole album → one file per spread inside the album folder
        if (split === "pages") {
          for (const f of pageFiles(idx, project.page.pageCount ?? 2)) {
            const half = halfCanvas(canvas, f.side);
            const { blob, ext } = await canvasToFile(half, sheetPage(project.page), format);
            half.width = half.height = 0;
            await sinkRef.current.write(`${f.name}.${ext}`, blob);
          }
        } else {
          const { blob, ext } = await canvasToFile(canvas, page, format);
          await sinkRef.current.write(`${String(pos).padStart(2, "0")} ${spreadLabel(idx)}.${ext}`, blob);
        }
      } else if (format === "pdf") {
        pdfRef.current ??= await createPdf(page);
        pdfRef.current.add(canvas);
      } else {
        await downloadImage(canvas, format, project.name);
      }
      canvas.width = canvas.height = 0; // free memory early
      if (pos + 1 < queue.length) return setPos(pos + 1);
      pdfRef.current?.save(project.name);
      pdfRef.current = null;
      setDoneMsg(sinkRef.current ? await sinkRef.current.close() : "הקובץ ירד בהצלחה ✓");
      sinkRef.current = null;
      setState("done");
    } catch (e) {
      console.error(e);
      pdfRef.current = null;
      sinkRef.current = null;
      setState("error");
    }
  }, [project, page, dpi, format, queue, pos, split]);

  // the files are down: show the message for a moment and close
  useEffect(() => {
    if (state !== "done") return;
    const t = setTimeout(onClose, 1400);
    return () => clearTimeout(t);
  }, [state, onClose]);

  if (!project || !page) return null;
  const all = syncedProject(project);
  const designAt = (i: number) => (i < 0 || !all.spreads ? project.design : all.spreads[i]);
  const px = pixelSize(page, dpi);
  const report = qualityReport(project.design, page, images);
  const low = report.filter((r) => r.dpi < Math.min(dpi, MIN_PRINT_DPI) || (dpi >= 300 && r.low));
  const empty = project.design.objects.filter((o) => o.type === "image" && !o.imageId).length;
  const tooBig = px.w * px.h > 140_000_000;
  // render base: 1000px on the long side, then scaled up by pixelRatio on export
  const aspect = page.widthCm / page.heightCm;
  const base = aspect >= 1 ? { w: 1000, h: Math.round(1000 / aspect) } : { w: Math.round(1000 * aspect), h: 1000 };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-card p-6 shadow-2xl" onMouseDown={(e) => e.stopPropagation()} style={{ animation: "fadeUp .25s both" }}>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">{album ? "הורדת האלבום" : "הורדת העמוד"}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="סגירה">
            <Icon name="x" />
          </button>
        </div>

        {album && (
          <>
            <p className="label">מה להוריד</p>
            <div className="mb-5 grid grid-cols-2 gap-2">
              {(
                [
                  ["current", `${spreadLabel(project.active ?? 0)} בלבד`],
                  ["all", `כל האלבום לתיקייה · ${all.spreads?.length ?? 1} כפולות`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setScope(id)}
                  className={`rounded-xl border p-3 text-right text-sm transition ${scope === id ? "border-ink bg-paper font-bold" : "border-line hover:border-ink-3"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        )}

        {album && scope === "all" && (
          <div className="-mt-3 mb-5 grid grid-cols-2 gap-2">
            {(
              [
                ["pages", "כל עמוד כקובץ"],
                ["spreads", "כל כפולה כקובץ"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setSplit(id)}
                className={`rounded-lg border px-3 py-2 text-right text-xs transition ${split === id ? "border-ink bg-paper font-bold" : "border-line hover:border-ink-3"}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {album && scope === "all" && (
          <p className="-mt-3 mb-5 text-xs leading-relaxed text-ink-3">
            תיווצר תיקייה בשם האלבום, ובה כל {split === "pages" ? "עמוד" : "כפולה"} כקובץ נפרד, ממוספרים לפי הסדר. בכרום ובאדג׳ תתבקשו לבחור היכן ליצור אותה; בדפדפנים אחרים יורד קובץ ZIP עם התיקייה.
          </p>
        )}

        <p className="label">פורמט</p>
        <div className="mb-5 grid grid-cols-3 gap-2">
          {FORMATS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFormat(f.id)}
              className={`rounded-xl border p-3 text-right transition ${format === f.id ? "border-ink bg-paper" : "border-line hover:border-ink-3"}`}
            >
              <span className="block font-bold">{f.label}</span>
              <span className="mt-0.5 block text-[11px] leading-snug text-ink-3">{f.note}</span>
            </button>
          ))}
        </div>

        <p className="label">איכות</p>
        <div className="mb-2 space-y-1.5">
          {DPI_OPTIONS.map((o) => (
            <label key={o.dpi} className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm ${dpi === o.dpi ? "border-ink" : "border-line"}`}>
              <input type="radio" name="dpi" checked={dpi === o.dpi} onChange={() => setDpi(o.dpi)} className="accent-[var(--color-accent)]" />
              {o.label}
            </label>
          ))}
        </div>
        <p className="mb-4 text-xs text-ink-3">
          {dims(page.widthCm, page.heightCm)} ס״מ{album ? " לעמוד פתוח" : ""} ← {ltr(`${px.w.toLocaleString()}×${px.h.toLocaleString()}`)} פיקסלים
        </p>

        {(low.length > 0 || empty > 0 || tooBig) && (
          <div className="mb-4 space-y-1 rounded-lg bg-accent/10 p-3 text-xs text-accent-2">
            {low.map((r) => (
              <p key={r.id} className="flex gap-1.5">
                <Icon name="warn" size={14} /> {r.name}: רק {ltr(`${r.dpi} DPI`)} בגודל הנוכחי – עלול להיראות מטושטש בהדפסה.
              </p>
            ))}
            {empty > 0 && <p className="flex gap-1.5"><Icon name="warn" size={14} /> {empty} מסגרות ריקות יופיעו ריקות בקובץ.</p>}
            {tooBig && <p className="flex gap-1.5"><Icon name="warn" size={14} /> העמוד גדול מאוד ברזולוציה זו – ייתכן שהדפדפן לא יצליח לייצא. מומלץ לבחור 150 DPI.</p>}
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-ink-3">
            {state === "rendering" && (queue.length > 1 ? `מכין כפולה ${pos + 1} מתוך ${queue.length}…` : "מכין קובץ באיכות מלאה…")}
            {state === "done" && doneMsg}
            {state === "error" && <span className="text-accent">הייצוא נכשל. נסו איכות נמוכה יותר.</span>}
          </span>
          <button
            className="btn-accent"
            disabled={state === "rendering"}
            onClick={async () => {
              const whole = album && scope === "all";
              if (whole) {
                // ask for the folder first – the browser only allows it right after the click
                try {
                  sinkRef.current = await openAlbumSink(project.name);
                } catch (e) {
                  console.error(e);
                  return setState("error");
                }
                if (!sinkRef.current) return; // cancelled
              } else sinkRef.current = null;
              await onBeforeExport();
              const s = useEditor.getState().project;
              setQueue(album && scope === "all" && s?.spreads ? s.spreads.map((_, i) => i) : album ? [s?.active ?? 0] : [-1]);
              setPos(0);
              pdfRef.current = null;
              setState("rendering");
            }}
          >
            <Icon name="download" size={16} /> הורדה
          </button>
        </div>
      </div>

      {state === "rendering" && (
        <div style={{ position: "fixed", left: -20000, top: 0, pointerEvents: "none" }} aria-hidden>
          <PageCanvas key={`${queue[pos]}-${pos}`} ref={ref} design={designAt(queue[pos] ?? -1)} width={base.w} height={base.h} images={images} variant="original" showPlaceholders={false} onReady={onReady} />
        </div>
      )}
    </div>
  );
}

/** The single pages inside album spread i (RTL: odd page on the right; cover: back on the right, front on the left). */
function pageFiles(i: number, pageCount: number): { side: "right" | "left"; name: string }[] {
  const digits = String(pageCount + 1).length < 2 ? 2 : String(pageCount + 1).length;
  const num = (n: number) => String(n).padStart(digits, "0");
  if (i === 0)
    return [
      { side: "left", name: `${num(0)} כריכה קדמית` },
      { side: "right", name: `${num(pageCount + 1)} כריכה אחורית` },
    ];
  return ([["right", 2 * i - 1], ["left", 2 * i]] as const)
    .filter(([, n]) => n <= pageCount)
    .map(([side, n]) => ({ side, name: `${num(n)} עמוד ${n}` }));
}

/** One half of a spread canvas (cut at the fold). */
function halfCanvas(c: HTMLCanvasElement, side: "right" | "left") {
  const w = Math.floor(c.width / 2);
  const out = document.createElement("canvas");
  out.width = w;
  out.height = c.height;
  out.getContext("2d")!.drawImage(c, side === "left" ? 0 : c.width - w, 0, w, c.height, 0, 0, w, c.height);
  return out;
}
