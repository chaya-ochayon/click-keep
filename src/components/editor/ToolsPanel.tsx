"use client";
import { useEffect, useRef, useState } from "react";
import { DOODLE_DEEP, DOODLE_FAMILIES, DOODLE_INK, DOODLE_PASTELS, DOODLE_STYLES, doodleNumber, drawDoodle, isOpenDoodle } from "@/lib/doodles";
import { ACCEPTED_TYPES } from "@/lib/constants";
import { ingestFile } from "@/lib/images";
import { img, shp, txt } from "@/lib/templates/dsl";
import { TEXTURE_OPTIONS } from "@/lib/textures";
import type { Background, DoodleStyle, ImageObject, ShapeKind, RuntimeImage } from "@/lib/types";
import { syncedProject, useEditor } from "@/store/editor";
import { canvasPage } from "@/lib/album";
import { adaptBackground, ensureColors } from "@/lib/colors";
import { Icon } from "../ui/Icon";
import { Section, Slider, Swatches } from "./controls";
import { Rail, SidePanel, usePanel } from "./SidePanel";
import { photoIds, TemplatesTab } from "./TemplatesTab";

type Tab = "photos" | "add" | "background" | "templates";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "photos", label: "תמונות", icon: "image" },
  { id: "add", label: "הוספה", icon: "plus" },
  { id: "background", label: "רקע", icon: "palette" },
  { id: "templates", label: "תבניות", icon: "grid" },
];

