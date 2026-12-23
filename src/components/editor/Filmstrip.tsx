"use client";
import { memo, useEffect, useRef } from "react";
import { canvasPage, COVER_NAMES, coverDesign, designSig, layoutSig, spreadLabel } from "@/lib/album";
import { adaptBackground, backgroundLightness } from "@/lib/colors";
import { fillTemplate, seeded } from "@/lib/engine";
import { TEMPLATES } from "@/lib/templates/library";
import type { PageDesign, RuntimeImage, Template, TextObject } from "@/lib/types";
import { syncedProject, useEditor } from "@/store/editor";
import { photoIds, usedElsewhere } from "./TemplatesTab";
import { PageCanvas } from "../render/PageCanvas";
import { isTyping } from "./keys";

const THUMB_H = 58;
const WHOLE = TEMPLATES.filter((t) => t.spread);
const sigOf = (t: Template) => layoutSig(t).replace(/\|S$/, "");

/**
 * Gives the open page another whole-page design with the same photos (upload order).
 * The design differs from this page and from every other page of the album; `turn`
 * walks through the options, so pressing again shows yet another design.
 */
function anotherDesign(turn: number) {
  const s = useEditor.getState();
  const p = s.project;
  if (!p?.spreads) return;
  const order = new Map(p.imageIds.map((id, i) => [id, i]));
  const byUpload = (ids: string[]) => [...new Set(ids)].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
  let photos = byUpload(photoIds(p.design));
  if (!photos.length) {
    // an empty page takes the next photos that are not in the album yet
    const taken = usedElsewhere(p);
    photos = p.imageIds.filter((id) => !taken.has(id)).slice(0, 4);
  }
  const n = Math.max(1, photos.length);
  const active = p.active ?? 0;
  if (active === 0) {
    // the cover: walk through the cover designs, keeping its photos, background and title font
    const onCover = photoIds(p.design);
    // the title is the biggest text on the cover (the back cover may hold a small year)
    const biggest = (d: PageDesign) =>
      d.objects.filter((o): o is TextObject => o.type === "text").sort((a, b) => b.fontSize - a.fontSize)[0] as TextObject | undefined;
    const text = biggest(p.design);
    const v = (turn + 1) % COVER_NAMES.length;
    s.apply(() => {
      const d = coverDesign(v, onCover.length ? onCover : p.imageIds.slice(0, 1), p.design.background, p.page, text?.fontFamily);
      // a title the user already wrote stays
      const own = text && !/^האלבום\s*שלנו$/.test(text.text.replace(/\s+/g, " ").trim()) ? text.text : null;
      const first = biggest(d);
      return own && first ? { ...d, objects: d.objects.map((o) => (o === first ? { ...o, text: own } : o)) } : d;
    }, null);
    return;
  }
  const others = new Set(syncedProject(p).spreads!.flatMap((d, i) => (i === active ? [] : [designSig(d)])));
  const current = designSig(p.design);
  const light = backgroundLightness(p.design.background) >= 0.45;
  const rand = seeded(active * 97 + n * 13 + 5);

  const pick = (fit: (t: Template) => boolean) => {
    const seen = new Set<string>();
    return WHOLE.filter(fit)
      .filter((t) => {
        const sig = sigOf(t);
        if (sig === current || others.has(sig) || seen.has(sig)) return false;
        seen.add(sig);
        return true;
      })
      .map((t) => ({ t, k: (backgroundLightness(t.build().background) >= 0.45 === light ? 0 : 1) + rand() * 0.9 }))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.t);
  };
  let list = pick((t) => t.slotCount === n);
  if (!list.length) list = pick((t) => t.slotCount >= n && t.slotCount <= n + 2);
  if (!list.length) return;
  const t = list[turn % list.length];
  const imgs = photos.map((id) => s.images[id]).filter(Boolean);
  s.apply(() => adaptBackground(fillTemplate(t, imgs, canvasPage(p.page)).design), null);
}

