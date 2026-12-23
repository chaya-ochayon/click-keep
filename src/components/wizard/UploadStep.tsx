"use client";
import { useRef, useState } from "react";
import { ACCEPTED_LABEL, ACCEPTED_TYPES, MAX_FILES, MAX_FILE_MB } from "@/lib/constants";
import { ingestFile, UploadError } from "@/lib/images";
import { useWizard } from "@/store/wizard";
import { Icon } from "../ui/Icon";

export function UploadStep() {
  const { images, addImages, removeImage, setStep } = useWizard();
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<{ name: string; msg: string }[]>([]);

  async function handleFiles(list: FileList | File[]) {
    const files = Array.from(list);
    if (!files.length) return;
    const room = MAX_FILES - images.length;
    const errs: { name: string; msg: string }[] = [];
    if (files.length > room) {
      errs.push({ name: `${files.length - Math.max(room, 0)} קבצים`, msg: `ניתן להעלות עד ${MAX_FILES} תמונות לעמוד` });
    }
    const take = files.slice(0, Math.max(room, 0));
    setBusy({ done: 0, total: take.length });
    for (let i = 0; i < take.length; i++) {
      try {
        const img = await ingestFile(take[i]);
        addImages([img]);
      } catch (e) {
        errs.push({ name: take[i].name, msg: e instanceof UploadError ? e.message : "שגיאה בהעלאה" });
      }
      setBusy({ done: i + 1, total: take.length });
    }
    setBusy(null);
    setErrors(errs);
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`relative cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
          over ? "border-accent bg-accent/5" : "border-line bg-card hover:border-ink-3"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_TYPES.join(",")}
          className="hidden"
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-paper-2 text-ink">
          <Icon name="upload" size={26} />
        </div>
        <p className="font-display text-2xl font-bold">גררו לכאן תמונות</p>
        <p className="mt-1 text-ink-2">או לחצו לבחירת תמונות מהמחשב</p>
        <p className="mt-4 text-xs text-ink-3">
          {ACCEPTED_LABEL} · עד {MAX_FILE_MB}MB לתמונה · עד {MAX_FILES} תמונות. הקבצים המקוריים נשמרים במחשב שלכם ללא שינוי.
        </p>
        {busy && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-paper-2">
            <div className="h-full bg-accent transition-all" style={{ width: `${(busy.done / Math.max(1, busy.total)) * 100}%` }} />
          </div>
        )}
      </div>

      {busy && <p className="mt-3 text-sm text-ink-2">מעבד תמונות… {busy.done} מתוך {busy.total}</p>}

      {errors.length > 0 && (
        <div className="mt-4 rounded-xl border border-accent/30 bg-accent/5 p-4 text-sm">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-2 font-medium text-accent-2">
              <Icon name="warn" size={16} /> חלק מהקבצים לא נוספו
            </span>
            <button className="icon-btn h-7 w-7" onClick={() => setErrors([])} aria-label="סגירה">
              <Icon name="x" size={14} />
            </button>
          </div>
          <ul className="space-y-1 text-ink-2">
            {errors.map((e, i) => (
              <li key={i}>
                <span className="font-medium text-ink">{e.name}</span> — {e.msg}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-8 flex items-end justify-between">
        <div>
          <h3 className="font-display text-xl font-bold">התמונות שלכם</h3>
          <p className="text-sm text-ink-3">{images.length ? `${images.length} תמונות הועלו` : "עדיין לא הועלו תמונות"}</p>
        </div>
        {images.length > 0 && (
          <button className="btn-ghost text-sm" onClick={() => inputRef.current?.click()}>
            <Icon name="plus" size={16} /> הוספת תמונות
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {images.map((img) => (
          <figure key={img.id} className="group relative aspect-square overflow-hidden rounded-xl bg-paper-2 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.previewUrl} alt={img.name} className="h-full w-full object-cover" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-2 pb-1.5 pt-5 text-[11px] text-white opacity-0 transition group-hover:opacity-100">
              {img.width}×{img.height}
            </figcaption>
            <button
              onClick={() => removeImage(img.id)}
              className="absolute left-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-ink opacity-0 shadow transition hover:bg-accent hover:text-white group-hover:opacity-100 focus:opacity-100"
              aria-label={`הסרת ${img.name}`}
            >
              <Icon name="x" size={14} />
            </button>
          </figure>
        ))}
        {!images.length &&
          Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-square rounded-xl border border-dashed border-line" />)}
      </div>

      <div className="sticky bottom-0 mt-10 flex justify-end border-t border-line/60 bg-paper/90 py-4 backdrop-blur">
        <button className="btn-primary" disabled={!images.length || !!busy} onClick={() => setStep("settings")}>
          המשך להגדרות העמוד <Icon name="arrowLeft" size={16} />
        </button>
      </div>
    </div>
  );
}
