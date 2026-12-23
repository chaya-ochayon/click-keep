"use client";
import { useState } from "react";
import { PAGE_PRESETS, STYLE_OPTIONS, orientationOf, ltr } from "@/lib/constants";
import { useWizard } from "@/store/wizard";
import { Icon } from "../ui/Icon";
import { fitBox } from "../ui/Header";
import { PAGE_COUNT_OPTIONS, isAlbum, spreadCount, spreadLabel } from "@/lib/album";
import { countRange } from "@/lib/engine";

const RANGE_PRESETS: [number, number][] = [[1, 1], [1, 2], [1, 4], [2, 4], [2, 6], [3, 6], [4, 8], [6, 12], [8, 16], [12, 24]];
const COUNTS = Array.from({ length: 30 }, (_, i) => i + 1);

export function SettingsStep() {
  const { page, setPage, setStep, generate, images } = useWizard();
  const orient = orientationOf(page.widthCm, page.heightCm);
  const album = isAlbum(page);
  const preview = fitBox(page.widthCm / page.heightCm, 300, 340);
  const range = countRange(page);
  const setRange = (r: [number, number] | null) => setPage({ desiredCount: null, countMin: r?.[0] ?? null, countMax: r?.[1] ?? null });

  const setOrientation = (o: "portrait" | "landscape") => {
    if (orient === "square" || orient === o) return;
    setPage({ widthCm: page.heightCm, heightCm: page.widthCm });
  };

  const applyPreset = (p: (typeof PAGE_PRESETS)[number]) => {
    // keep the chosen orientation when switching presets
    const landscape = orient === "landscape";
    const [w, h] = landscape ? [Math.max(p.w, p.h), Math.min(p.w, p.h)] : [p.w, p.h];
    setPage({ widthCm: w, heightCm: h, presetId: p.id });
  };

  const valid = page.widthCm >= 5 && page.heightCm >= 5 && page.widthCm <= 120 && page.heightCm <= 120;

  return (
    <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-[1fr_340px]">
      <div className="space-y-8">
        <section>
          <h3 className="mb-1 font-display text-xl font-bold">גודל העמוד</h3>
          <p className="mb-3 text-sm text-ink-3">באלבום – המידה של עמוד פתוח שלם (שני דפים, הקיפול באמצע). התבניות נפרסות על כל העמוד.</p>
          <div className="flex flex-wrap gap-2">
            {PAGE_PRESETS.map((p) => (
              <button key={p.id} className="chip" data-on={page.presetId === p.id} onClick={() => applyPreset(p)}>
                {p.label}
              </button>
            ))}
            <button className="chip" data-on={page.presetId === null} onClick={() => setPage({ presetId: null })}>
              מידה מותאמת
            </button>
          </div>
          <div className="mt-4 grid max-w-sm grid-cols-2 gap-3">
            <label>
              <span className="label">רוחב (ס״מ)</span>
              <input
                type="number"
                min={5}
                max={120}
                step={0.5}
                className="field"
                value={page.widthCm}
                onChange={(e) => setPage({ widthCm: Number(e.target.value), presetId: null })}
              />
            </label>
            <label>
              <span className="label">גובה (ס״מ)</span>
              <input
                type="number"
                min={5}
                max={120}
                step={0.5}
                className="field"
                value={page.heightCm}
                onChange={(e) => setPage({ heightCm: Number(e.target.value), presetId: null })}
              />
            </label>
          </div>
          {!valid && <p className="mt-2 text-sm text-accent">המידות צריכות להיות בין 5 ל-120 ס״מ.</p>}
        </section>

        <section>
          <h3 className="mb-3 font-display text-xl font-bold">כיוון</h3>
          <div className="flex gap-3">
            {(["portrait", "landscape"] as const).map((o) => (
              <button
                key={o}
                onClick={() => setOrientation(o)}
                disabled={orient === "square"}
                className={`flex w-36 items-center gap-3 rounded-xl border p-3 text-right transition disabled:opacity-50 ${
                  orient === o ? "border-ink bg-card shadow-sm" : "border-line bg-card/60 hover:border-ink-3"
                }`}
              >
                <span className={`inline-block border-2 border-current ${o === "portrait" ? "h-8 w-6" : "h-6 w-8"} rounded-[3px]`} />
                <span className="font-medium">{o === "portrait" ? "לאורך" : "לרוחב"}</span>
              </button>
            ))}
          </div>
          {orient === "square" && <p className="mt-2 text-sm text-ink-3">עמוד ריבועי – אין צורך לבחור כיוון.</p>}
        </section>

        <section>
          <h3 className="mb-1 font-display text-xl font-bold">כמה עמודים?</h3>
          <p className="mb-3 text-sm text-ink-3">עמוד בודד, או אלבום שלם עם כריכה וכפולות עמודים.</p>
          <div className="flex flex-wrap gap-2">
            {PAGE_COUNT_OPTIONS.map((n) => (
              <button key={n} className="chip min-w-10 justify-center" data-on={(page.pageCount ?? 1) === n} onClick={() => setPage({ pageCount: n })}>
                {n === 1 ? "עמוד בודד" : n}
              </button>
            ))}
          </div>
          {album && (
            <p className="mt-2 text-sm text-ink-3">
              כריכה + {(page.pageCount ?? 0) / 2} עמודים פתוחים (כל אחד שני דפים). התמונות ישובצו לפי סדר ההעלאה, וכל תמונה פעם אחת בלבד.
            </p>
          )}
        </section>

        <section>
          <h3 className="mb-1 font-display text-xl font-bold">כמה תמונות בעמוד?</h3>
          <p className="mb-3 text-sm text-ink-3">
            {album ? "בכל עמוד פתוח. " : ""}אפשר לבחור טווח – למשל בין 1 ל-4 – והעיצובים יתחלפו בתוכו מעמוד לעמוד. כרגע הועלו {images.length} תמונות.
          </p>
          <div className="flex flex-wrap gap-2">
            <button className="chip" data-on={!range} onClick={() => setRange(null)}>
              אוטומטי
            </button>
            {RANGE_PRESETS.map(([a, b]) => (
              <button key={`${a}-${b}`} className="chip min-w-12 justify-center" data-on={range?.[0] === a && range?.[1] === b} onClick={() => setRange([a, b])}>
                <span dir="ltr">{a === b ? a : `${a}–${b}`}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-ink-2">טווח מותאם: בין</span>
            <select className="field w-20 py-1.5" value={range?.[0] ?? ""} onChange={(e) => setRange([Number(e.target.value), Math.max(Number(e.target.value), range?.[1] ?? Number(e.target.value))])}>
              {!range && <option value="">–</option>}
              {COUNTS.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <span className="text-ink-2">ל-</span>
            <select className="field w-20 py-1.5" value={range?.[1] ?? ""} onChange={(e) => setRange([Math.min(Number(e.target.value), range?.[0] ?? Number(e.target.value)), Number(e.target.value)])}>
              {!range && <option value="">–</option>}
              {COUNTS.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <span className="text-ink-2">תמונות</span>
          </div>
          {album && <PageCounts />}
        </section>

        <section>
          <h3 className="mb-1 font-display text-xl font-bold">סגנון מועדף</h3>
          <p className="mb-3 text-sm text-ink-3">אופציונלי – משפיע על סדר ההצעות.</p>
          <div className="flex flex-wrap gap-2">
            <button className="chip" data-on={page.style === null} onClick={() => setPage({ style: null })}>
              ללא העדפה
            </button>
            {STYLE_OPTIONS.map((s) => (
              <button key={s.id} className="chip" data-on={page.style === s.id} onClick={() => setPage({ style: s.id })}>
                {s.label}
              </button>
            ))}
          </div>
        </section>
      </div>

      <aside className="md:sticky md:top-24 md:self-start">
        <div className="rounded-2xl border border-line bg-card p-6">
          <p className="panel-title">{album ? "תצוגת עמוד פתוח (שני דפים)" : "תצוגת יחס העמוד"}</p>
          <div className="flex h-[360px] items-center justify-center">
            <div className="relative bg-white shadow-[var(--shadow-page)] transition-all duration-300" style={{ width: preview.w, height: preview.h }}>
              {album ? (
                <>
                  <div className="absolute inset-y-[7%] left-[3.5%] right-[53.5%] border border-dashed border-line" />
                  <div className="absolute inset-y-[7%] left-[53.5%] right-[3.5%] border border-dashed border-line" />
                  <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-ink-3" />
                </>
              ) : (
                <div className="absolute inset-[7%] border border-dashed border-line" />
              )}
              <span className="absolute -bottom-6 inset-x-0 text-center text-xs text-ink-3">
                {album ? <>עמוד פתוח {ltr(page.widthCm)} ס״מ · כל דף {ltr(page.widthCm / 2)} ס״מ</> : <>{ltr(page.widthCm)} ס״מ</>}
              </span>
              <span className="absolute -left-12 top-1/2 -translate-y-1/2 text-xs text-ink-3">{ltr(page.heightCm)} ס״מ</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="sticky bottom-0 flex justify-between border-t border-line/60 bg-paper/90 py-4 backdrop-blur md:col-span-2">
        <button className="btn-ghost" onClick={() => setStep("upload")}>
          <Icon name="arrowRight" size={16} /> חזרה לתמונות
        </button>
        <button className="btn-primary" disabled={!valid} onClick={() => generate(true)}>
          הצגת הצעות עיצוב <Icon name="sparkle" size={16} />
        </button>
      </div>
    </div>
  );
}

/** Album: the exact number of photos for the cover and for each open page. */
function PageCounts() {
  const { page, setPage, images } = useWizard();
  const n = spreadCount(page);
  const counts = Array.from({ length: n }, (_, i) => page.pageCounts?.[i] ?? null);
  const chosen = counts.filter((c) => c != null);
  const [open, setOpen] = useState(chosen.length > 0);
  const total = chosen.reduce((a, b) => a + b, 0);
  const auto = n - chosen.length;
  const set = (i: number, v: number | null) => setPage({ pageCounts: counts.map((c, j) => (j === i ? v : c)) });

  return (
    <div className="mt-4 rounded-xl border border-line bg-card">
      <button type="button" className="flex w-full items-center justify-between gap-3 px-4 py-3 text-right" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>
          <span className="block font-medium">קביעת כמות לכל עמוד בנפרד</span>
          <span className="block text-xs text-ink-3">{chosen.length ? `נקבעה כמות ל-${chosen.length} מתוך ${n}` : "למשל: כריכה 2, עמודים 1 - 2 חמש תמונות, עמודים 3 - 4 שתיים"}</span>
        </span>
        <Icon name="chevron" size={18} className={`shrink-0 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="border-t border-line px-4 py-3">
          <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {counts.map((c, i) => (
              <label key={i} className="flex items-center justify-between gap-3 text-sm">
                <span className={c == null ? "text-ink-2" : "font-medium"}>{spreadLabel(i)}</span>
                <select className="field w-28 py-1.5" value={c ?? ""} onChange={(e) => set(i, e.target.value ? Number(e.target.value) : null)}>
                  <option value="">אוטומטי</option>
                  {(i === 0 ? COUNTS.slice(0, 9) : COUNTS).map((x) => (
                    <option key={x} value={x}>{x}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {chosen.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs">
              <span className={total > images.length || (!auto && total < images.length) ? "text-accent-2" : "text-ink-3"}>
                {total > images.length
                  ? `נבחרו מקומות ל-${total} תמונות, אבל הועלו רק ${images.length}. חלק מהמסגרות יישארו ריקות.`
                  : auto
                    ? `${total} תמונות שובצו לפי הבחירה. ${images.length - total} הנותרות יתחלקו בין העמודים האוטומטיים.`
                    : total < images.length
                      ? `נבחרו מקומות ל-${total} תמונות מתוך ${images.length}. השאר לא ייכנסו לאלבום.`
                      : `כל ${total} התמונות משובצות.`}
              </span>
              <button type="button" className="text-accent underline-offset-2 hover:underline" onClick={() => setPage({ pageCounts: undefined })}>
                החזרת הכול לאוטומטי
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