/** Strip of all album spreads (cover first, RTL) – click to edit a spread. */
export function Filmstrip() {
  const project = useEditor((s) => s.project);
  const images = useEditor((s) => s.images);
  const goTo = useEditor((s) => s.goTo);
  const addSpread = useEditor((s) => s.addSpread);
  const removeSpread = useEditor((s) => s.removeSpread);
  const activeRef = useRef<HTMLButtonElement>(null);
  const turn = useRef(0);
  const active = project?.active ?? 0;

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [active]);

  // PageUp / PageDown move between spreads
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const s = useEditor.getState();
      const n = s.project?.spreads?.length ?? 0;
      const cur = s.project?.active ?? 0;
      if (e.key === "PageDown" && cur < n - 1) s.goTo(cur + 1);
      else if (e.key === "PageUp" && cur > 0) s.goTo(cur - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!project?.spreads) return null;
  const page = canvasPage(project.page);
  const w = Math.round((THUMB_H * page.widthCm) / page.heightCm);

  return (
    <nav className="shrink-0 border-t border-line bg-card" aria-label="עמודי האלבום">
      <div className="flex items-center gap-2 px-4 pt-2 text-xs">
        <span className="text-ink-3">{project.page.pageCount} עמודים</span>
        <button
          className="btn-primary px-2.5 py-1 text-xs"
          onClick={() => anotherDesign(turn.current++)}
          title="מחליף את העיצוב של העמוד הפתוח בלבד, עם אותן תמונות. כל לחיצה – עיצוב אחר, שלא מופיע בשאר העמודים."
        >
          ⟳ עיצוב אחר לעמוד הזה
        </button>
        <button className="btn-ghost px-2.5 py-1 text-xs" onClick={() => addSpread(active)} title="מוסיף עמוד פתוח ריק (שני דפים) אחרי העמוד הנוכחי">
          + הוספת עמוד אחרי הנוכחי
        </button>
        <button
          className="btn-ghost px-2.5 py-1 text-xs"
          disabled={active === 0 || project.spreads.length <= 2}
          onClick={() => {
            if (window.confirm(`למחוק את ${spreadLabel(active)}? אפשר להוסיף עמוד חדש בכל זמן.`)) removeSpread(active);
          }}
        >
          מחיקת העמוד הנוכחי
        </button>
      </div>
      <div className="flex gap-3 overflow-x-auto px-4 pb-2 pt-2">
        {project.spreads.map((d, i) => (
          <button
            key={i}
            ref={i === active ? activeRef : undefined}
            onClick={() => goTo(i)}
            className="group flex shrink-0 flex-col items-center gap-1"
            aria-current={i === active}
          >
            <span
              className={`relative block overflow-hidden rounded-[3px] border-2 transition ${
                i === active ? "border-accent shadow-md" : "border-transparent group-hover:border-line"
              }`}
              style={{ width: w + 4, height: THUMB_H + 4 }}
            >
              <Thumb design={i === active ? project.design : d} w={w} h={THUMB_H} images={images} />
              <span className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-black/30" />
            </span>
            <span className={`text-[11px] ${i === active ? "font-bold text-accent" : "text-ink-3"}`}>{spreadLabel(i)}</span>
          </button>
        ))}
        <button onClick={() => addSpread()} className="group flex shrink-0 flex-col items-center gap-1" title="הוספת עמוד פתוח בסוף האלבום">
          <span
            className="flex items-center justify-center rounded-[3px] border-2 border-dashed border-line text-2xl text-ink-3 transition group-hover:border-ink group-hover:text-ink"
            style={{ width: w + 4, height: THUMB_H + 4 }}
          >
            +
          </span>
          <span className="text-[11px] text-ink-3">הוספת עמוד</span>
        </button>
      </div>
    </nav>
  );
}

const Thumb = memo(function Thumb({ design, w, h, images }: { design: PageDesign; w: number; h: number; images: Record<string, RuntimeImage> }) {
  return <PageCanvas design={design} width={w} height={h} images={images} showPlaceholders={false} />;
});
