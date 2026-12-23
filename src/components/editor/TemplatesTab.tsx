"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { canvasPage, isAlbum } from "@/lib/album";
import { adaptBackground } from "@/lib/colors";
import { fillTemplate } from "@/lib/engine";
import { deleteUserTemplate, listUserTemplates, renameUserTemplate, saveUserTemplate, type UserTemplate } from "@/lib/storage";
import { TEMPLATES } from "@/lib/templates/library";
import type { EditorObject, PageDesign, Project, Template } from "@/lib/types";
import { syncedProject, useEditor } from "@/store/editor";
import { PageCanvas, type PageCanvasHandle } from "../render/PageCanvas";
import { fitBox } from "../ui/Header";
import { Icon } from "../ui/Icon";
import { Section } from "./controls";

export const photoIds = (d: PageDesign) => d.objects.flatMap((o) => (o.type === "image" && o.imageId ? [o.imageId] : []));

/** photos used on the album's other open pages */
export function usedElsewhere(project: Project) {
  const active = project.active ?? 0;
  return new Set((syncedProject(project).spreads ?? []).flatMap((d, i) => (i === active ? [] : photoIds(d))));
}

const PERSONAL = "עיצוב אישי";

/** A saved personal design, in the same shape as a built-in template. */
function asTemplate(u: UserTemplate): Template {
  return {
    id: `u_${u.id}`,
    number: 0,
    name: u.name,
    category: PERSONAL,
    styles: [],
    orientations: [],
    slotCount: u.design.objects.filter((o) => o.type === "image").length,
    spread: u.spread,
    priority: 0,
    build: () => JSON.parse(JSON.stringify(u.design)),
  };
}

/** The current page as a template: same layout and texts, photo frames left empty. */
function toTemplateDesign(d: PageDesign): PageDesign {
  const clean = JSON.parse(JSON.stringify(d)) as PageDesign;
  return {
    background: clean.background.type === "image" ? { type: "color", color: "#ffffff" } : clean.background,
    objects: clean.objects.map((o): EditorObject => (o.type === "image" ? { ...o, imageId: null, crop: { zoom: 1, fx: 0.5, fy: 0.45 } } : o)),
  };
}

// photo-count groups shown as filter chips
const GROUPS: { id: string; label: string; test: (n: number) => boolean }[] = [
  ...Array.from({ length: 10 }, (_, i) => ({ id: String(i + 1), label: String(i + 1), test: (n: number) => n === i + 1 })),
  { id: "11-20", label: "11–20", test: (n) => n >= 11 && n <= 20 },
  { id: "21-50", label: "21–50", test: (n) => n >= 21 && n <= 50 },
  { id: "51+", label: "51+", test: (n) => n >= 51 },
];
const countTitle = (n: number) => (n === 0 ? "ללא תמונות" : n === 1 ? "תמונה אחת" : `${n} תמונות`);
const byCount = (a: Template, b: Template) => a.slotCount - b.slotCount || (b.priority ?? 0) - (a.priority ?? 0) || a.number - b.number;

// small cards with about half a centimetre (19px) between them; a wider panel shows more per row
const COL_W = 66;
const COL_H = 52;
const GRID = "grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-[19px]";