/** Relative size for a new photo object that keeps the photo's aspect ratio. */
export function newImageBox(image: RuntimeImage, pageW: number, pageH: number, cx = 0.5, cy = 0.5) {
  const aspect = image.width / image.height;
  let w = 0.42;
  let h = (w * pageW) / aspect / pageH;
  if (h > 0.5) {
    h = 0.5;
    w = (h * pageH * aspect) / pageW;
  }
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

export function ToolsPanel() {
  const [tab, setTab] = useState<Tab>("photos");
  const panel = usePanel("tools", 300, 250, 620);
  return (
    <SidePanel side="right" panel={panel} label="חלונית הכלים">
      <Rail
        side="right"
        items={TABS}
        active={panel.open ? tab : null}
        onPick={(id) => {
          setTab(id);
          panel.setOpen(true);
        }}
      />
      {panel.open && (
        <div className="min-w-0 flex-1 overflow-y-auto">
          {tab === "photos" && <PhotosTab />}
          {tab === "add" && <AddTab />}
          {tab === "background" && <BackgroundTab />}
          {tab === "templates" && <TemplatesTab />}
        </div>
      )}
    </SidePanel>
  );
}

function PhotosTab() {
  const { project, images, selectedId, update, add, addImages } = useEditor();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!project) return null;
  // album: a photo counts as used when it is on any page
  const used = new Set((syncedProject(project).spreads ?? [project.design]).flatMap(photoIds));
  const selected = project.design.objects.find((o) => o.id === selectedId);

  const place = (image: RuntimeImage) => {
    if (selected?.type === "image") {
      update(selected.id, { imageId: image.id, crop: { zoom: 1, fx: 0.5, fy: 0.45 } } as Partial<ImageObject>);
    } else {
      add(img(0, 0, 0, 0, { ...newImageBox(image, canvasPage(project.page).widthCm, project.page.heightCm), imageId: image.id, stroke: "#ffffff" }));
    }
  };

  return (
    <>
      <Section title="הגלריה שלכם" aside={<span className="text-xs text-ink-3">{project.imageIds.length}</span>}>
        <p className="mb-3 text-xs leading-relaxed text-ink-3">
          {selected?.type === "image" ? "לחצו על תמונה כדי להחליף את התמונה שנבחרה." : "גררו תמונה לעמוד או לחצו כדי להוסיף. גרירה על מסגרת קיימת מחליפה אותה."}
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {project.imageIds.map((id) => {
            const im = images[id];
            if (!im) return null;
            return (
              <button
                key={id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/album-image", id);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                onClick={() => place(im)}
                className="group relative aspect-square overflow-hidden rounded-md bg-paper-2"
                title={im.name}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.previewUrl} alt="" className="h-full w-full object-cover transition group-hover:scale-105" draggable={false} />
                {used.has(id) && (
                  <span className="absolute bottom-1 left-1 flex h-4 w-4 items-center justify-center rounded-full bg-sage text-white">
                    <Icon name="check" size={10} stroke={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <input
          ref={input}
          type="file"
          multiple
          className="hidden"
          accept={ACCEPTED_TYPES.join(",")}
          onChange={async (e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            setBusy(true);
            setErr(null);
            const ok: RuntimeImage[] = [];
            for (const f of files) {
              try {
                ok.push(await ingestFile(f));
              } catch (x) {
                setErr(`${f.name}: ${(x as Error).message}`);
              }
            }
            addImages(ok);
            setBusy(false);
          }}
        />
        <button className="btn-ghost mt-3 w-full py-2 text-sm" onClick={() => input.current?.click()} disabled={busy}>
          <Icon name="upload" size={15} /> {busy ? "מעלה…" : "העלאת תמונות נוספות"}
        </button>
        {err && <p className="mt-2 text-xs text-accent">{err}</p>}
      </Section>
    </>
  );
}

const SHAPES: { kind: ShapeKind; label: string; w: number; h: number; filled: boolean }[] = [
  { kind: "rect", label: "מלבן", w: 0.3, h: 0.2, filled: true },
  { kind: "circle", label: "עיגול", w: 0.2, h: 0.2, filled: true },
  { kind: "line", label: "קו", w: 0.4, h: 0.02, filled: false },
  { kind: "divider", label: "מפריד", w: 0.4, h: 0.03, filled: false },
  { kind: "flourish", label: "עיטור", w: 0.4, h: 0.06, filled: false },
  { kind: "corner", label: "פינה", w: 0.14, h: 0.14, filled: false },
  { kind: "star", label: "כוכב", w: 0.1, h: 0.1, filled: true },
  { kind: "heart", label: "לב", w: 0.1, h: 0.1, filled: true },
  { kind: "diamond", label: "מעוין", w: 0.1, h: 0.1, filled: true },
  { kind: "dots", label: "נקודות", w: 0.4, h: 0.3, filled: true },
  { kind: "wave-band", label: "גל", w: 1, h: 0.14, filled: true },
];

// small line drawings for the frame and shape buttons (24×24 view box)
const FRAME_ICONS: Record<string, string> = {
  rect: "M4 6h16v12H4z",
  circle: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z",
  arch: "M5 20V11a7 7 0 0 1 14 0v9z",
  ellipse: "M12 6c-5 0-9 2.7-9 6s4 6 9 6 9-2.7 9-6-4-6-9-6z",
  hexagon: "M12 3l8 4.5v9L12 21l-8-4.5v-9z",
  blob: "M7 5c3-2 8-1 10 1s3 6 1 9-6 5-9 4-5-4-5-7 0-5 3-7z",
};
const SHAPE_ICONS: Record<string, string> = {
  rect: "M4 7h16v10H4z",
  circle: "M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z",
  line: "M3 12h18",
  divider: "M3 12h7m4 0h7M12 10.5l1.5 1.5-1.5 1.5-1.5-1.5z",
  flourish: "M3 12c3-4 6 4 9 0s6 4 9 0",
  corner: "M5 19V5h14M8 16V8h8",
  star: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z",
  heart: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z",
  diamond: "M12 3l8 9-8 9-8-9z",
  dots: "M6 8h.01M12 8h.01M18 8h.01M6 14h.01M12 14h.01M18 14h.01",
  "wave-band": "M3 15c3-3 6 3 9 0s6 3 9 0v5H3z",
};

function MiniIcon({ d, filled }: { d: string; filled?: boolean }) {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} fillOpacity={filled ? 0.18 : undefined} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const TILE = "flex flex-col items-center justify-center gap-1 rounded-lg border border-line bg-white py-2.5 text-[11px] text-ink-2 transition hover:border-ink hover:text-ink";

type AddSection = "text" | "frames" | "shapes" | "doodles";
const ADD_SECTIONS: { id: AddSection; label: string; icon: string }[] = [
  { id: "text", label: "טקסט", icon: "text" },
  { id: "frames", label: "מסגרות", icon: "image" },
  { id: "shapes", label: "צורות", icon: "shape" },
  { id: "doodles", label: "קישוטים", icon: "brush" },
];

function AddTab() {
  const [section, setSection] = useState<AddSection>("text");
  return (
    <>
      {/* sub-tabs: one kind of item at a time instead of one long list */}
      <div className="sticky top-0 z-10 border-b border-line/70 bg-card px-3 py-2.5">
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-paper-2 p-1">
          {ADD_SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSection(s.id)}
              className={`flex flex-col items-center gap-0.5 rounded-md py-1.5 text-[11px] transition ${section === s.id ? "bg-white text-ink shadow-sm" : "text-ink-3 hover:text-ink"}`}
            >
              <Icon name={s.icon} size={16} />
              {s.label}
            </button>
          ))}
        </div>
      </div>
      {section === "text" && <TextSection />}
      {section === "frames" && <FramesSection />}
      {section === "shapes" && <ShapesSection />}
      {section === "doodles" && <DoodlesSection />}
    </>
  );
}

function TextSection() {
  const { add } = useEditor();
  const textPresets = [
    { label: "כותרת", sub: "Frank Ruhl · גדול", size: "text-2xl", o: { fontSize: 0.07, fontFamily: "Frank Ruhl Libre", fontStyle: "bold" as const, h: 0.1 } },
    { label: "כותרת משנה", sub: "Suez One", size: "text-lg", o: { fontSize: 0.045, fontFamily: "Suez One", h: 0.07 } },
    { label: "כיתוב", sub: "Assistant · קטן", size: "text-sm", o: { fontSize: 0.03, fontFamily: "Assistant", h: 0.06 } },
    { label: "כתב יד", sub: "Amatic", size: "text-2xl", o: { fontSize: 0.07, fontFamily: "Amatic SC", fontStyle: "bold" as const, h: 0.09 } },
  ];
  return (
    <Section title="הוספת טקסט">
      <div className="space-y-1.5">
        {textPresets.map((p) => (
          <button
            key={p.label}
            onClick={() => add(txt(0.15, 0.45, 0.7, p.o.h, p.o))}
            className="flex w-full items-center justify-between rounded-lg border border-line bg-white px-3 py-2.5 text-right transition hover:border-ink"
          >
            <span style={{ fontFamily: `"${p.o.fontFamily}"`, fontWeight: p.o.fontStyle ? 700 : 400 }} className={p.size}>
              {p.label}
            </span>
            <span className="text-[11px] text-ink-3">{p.sub}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-ink-3">לחיצה כפולה על הטקסט בעמוד פותחת את העריכה.</p>
    </Section>
  );
}

function FramesSection() {
  const { add } = useEditor();
  const frames = [
    ["rect", "מלבן"],
    ["circle", "עיגול"],
    ["arch", "קשת"],
    ["ellipse", "אליפסה"],
    ["hexagon", "משושה"],
    ["blob", "חופשי"],
  ] as const;
  return (
    <Section title="מסגרת תמונה ריקה">
      <div className="grid grid-cols-3 gap-1.5">
        {frames.map(([shape, label]) => (
          <button key={shape} onClick={() => add(img(0.3, 0.3, 0.4, 0.4, { shape, stroke: "#ffffff" }))} className={TILE}>
            <MiniIcon d={FRAME_ICONS[shape]} filled />
            {label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-ink-3">אחר כך גוררים לתוכה תמונה מהגלריה.</p>
    </Section>
  );
}

function ShapesSection() {
  const { add } = useEditor();
  return (
    <Section title="צורות ועיטורים">
      <div className="grid grid-cols-3 gap-1.5">
        {SHAPES.map((s) => (
          <button
            key={s.kind}
            onClick={() =>
              add(
                shp(s.kind, 0.5 - s.w / 2, s.kind === "wave-band" ? 1 - s.h : 0.5 - s.h / 2, s.w, s.h, {
                  fill: s.filled ? "#c96f53" : "transparent",
                  stroke: s.filled ? "transparent" : "#b08d57",
                  strokeWidth: s.filled ? 0 : 0.003,
                }),
              )
            }
            className={TILE}
          >
            <MiniIcon d={SHAPE_ICONS[s.kind] ?? SHAPE_ICONS.rect} filled={s.filled} />
            {s.label}
          </button>
        ))}
      </div>
    </Section>
  );
}

/** small canvas preview of one doodle */
export function DoodleThumb({ k, style, size = 44 }: { k: string; style: DoodleStyle; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = size * dpr;
    c.height = size * dpr;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawDoodle(ctx, k, style, size, size, DOODLE_INK, doodleColor(k), size * 0.025);
  }, [k, style, size]);
  return <canvas ref={ref} style={{ width: size, height: size }} />;
}

/** default colour: pastel fill, or a deeper colour for shapes that are only lines */
const doodleColor = (k: string) => {
  const i = Number(k.split(":")[1]) % 7;
  return isOpenDoodle(k) ? DOODLE_DEEP[i] : DOODLE_PASTELS[i];
};

/** 1092 hand-drawn decorations: 26 topics × 7 shapes × 6 styles */
function DoodlesSection() {
  const { add, project } = useEditor();
  const [fam, setFam] = useState(DOODLE_FAMILIES[0].id);
  const [style, setStyle] = useState<DoodleStyle>("line");
  if (!project) return null;
  const family = DOODLE_FAMILIES.find((f) => f.id === fam)!;
  const cp = canvasPage(project.page);
  const insert = (k: string) => {
    const unit = Math.min(cp.widthCm, cp.heightCm);
    const w = (0.16 * unit) / cp.widthCm, h = (0.16 * unit) / cp.heightCm;
    add(shp("doodle", 0.5 - w / 2, 0.5 - h / 2, w, h, { doodle: k, doodleStyle: style, stroke: DOODLE_INK, fill: doodleColor(k), strokeWidth: 0.0028 }));
  };
  return (
    <Section title="קישוטים מצוירים" aside={<span className="text-xs text-ink-3">1092</span>}>
      <label className="label" htmlFor="doodle-topic">נושא</label>
      <select
        id="doodle-topic"
        value={fam}
        onChange={(e) => setFam(e.target.value)}
        className="mb-3 w-full rounded-md border border-line bg-white px-2 py-1.5 text-sm focus:border-ink focus:outline-none"
      >
        {DOODLE_FAMILIES.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </select>
      <span className="label">סגנון</span>
      <div className="mb-3 grid grid-cols-3 gap-1">
        {DOODLE_STYLES.map((s) => (
          <button
            key={s.id}
            onClick={() => setStyle(s.id)}
            className={`rounded-md border py-1 text-[11px] ${style === s.id ? "border-ink bg-ink text-paper" : "border-line text-ink-2 hover:border-ink-3"}`}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-1">
        {family.shapes.map((_, i) => {
          const k = `${fam}:${i}`;
          return (
            <button
              key={k}
              onClick={() => insert(k)}
              title={`${family.name} · ${doodleNumber(k, style)}`}
              className="relative flex aspect-square items-center justify-center rounded-md border border-line bg-white hover:border-ink"
            >
              <DoodleThumb k={k} style={style} size={40} />
              <span className="absolute left-0.5 top-0 text-[8px] text-ink-3">{String(doodleNumber(k, style)).padStart(4, "0")}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] text-ink-3">לחיצה מוסיפה את הקישוט לעמוד. אפשר לשנות צבע, עובי וסגנון בחלונית המאפיינים.</p>
    </Section>
  );
}

const GRADIENTS = [
  ["#fbf3e8", "#ead8c0"],
  ["#eef3f5", "#c9d8e2"],
  ["#f1f3ea", "#cfd9c4"],
  ["#fdf0ec", "#e8b4a0"],
  ["#2a2622", "#4a4038"],
  ["#1f2a36", "#3e5468"],
];

function BackgroundTab() {
  const { project, setBackground, images, apply } = useEditor();
  if (!project) return null;
  const bg = project.design.background;
  const matchPhotos = async () => {
    await ensureColors(project.imageIds.map((id) => images[id]).filter(Boolean));
    apply((d) => adaptBackground(d), null);
  };
  return (
    <>
      <Section title="לפי צבעי התמונות">
        <p className="mb-2 text-xs leading-relaxed text-ink-3">גוון הרקע יותאם לצבעים הבולטים בתמונות שבעמוד, ובהירות הרקע תישמר.</p>
        <button className="btn-ghost w-full py-2 text-sm" onClick={matchPhotos}>
          <Icon name="sparkle" size={15} /> התאמת הצבעים לתמונות
        </button>
      </Section>
      <Section title="צבע אחיד">
        <Swatches value={bg.type === "color" ? bg.color : ""} onChange={(c) => setBackground({ type: "color", color: c === "transparent" ? "#ffffff" : c })} />
      </Section>
      <Section title="מעבר צבע">
        <div className="grid grid-cols-3 gap-1.5">
          {GRADIENTS.map(([from, to]) => (
            <button
              key={from}
              onClick={() => setBackground({ type: "gradient", from, to, angle: 90 })}
              className="h-12 rounded-lg border border-line"
              style={{ background: `linear-gradient(180deg, ${from}, ${to})` }}
            />
          ))}
        </div>
      </Section>
      <Section title="טקסטורה">
        <div className="grid grid-cols-3 gap-1.5">
          {TEXTURE_OPTIONS.map((t) => (
            <button
              key={t.id}
              onClick={() => setBackground({ type: "texture", texture: t.id, color: t.color, ink: t.ink })}
              className={`h-12 rounded-lg border text-[11px] ${bg.type === "texture" && bg.texture === t.id ? "border-ink" : "border-line"}`}
              style={{ background: t.color, color: t.ink }}
            >
              {t.label}
            </button>
          ))}
        </div>
        {bg.type === "texture" && (
          <div className="mt-3">
            <span className="label">צבע בסיס</span>
            <Swatches value={bg.color} onChange={(c) => setBackground({ ...bg, color: c })} />
          </div>
        )}
      </Section>
      <Section title="תמונת רקע">
        <div className="grid grid-cols-4 gap-1.5">
          {project.imageIds.map((id) =>
            images[id] ? (
              <button key={id} onClick={() => setBackground({ type: "image", imageId: id, opacity: 0.35 })} className="aspect-square overflow-hidden rounded-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={images[id].previewUrl} alt="" className="h-full w-full object-cover" />
              </button>
            ) : null,
          )}
        </div>
        {bg.type === "image" && (
          <div className="mt-3">
            <Slider label="שקיפות" value={bg.opacity} min={0.05} max={1} onChange={(v) => setBackground({ ...bg, opacity: v } as Background)} scale={100} unit="%" />
          </div>
        )}
      </Section>
    </>
  );
}