export function TemplatesTab({ initialFolder = "all" }: { initialFolder?: "all" | "personal" } = {}) {
  const { project, apply, images } = useEditor();
  const [folder, setFolder] = useState<"all" | "personal">(initialFolder);
  const [group, setGroup] = useState<string>("all");
  const [mine, setMine] = useState<UserTemplate[]>([]);
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);

  const reload = useCallback(() => listUserTemplates().then(setMine), []);
  useEffect(() => {
    void reload();
  }, [reload]);

  const sorted = useMemo(() => [...TEMPLATES].sort(byCount), []);
  const personal = useMemo(() => mine.map((u) => ({ u, t: asTemplate(u) })), [mine]);

  if (!project) return null;
  const stored = project.imageIds.map((id) => images[id]).filter(Boolean);
  const album = isAlbum(project.page);
  const spreadPage = canvasPage(project.page);
  // previews show the template as it will look on the open page
  const aspectOf = () => spreadPage.widthCm / spreadPage.heightCm;

  // photos keep their upload order; a photo that is already on another page is not placed again
  const order = new Map(project.imageIds.map((id, i) => [id, i]));
  const byUpload = (ids: string[]) =>
    [...new Set(ids)].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0)).map((id) => images[id]).filter(Boolean);
  const taken = usedElsewhere(project);
  const ordered = (onIt: string[], alsoTaken: string[] = []) => [
    ...byUpload(onIt),
    ...stored.filter((i) => !onIt.includes(i.id) && !taken.has(i.id) && !alsoTaken.includes(i.id)),
  ];

  // every template replaces the whole open page (in an album: the whole spread),
  // keeping the photos already on it first
  const choose = (t: Template) => {
    const onSpread = photoIds(project.design);
    if (!album) return apply(() => adaptBackground(fillTemplate(t, ordered(onSpread), project.page).design));
    apply(() => adaptBackground(fillTemplate({ ...t, spread: true }, ordered(onSpread), spreadPage).design));
  };

  const saveCurrent = async () => {
    const page = album ? spreadPage : project.page;
    await saveUserTemplate({
      name: name.trim() || `${PERSONAL} ${mine.length + 1}`,
      design: toTemplateDesign(project.design),
      spread: album,
      aspect: page.widthCm / page.heightCm,
    });
    setName("");
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    await reload();
  };

  const present = GROUPS.filter((g) => sorted.some((t) => g.test(t.slotCount)));
  const shown = group === "all" ? sorted : sorted.filter((t) => GROUPS.find((g) => g.id === group)!.test(t.slotCount));
  const sections: { n: number; list: Template[] }[] = [];
  for (const t of shown) {
    const last = sections[sections.length - 1];
    if (last?.n === t.slotCount) last.list.push(t);
    else sections.push({ n: t.slotCount, list: [t] });
  }

  return (
    <Section title="תבניות">
      <div className="mb-3 grid grid-cols-2 gap-1">
        <button className={`rounded-md border py-1.5 text-xs ${folder === "all" ? "border-ink bg-ink text-paper" : "border-line text-ink-2"}`} onClick={() => setFolder("all")}>
          כל התבניות · {TEMPLATES.length}
        </button>
        <button className={`rounded-md border py-1.5 text-xs ${folder === "personal" ? "border-ink bg-ink text-paper" : "border-line text-ink-2"}`} onClick={() => setFolder("personal")}>
          📁 {PERSONAL} · {mine.length}
        </button>
      </div>

      <p className="mb-3 text-xs leading-relaxed text-ink-3">לחיצה על תבנית משבצת בה את התמונות לפי סדר ההעלאה. אפשר לבטל עם ״ביטול״.</p>

      {folder === "personal" ? (
        <>
          <div className="mb-4 rounded-lg border border-line p-2.5">
            <span className="label">שמירת העמוד הנוכחי כתבנית</span>
            <input
              className="mb-2 w-full rounded-md border border-line px-2 py-1.5 text-sm focus:border-ink focus:outline-none"
              placeholder={`${PERSONAL} ${mine.length + 1}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void saveCurrent()}
            />
            <button className="btn-primary w-full py-1.5 text-sm" onClick={() => void saveCurrent()}>
              <Icon name="save" size={14} /> שמירה כתבנית
            </button>
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink-3">
              {saved ? "✓ התבנית נשמרה בתיקייה" : "העיצוב, הטקסטים והקישוטים נשמרים; מקומות התמונות נשארים ריקים לשיבוץ."}
            </p>
          </div>
          {personal.length === 0 ? (
            <p className="py-6 text-center text-xs text-ink-3">עדיין אין תבניות בתיקייה. עצבו עמוד ושמרו אותו כאן.</p>
          ) : (
            <div className={GRID}>
              {personal.map(({ u, t }) => (
                <div key={t.id} className="relative">
                  <Card t={t} aspect={album ? aspectOf() : u.aspect} onClick={() => choose(t)} />
                  <div className="absolute left-1 top-1 flex gap-0.5">
                    <button
                      className="rounded bg-white/90 p-0.5 text-ink-2 shadow hover:text-ink"
                      title="שינוי שם"
                      onClick={async () => {
                        const n = window.prompt("שם חדש לתבנית", u.name);
                        if (n?.trim()) {
                          await renameUserTemplate(u.id, n.trim());
                          await reload();
                        }
                      }}
                    >
                      <Icon name="text" size={12} />
                    </button>
                    <button
                      className="rounded bg-white/90 p-0.5 text-ink-2 shadow hover:text-accent"
                      title="מחיקה"
                      onClick={async () => {
                        if (!window.confirm(`למחוק את התבנית "${u.name}"?`)) return;
                        await deleteUserTemplate(u.id);
                        await reload();
                      }}
                    >
                      <Icon name="trash" size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <span className="label">מיון לפי כמות תמונות</span>
          <div className="mb-3 flex flex-wrap gap-1">
            {[{ id: "all", label: "הכל" }, ...present].map((g) => (
              <button
                key={g.id}
                className={`min-w-8 rounded-md border px-1.5 py-1 text-xs tabular-nums ${group === g.id ? "border-ink bg-ink text-paper" : "border-line text-ink-2 hover:border-ink"}`}
                onClick={() => setGroup(g.id)}
              >
                {g.label}
              </button>
            ))}
          </div>
          {sections.map((s) => (
            <div key={s.n} className="mb-4">
              <p className="sticky top-0 z-10 mb-1.5 bg-card py-1 text-xs font-medium text-ink-2">
                {countTitle(s.n)} <span className="text-ink-3">· {s.list.length} תבניות</span>
              </p>
              <div className={GRID}>
                {s.list.map((t) => (
                  <Card key={t.id} t={t} aspect={aspectOf()} onClick={() => choose(t)} />
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </Section>
  );
}

function Card({ t, aspect, onClick, tag }: { t: Template; aspect: number; onClick: () => void; tag?: string }) {
  const box = fitBox(aspect, COL_W, COL_H);
  return (
    <button onClick={onClick} className="group flex w-full flex-col items-center gap-1 text-center" title={`${t.name}${t.number ? ` · מס׳ ${t.number}` : ""}`}>
      <span className="flex items-center justify-center rounded-md border border-line bg-paper-2 p-1 transition group-hover:border-ink" style={{ width: COL_W + 10, height: COL_H + 10 }}>
        <Thumb t={t} w={Math.round(box.w)} h={Math.round(box.h)} />
      </span>
      <span className="line-clamp-2 text-[11px] leading-tight text-ink-2">
        {t.name}
        {tag && <span className="text-ink-3"> · {tag}</span>}
      </span>
    </button>
  );
}

/** finished thumbnails, kept while the app is open */
const thumbCache = new Map<string, string>();

/** Draws the template only when it scrolls into view, then keeps it as a picture. */
function Thumb({ t, w, h }: { t: Template; w: number; h: number }) {
  const key = `${t.id}:${t.name}:${w}x${h}`;
  const holder = useRef<HTMLSpanElement>(null);
  const canvas = useRef<PageCanvasHandle>(null);
  const [visible, setVisible] = useState(false);
  const [url, setUrl] = useState<string | null>(() => thumbCache.get(key) ?? null);

  useEffect(() => {
    if (url || !holder.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(holder.current);
    return () => io.disconnect();
  }, [url]);

  const design = useMemo(() => (visible && !url ? t.build() : null), [visible, url, t]);
  const onReady = useCallback(() => {
    const stage = canvas.current?.stage();
    if (!stage) return;
    const data = stage.toDataURL({ pixelRatio: 2 });
    thumbCache.set(key, data);
    setUrl(data);
  }, [key]);

  return (
    <span ref={holder} className="block overflow-hidden bg-white shadow-sm" style={{ width: w, height: h }}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" width={w} height={h} draggable={false} />
      ) : (
        design && <PageCanvas ref={canvas} design={design} width={w} height={h} images={{}} showPlaceholders onReady={onReady} />
      )}
    </span>
  );
}
