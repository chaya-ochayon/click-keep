"use client";
import { createContext, useContext, useState } from "react";
import { DOODLE_STYLES, doodleNumber } from "@/lib/doodles";
import { FONTS, FONT_GROUPS, dims, ltr } from "@/lib/constants";
import { DEFAULT_EDGE, EDGE_OPTIONS, edgeSides, packSides } from "@/lib/edges";
import type { EdgeSides } from "@/lib/types";
import { qualityReport } from "@/lib/export";
import type { ClipShape, EditorObject, ImageObject, ShapeObject, TextObject } from "@/lib/types";
import { useEditor } from "@/store/editor";
import { canvasPage, isAlbum, sheetPage, spreadLabel } from "@/lib/album";
import { Icon } from "../ui/Icon";
import { Section, Slider, Swatches, Toggle } from "./controls";
import { Rail, SidePanel, usePanel, type PanelState } from "./SidePanel";

const SHAPE_OPTIONS: { id: ClipShape; label: string }[] = [
  { id: "rect", label: "מלבן" },
  { id: "circle", label: "עיגול" },
  { id: "ellipse", label: "אליפסה" },
  { id: "arch", label: "קשת" },
  { id: "hexagon", label: "משושה" },
  { id: "diamond", label: "מעוין" },
  { id: "wave", label: "גלים" },
  { id: "torn", label: "נייר קרוע" },
  { id: "blob", label: "חופשי" },
];

const pct = (v: number) => `${Math.round(v * 100)}%`;

interface Tab {
  id: string;
  label: string;
  icon: string;
  node: React.ReactNode;
}

/** last opened group for each kind of object, so moving between photos keeps the same options open */
const lastTab: Record<string, string> = {};

/** The options of the selected object, arranged like the tools panel: a button for each group, one group open. */
function Tabbed({ kind, tabs, panel, header, footer }: { kind: string; tabs: Tab[]; panel: PanelState; header: React.ReactNode; footer?: React.ReactNode }) {
  const [picked, setPicked] = useState(lastTab[kind]);
  const tab = tabs.find((t) => t.id === picked) ?? tabs[0];
  return (
    <>
      {panel.open && (
        <div className="min-w-0 flex-1 overflow-y-auto">
          {header}
          <div key={tab.id}>{tab.node}</div>
          {footer}
        </div>
      )}
      <Rail
        side="left"
        items={tabs}
        active={panel.open ? tab.id : null}
        onPick={(id) => {
          lastTab[kind] = id;
          setPicked(id);
          panel.setOpen(true);
        }}
      />
    </>
  );
}

/**
 * The objects an option tab changes together. Empty = only the object the tab shows.
 * With several selected photos (or texts), the tab shows the first one and every
 * change is written to all of them, so they end up with the same setting.
 */
const GroupCtx = createContext<string[]>([]);

function useSet<T extends EditorObject>(o: T) {
  const { update, updateMany } = useEditor();
  const group = useContext(GroupCtx);
  return (p: Partial<T>, key?: string | null) => {
    if (group.length < 2) return update(o.id, p as Partial<EditorObject>, key);
    // slider moves merge into one undo step per field, like a single object
    const k = key === undefined ? `group:${group.join(",")}:${Object.keys(p).sort().join(",")}` : key;
    updateMany(Object.fromEntries(group.map((id) => [id, p as Partial<EditorObject>])), k);
  };
}

export function Inspector({ onEditText }: { onEditText: (id: string) => void }) {
  const { project, selectedId, selectedIds } = useEditor();
  const panel = usePanel("inspector", 340, 270, 620);
  if (!project) return null;
  const obj = project.design.objects.find((o) => o.id === selectedId);
  const many = project.design.objects.filter((o) => selectedIds.includes(o.id));

  return (
    <SidePanel side="left" panel={panel} label="חלונית המאפיינים">
      {many.length > 1 ? (
        <MultiPanel objs={many} panel={panel} />
      ) : obj ? (
        <ObjectPanel key={obj.id} obj={obj} onEditText={onEditText} panel={panel} />
      ) : (
        panel.open && (
          <div className="min-w-0 flex-1 overflow-y-auto">
            <PageInfo />
          </div>
        )
      )}
    </SidePanel>
  );
}

function PageInfo() {
  const { project, images } = useEditor();
  if (!project) return null;
  const report = qualityReport(project.design, canvasPage(project.page), images);
  const empty = project.design.objects.filter((o) => o.type === "image" && !o.imageId).length;
  return (
    <>
      <Section title={isAlbum(project.page) ? `אלבום · ${spreadLabel(project.active ?? 0)}` : "העמוד"}>
        <p className="text-sm text-ink-2">
          {isAlbum(project.page) && <>{project.page.pageCount} עמודים · </>}
          {dims(canvasPage(project.page).widthCm, project.page.heightCm)} ס״מ לעמוד
          {isAlbum(project.page) && <> (2 דפים של {dims(sheetPage(project.page).widthCm, project.page.heightCm)})</>} · {project.design.objects.length} רכיבים
        </p>
        <p className="mt-3 text-xs leading-relaxed text-ink-3">
          לחצו על רכיב בעמוד כדי לערוך אותו. לחיצה כפולה על טקסט פותחת עריכה, ולחיצה כפולה על תמונה מפעילה מצב חיתוך.
        </p>
      </Section>
      <Section title="בדיקת איכות להדפסה">
        {report.length === 0 && <p className="text-sm text-ink-3">אין תמונות בעמוד.</p>}
        <ul className="space-y-1.5">
          {report.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate text-ink-2">{r.name}</span>
              <span className={`shrink-0 rounded-full px-2 py-0.5 tabular-nums ${r.low ? "bg-accent/10 text-accent-2" : "bg-sage/10 text-sage"}`}>{ltr(`${r.dpi} DPI`)}</span>
            </li>
          ))}
        </ul>
        {empty > 0 && <p className="mt-3 text-xs text-accent-2">{empty} מסגרות ריקות – גררו אליהן תמונות או מחקו אותן.</p>}
      </Section>
      <Section title="קיצורי מקלדת">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs text-ink-2">
          <dt className="font-mono text-ink-3">Ctrl+Z</dt><dd>ביטול</dd>
          <dt className="font-mono text-ink-3">Ctrl+Y</dt><dd>שחזור</dd>
          <dt className="font-mono text-ink-3">Delete</dt><dd>מחיקת רכיב</dd>
          <dt className="font-mono text-ink-3">Ctrl+S</dt><dd>שמירה</dd>
          <dt className="font-mono text-ink-3">Ctrl+C / V</dt><dd>העתקה והדבקה (גם לכפולה אחרת)</dd>
          <dt className="font-mono text-ink-3">Ctrl+D</dt><dd>שכפול</dd>
          <dt className="font-mono text-ink-3">חיצים</dt><dd>הזזה עדינה</dd>
          <dt className="font-mono text-ink-3">Shift+לחיצה</dt><dd>בחירה מרובה (הוספה / הסרה)</dd>
          <dt className="font-mono text-ink-3">גרירה על הרקע</dt><dd>בחירת כמה רכיבים במלבן</dd>
          <dt className="font-mono text-ink-3">Ctrl+A</dt><dd>בחירת כל הרכיבים</dd>
          <dt className="font-mono text-ink-3">Esc</dt><dd>ביטול בחירה</dd>
          <dt className="font-mono text-ink-3">PgUp / PgDn</dt><dd>כפולה קודמת / הבאה</dd>
          <dt className="font-mono text-ink-3">גלגלת</dt><dd>הגדלת התמונה במצב חיתוך</dd>
        </dl>
      </Section>
    </>
  );
}

/** Several objects selected: arrange them together. */
function MultiPanel({ objs, panel }: { objs: EditorObject[]; panel: PanelState }) {
  const { updateMany, removeMany, duplicateMany, reorderMany, selectMany } = useEditor();
  const ids = objs.map((o) => o.id);
  const free = objs.filter((o) => !o.locked);
  const L = Math.min(...free.map((o) => o.x)), R = Math.max(...free.map((o) => o.x + o.w));
  const T = Math.min(...free.map((o) => o.y)), B = Math.max(...free.map((o) => o.y + o.h));
  const many = (fn: (o: EditorObject) => Partial<EditorObject>) =>
    updateMany(Object.fromEntries(free.map((o) => [o.id, fn(o)])), null);

  const align = (where: string) =>
    many((o) =>
      where === "right" ? { x: R - o.w }
      : where === "centerH" ? { x: (L + R) / 2 - o.w / 2 }
      : where === "left" ? { x: L }
      : where === "top" ? { y: T }
      : where === "middle" ? { y: (T + B) / 2 - o.h / 2 }
      : { y: B - o.h },
    );

  const distribute = (axis: "x" | "y") => {
    if (free.length < 3) return;
    const size = axis === "x" ? "w" : "h";
    const sorted = [...free].sort((a, b) => a[axis] - b[axis]);
    const span = (axis === "x" ? R - L : B - T) - sorted.reduce((t, o) => t + o[size], 0);
    const gap = span / (sorted.length - 1);
    let pos = axis === "x" ? L : T;
    const patches: Record<string, Partial<EditorObject>> = {};
    for (const o of sorted) {
      patches[o.id] = { [axis]: pos };
      pos += o[size] + gap;
    }
    updateMany(patches, null);
  };

  const texts = objs.filter((o): o is TextObject => o.type === "text");
  const photos = objs.filter((o): o is ImageObject => o.type === "image");
  const allLocked = objs.every((o) => o.locked);

  const header = (
      <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
        <h3 className="font-display text-lg font-bold">{objs.length} רכיבים נבחרו</h3>
        <div className="flex">
          <button className="icon-btn" title="שכפול (Ctrl+D)" onClick={() => duplicateMany(ids)}>
            <Icon name="copy" size={17} />
          </button>
          <button className="icon-btn" title={allLocked ? "שחרור נעילה" : "נעילה"} onClick={() => updateMany(Object.fromEntries(ids.map((id) => [id, { locked: !allLocked }])), null)}>
            <Icon name={allLocked ? "lock" : "unlock"} size={17} />
          </button>
          <button className="icon-btn hover:!bg-accent hover:!text-white" title="מחיקה (Delete)" onClick={() => removeMany(ids)}>
            <Icon name="trash" size={17} />
          </button>
        </div>
      </div>
  );
  const footer = (
      <div className="px-4 pb-4">
        <button className="btn-ghost w-full py-2 text-sm" onClick={() => selectMany([])}>
          ביטול הבחירה
        </button>
      </div>
  );
  const alignment = (
      <Section title="יישור הרכיבים זה לזה">
        <div className="mb-3 grid grid-cols-6 gap-1">
          {[
            ["right", "alignRight", "יישור לימין"],
            ["centerH", "alignCenterH", "מרכז אופקי"],
            ["left", "alignLeft", "יישור לשמאל"],
            ["top", "alignTop", "יישור למעלה"],
            ["middle", "alignMiddle", "מרכז אנכי"],
            ["bottom", "alignBottom", "יישור למטה"],
          ].map(([w, icon, label]) => (
            <button key={w} className="icon-btn h-8 w-full border border-line" title={label} disabled={!free.length} onClick={() => align(w)}>
              <Icon name={icon} size={16} />
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1">
          <button className="btn-ghost px-2 py-1.5 text-xs" disabled={free.length < 3} onClick={() => distribute("x")}>
            ריווח שווה לרוחב
          </button>
          <button className="btn-ghost px-2 py-1.5 text-xs" disabled={free.length < 3} onClick={() => distribute("y")}>
            ריווח שווה לגובה
          </button>
          <button className="btn-ghost px-2 py-1.5 text-xs" disabled={!free.length} onClick={() => many((o) => ({ w: free[0].w, h: free[0].h, x: o.x + o.w / 2 - free[0].w / 2, y: o.y + o.h / 2 - free[0].h / 2 }))}>
            גודל אחיד
          </button>
          <button className="btn-ghost px-2 py-1.5 text-xs" disabled={!free.length} onClick={() => many((o) => ({ x: o.x + 0.5 - (L + R) / 2 }))}>
            מרכוז הקבוצה בעמוד
          </button>
        </div>
      </Section>
  );
  const layers = (
      <Section title="שכבות">
        <div className="grid grid-cols-2 gap-1">
          <button className="btn-ghost px-2 py-1.5 text-xs" onClick={() => reorderMany(ids, "top")}>
            <Icon name="top" size={14} /> הבאה לחזית
          </button>
          <button className="btn-ghost px-2 py-1.5 text-xs" onClick={() => reorderMany(ids, "bottom")}>
            <Icon name="bottom" size={14} /> שליחה לרקע
          </button>
        </div>
        <Slider label="אטימות" value={objs[0].opacity} min={0.05} max={1} onChange={(v) => updateMany(Object.fromEntries(ids.map((id) => [id, { opacity: v }])), "multi:opacity")} scale={100} unit="%" />
      </Section>
  );
  // the same option tabs as for a single photo / text, applied to all of them at once
  const note = (n: number, what: string) => (
    <p className="mx-4 mt-3 rounded-md bg-paper-2 px-2.5 py-1.5 text-[11px] text-ink-3">השינוי יחול על כל {n} ה{what} שנבחרו.</p>
  );
  const forPhotos = (node: React.ReactNode) => (
    <GroupCtx.Provider value={photos.map((p) => p.id)}>
      {note(photos.length, "תמונות")}
      {node}
    </GroupCtx.Provider>
  );
  const forTexts = (node: React.ReactNode) => (
    <GroupCtx.Provider value={texts.map((t) => t.id)}>
      {note(texts.length, "טקסטים")}
      {node}
    </GroupCtx.Provider>
  );
  const p0 = photos[0], t0 = texts[0];
  const photoTabs: Tab[] = p0
    ? [
        { id: "shape", label: "צורת המסגרת", icon: "shape", node: forPhotos(<FrameShapeTab o={p0} />) },
        { id: "frame", label: "מסגרת", icon: "frame", node: forPhotos(<FrameTab o={p0} />) },
        { id: "edges", label: "קצוות", icon: "brush", node: forPhotos(<EdgesTab o={p0} />) },
        { id: "blur", label: "טשטוש", icon: "blur", node: forPhotos(<BlurTab o={p0} />) },
        { id: "effects", label: "אפקטים", icon: "sparkle", node: forPhotos(<EffectsTab o={p0} />) },
      ]
    : [];
  const textTabs: Tab[] = t0
    ? [
        { id: "font", label: "גופן", icon: "font", node: forTexts(<FontTab o={t0} />) },
        { id: "color", label: "צבע הטקסט", icon: "palette", node: forTexts(<TextColorTab o={t0} />) },
        { id: "spacing", label: "ריווח ורקע", icon: "spacing", node: forTexts(<SpacingTab o={t0} />) },
      ]
    : [];
  const tabs: Tab[] = [
    ...photoTabs,
    ...textTabs,
    { id: "align", label: "יישור", icon: "alignRight", node: alignment },
    { id: "layers", label: "שכבות", icon: "layers", node: layers },
  ];
  return <Tabbed kind="many" tabs={tabs} panel={panel} header={header} footer={footer} />;
}

function QualityBadge({ id }: { id: string }) {
  const { project, images } = useEditor();
  if (!project) return null;
  const r = qualityReport(project.design, canvasPage(project.page), images).find((x) => x.id === id);
  if (!r) return null;
  return (
    <div className={`mx-4 mb-4 flex items-start gap-2 rounded-lg p-3 text-xs ${r.low ? "bg-accent/10 text-accent-2" : "bg-sage/10 text-sage"}`}>
      <Icon name={r.low ? "warn" : "check"} size={15} />
      <span>
        {r.low ? `רזולוציה נמוכה להדפסה (${ltr(r.dpi + " DPI")}). מומלץ להקטין את המסגרת או להחליף תמונה.` : `איכות מתאימה להדפסה (${ltr(r.dpi + " DPI")}).`}
      </span>
    </div>
  );
}

/** The groups of options of each kind of object. */
function objectTabs(o: EditorObject, onEditText: (id: string) => void): Tab[] {
  const position: Tab = { id: "position", label: "מיקום", icon: "layers", node: <PositionTab obj={o} /> };
  if (o.type === "image")
    return [
      { id: "crop", label: "חיתוך", icon: "crop", node: <CropTab o={o} /> },
      { id: "shape", label: "צורת המסגרת", icon: "shape", node: <FrameShapeTab o={o} /> },
      { id: "frame", label: "מסגרת", icon: "frame", node: <FrameTab o={o} /> },
      { id: "edges", label: "קצוות", icon: "brush", node: <EdgesTab o={o} /> },
      { id: "blur", label: "טשטוש", icon: "blur", node: <BlurTab o={o} /> },
      { id: "effects", label: "אפקטים", icon: "sparkle", node: <EffectsTab o={o} /> },
      position,
    ];
  if (o.type === "text")
    return [
      { id: "content", label: "תוכן", icon: "text", node: <TextContentTab o={o} onEditText={onEditText} /> },
      { id: "font", label: "גופן", icon: "font", node: <FontTab o={o} /> },
      { id: "color", label: "צבע", icon: "palette", node: <TextColorTab o={o} /> },
      { id: "spacing", label: "ריווח ורקע", icon: "spacing", node: <SpacingTab o={o} /> },
      position,
    ];
  if (o.kind === "doodle")
    return [
      { id: "style", label: "סגנון", icon: "shape", node: <DoodleStyleTab o={o} /> },
      { id: "line", label: "צבע הקו", icon: "brush", node: <DoodleLineTab o={o} /> },
      ...(o.doodleStyle === "fill" ? [{ id: "fill", label: "מילוי", icon: "palette", node: <DoodleFillTab o={o} /> }] : []),
      position,
    ];
  return [
    { id: "fill", label: "מילוי", icon: "palette", node: <ShapeFillTab o={o} /> },
    { id: "line", label: "קו מתאר", icon: "frame", node: <ShapeLineTab o={o} /> },
    position,
  ];
}

function ObjectPanel({ obj, onEditText, panel }: { obj: EditorObject; onEditText: (id: string) => void; panel: PanelState }) {
  const { update, remove, duplicate, images } = useEditor();
  const set = (patch: Partial<EditorObject>, key?: string | null) => update(obj.id, patch, key);
  const title = obj.type === "image" ? "תמונה" : obj.type === "text" ? "טקסט" : "צורה";

  const header = (
      <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
        <h3 className="font-display text-lg font-bold">{title}</h3>
        <div className="flex">
          <button className="icon-btn" title="שכפול (Ctrl+D)" onClick={() => duplicate(obj.id)}>
            <Icon name="copy" size={17} />
          </button>
          <button className="icon-btn" title={obj.locked ? "שחרור נעילה" : "נעילה"} onClick={() => set({ locked: !obj.locked })}>
            <Icon name={obj.locked ? "lock" : "unlock"} size={17} />
          </button>
          <button className="icon-btn hover:!bg-accent hover:!text-white" title="מחיקה (Delete)" onClick={() => remove(obj.id)}>
            <Icon name="trash" size={17} />
          </button>
        </div>
      </div>
  );
  return (
    <Tabbed
      kind={obj.type === "shape" && obj.kind === "doodle" ? "doodle" : obj.type}
      tabs={objectTabs(obj, onEditText)}
      panel={panel}
      header={header}
      footer={obj.type === "image" && obj.imageId && images[obj.imageId] && <QualityBadge id={obj.id} />}
    />
  );
}

function PositionTab({ obj }: { obj: EditorObject }) {
  const { update, reorder } = useEditor();
  const set = (patch: Partial<EditorObject>, key?: string | null) => update(obj.id, patch, key);

  const align = (where: string) => {
    const p: Partial<EditorObject> = {};
    if (where === "right") p.x = 1 - obj.w;
    if (where === "centerH") p.x = 0.5 - obj.w / 2;
    if (where === "left") p.x = 0;
    if (where === "top") p.y = 0;
    if (where === "middle") p.y = 0.5 - obj.h / 2;
    if (where === "bottom") p.y = 1 - obj.h;
    set(p, null);
  };

  return (
      <Section title="מיקום ושכבות">
        <div className="mb-3 grid grid-cols-6 gap-1">
          {[
            ["right", "alignRight", "יישור לימין"],
            ["centerH", "alignCenterH", "מרכז אופקי"],
            ["left", "alignLeft", "יישור לשמאל"],
            ["top", "alignTop", "יישור למעלה"],
            ["middle", "alignMiddle", "מרכז אנכי"],
            ["bottom", "alignBottom", "יישור למטה"],
          ].map(([w, icon, label]) => (
            <button key={w} className="icon-btn h-8 w-full border border-line" title={label} onClick={() => align(w)}>
              <Icon name={icon} size={16} />
            </button>
          ))}
        </div>
        <div className="mb-3 grid grid-cols-4 gap-1">
          {[
            ["top", "top", "הבאה לחזית"],
            ["up", "up", "שכבה למעלה"],
            ["down", "down", "שכבה למטה"],
            ["bottom", "bottom", "שליחה לרקע"],
          ].map(([d, icon, label]) => (
            <button key={d} className="icon-btn h-8 w-full border border-line" title={label} onClick={() => reorder(obj.id, d as "up")}>
              <Icon name={icon} size={16} />
            </button>
          ))}
        </div>
        <Slider label="סיבוב" value={Math.round(obj.rotation)} min={-180} max={180} step={1} onChange={(v) => set({ rotation: v })} unit="°" />
        <Slider label="אטימות" value={obj.opacity} min={0.05} max={1} onChange={(v) => set({ opacity: v })} scale={100} unit="%" />
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-ink-3">
          <span>רוחב {pct(obj.w)}</span>
          <span>גובה {pct(obj.h)}</span>
        </div>
      </Section>
  );
}

function CropTab({ o }: { o: ImageObject }) {
  const set = useSet<ImageObject>(o);
  const { cropId, cropFree, setCrop } = useEditor();
  const panning = cropId === o.id && !cropFree;
  const free = cropId === o.id && cropFree;
  return (
      <Section title="חיתוך">
        {!o.imageId ? (
          <p className="text-xs text-ink-3">מסגרת ריקה – לחצו על תמונה בגלריה או גררו אותה לכאן.</p>
        ) : (
          <>
            <p className="mb-2 text-xs leading-relaxed text-ink-3">
              גררו את הידית <span className="inline-block rounded-full border border-accent px-1 text-accent">✥</span> שבמרכז התמונה כדי להזיז אותה בתוך המסגרת, וגלגלת העכבר מגדילה או מקטינה.
            </p>
            <button className={`mb-1.5 w-full ${free ? "btn-accent" : "btn-ghost"} px-3 py-2 text-sm`} onClick={() => setCrop(free ? null : o.id, true)}>
              <Icon name="crop" size={15} /> {free ? "סיום חיתוך" : "חיתוך חופשי, ללא פרופורציה"}
            </button>
            <p className="mb-3 text-[11px] leading-snug text-ink-3">גוררים את הסימונים שבקצוות ובפינות, ומשאירים רק את החלק הרצוי. התמונה עצמה לא זזה.</p>
            <button className={`mb-3 w-full ${panning ? "btn-accent" : "btn-ghost"} px-3 py-2 text-sm`} onClick={() => setCrop(panning ? null : o.id)}>
              <Icon name="image" size={15} /> {panning ? "סיום הזזה" : "הזזת התמונה בתוך המסגרת"}
            </button>
            <Slider label="הגדלה" value={o.crop.zoom} min={1} max={Math.max(4, o.crop.zoom)} onChange={(v) => set({ crop: { ...o.crop, zoom: v } })} decimals={2} unit="×" />
            <Slider label="מיקוד אופקי" value={o.crop.fx} min={0} max={1} onChange={(v) => set({ crop: { ...o.crop, fx: v } })} scale={100} unit="%" />
            <Slider label="מיקוד אנכי" value={o.crop.fy} min={0} max={1} onChange={(v) => set({ crop: { ...o.crop, fy: v } })} scale={100} unit="%" />
            <div className="mt-2 flex gap-2">
              <button className="btn-ghost flex-1 px-2 py-1.5 text-xs" onClick={() => set({ crop: { zoom: 1, fx: 0.5, fy: 0.5 } }, null)}>
                איפוס חיתוך
              </button>
              <button className="btn-ghost flex-1 px-2 py-1.5 text-xs" onClick={() => set({ imageId: null }, null)}>
                הסרת התמונה
              </button>
            </div>
          </>
        )}
      </Section>
  );
}

function FrameShapeTab({ o }: { o: ImageObject }) {
  const set = useSet<ImageObject>(o);
  return (
      <Section title="צורת המסגרת">
        <div className="grid grid-cols-3 gap-1">
          {SHAPE_OPTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => set({ shape: s.id }, null)}
              className={`rounded-md border py-1.5 text-xs ${o.shape === s.id ? "border-ink bg-ink text-paper" : "border-line text-ink-2 hover:border-ink-3"}`}
            >
              {s.label}
            </button>
          ))}
        </div>
        {o.shape === "rect" && (
          <div className="mt-3">
            <Slider label="פינות מעוגלות" value={o.radius} min={0} max={0.15} step={0.002} onChange={(v) => set({ radius: v })} scale={1000} />
          </div>
        )}
      </Section>
  );
}

function FrameTab({ o }: { o: ImageObject }) {
  const set = useSet<ImageObject>(o);
  return (
      <Section
        title="מסגרת"
        aside={
          <button className="text-xs text-accent" onClick={() => set({ strokeWidth: o.strokeWidth > 0 ? 0 : 0.008, innerStroke: o.strokeWidth > 0 ? null : o.innerStroke }, null)}>
            {o.strokeWidth > 0 ? "הסרה" : "הוספה"}
          </button>
        }
      >
        {o.strokeWidth > 0 ? (
          <>
            <Swatches value={o.stroke} onChange={(c) => set({ stroke: c })} />
            <div className="mt-3">
              <Slider label="עובי" value={o.strokeWidth} min={0.001} max={0.04} step={0.001} onChange={(v) => set({ strokeWidth: v })} scale={1000} />
            </div>
            <Toggle
              label="מסגרת כפולה"
              on={!!o.innerStroke}
              onChange={(v) => set({ innerStroke: v ? { color: o.stroke === "#ffffff" ? "#2f2a25" : o.stroke, width: 0.002, gap: 0.01 } : null })}
            />
          </>
        ) : (
          <p className="text-xs text-ink-3">ללא מסגרת</p>
        )}
      </Section>
  );
}

function EdgesTab({ o }: { o: ImageObject }) {
  const set = useSet<ImageObject>(o);
  return (
      <Section title="קצוות התמונה">
        <div className="grid grid-cols-4 gap-1">
          {[{ kind: null, label: "חדים" }, ...EDGE_OPTIONS].map((x) => (
            <button
              key={x.kind ?? "none"}
              onClick={() => set({ edge: x.kind ? { ...DEFAULT_EDGE, ...o.edge, kind: x.kind } : null }, null)}
              className={`rounded-md border px-1 py-1.5 text-xs ${(o.edge?.kind ?? null) === x.kind ? "border-ink bg-ink text-paper" : "border-line text-ink-2 hover:border-ink-3"}`}
            >
              {x.label}
            </button>
          ))}
        </div>
        {o.edge && (
          <div className="mt-3">
            <Slider label="רוחב המריחה" value={o.edge.size} min={0.04} max={0.4} step={0.005} onChange={(v) => set({ edge: { ...o.edge!, size: v } })} scale={100} unit="%" />
            <div className="mb-2 grid grid-cols-3 gap-1">
              {([["all", "כל הצדדים"], ["x", "ימין ושמאל"], ["y", "למעלה ולמטה"]] as const).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => set({ edge: { ...o.edge!, sides: id } }, null)}
                  className={`rounded-md border py-1.5 text-xs ${o.edge!.sides === id ? "border-ink bg-ink text-paper" : "border-line text-ink-2 hover:border-ink-3"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <SidesPicker
              value={edgeSides(o.edge.sides)}
              onChange={(s) => set({ edge: { ...o.edge!, sides: packSides(s) } }, null)}
            />
            {o.edge.kind !== "fade" && (
              <button className="btn-ghost w-full px-2 py-1.5 text-xs" onClick={() => set({ edge: { ...o.edge!, seed: Math.floor(Math.random() * 1e6) } }, null)}>
                משיכות מכחול אחרות
              </button>
            )}
            <p className="mt-2 text-[11px] leading-snug text-ink-3">במצב זה המסגרת, הצל והשוליים מוסתרים.</p>
          </div>
        )}
      </Section>
  );
}

/** Choose single sides: a small photo diagram with a button on each side. At least one side stays on. */
function SidesPicker({ value, onChange }: { value: EdgeSides; onChange: (s: EdgeSides) => void }) {
  const toggle = (k: keyof EdgeSides) => {
    const next = { ...value, [k]: !value[k] };
    if (!next.top && !next.right && !next.bottom && !next.left) return;
    onChange(next);
  };
  const btn = (k: keyof EdgeSides, label: string, cls: string) => (
    <button
      onClick={() => toggle(k)}
      title={label}
      className={`rounded-md border text-[11px] ${cls} ${value[k] ? "border-ink bg-ink text-paper" : "border-line text-ink-2 hover:border-ink-3"}`}
    >
      {label}
    </button>
  );
  return (
    <div className="mb-2">
      <p className="mb-1 text-[11px] text-ink-3">או בחירה חופשית של צדדים (אפשר גם צד אחד בלבד):</p>
      {/* dir=ltr so the left button really sits on the left of the diagram */}
      <div dir="ltr" className="mx-auto grid w-40 grid-cols-[2.6rem_1fr_2.6rem] grid-rows-[1.6rem_3.2rem_1.6rem] gap-1">
        <div />
        {btn("top", "למעלה", "")}
        <div />
        {btn("left", "שמאל", "")}
        <div className="rounded-sm border border-dashed border-line bg-black/5" />
        {btn("right", "ימין", "")}
        <div />
        {btn("bottom", "למטה", "")}
        <div />
      </div>
    </div>
  );
}

function BlurTab({ o }: { o: ImageObject }) {
  const set = useSet<ImageObject>(o);
  const blur = o.blur ?? 0;
  return (
      <Section title="טשטוש התמונה">
        <Slider label="עוצמת הטשטוש" value={blur} min={0} max={1} onChange={(v) => set({ blur: v })} scale={100} unit="%" />
        <div className="mt-3 grid grid-cols-4 gap-1">
          {([[0, "ללא"], [0.15, "עדין"], [0.4, "בינוני"], [0.8, "חזק"]] as const).map(([v, label]) => (
            <button
              key={v}
              onClick={() => set({ blur: v }, null)}
              className={`rounded-md border py-1.5 text-xs ${blur === v ? "border-ink bg-ink text-paper" : "border-line text-ink-2 hover:border-ink-3"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-snug text-ink-3">מתאים לתמונה שמשמשת רקע לטקסט או לתמונות אחרות. הקובץ המקורי לא משתנה.</p>
      </Section>
  );
}

function EffectsTab({ o }: { o: ImageObject }) {
  const set = useSet<ImageObject>(o);
  return (
      <Section title="אפקטים">
        <Toggle label="צל" on={o.shadow} onChange={(v) => set({ shadow: v })} />
        <Toggle label="שוליים בסגנון פולארויד" on={!!o.matte} onChange={(v) => set({ matte: v ? { color: "#ffffff", pad: 0.018, bottom: 0.07 } : null })} />
        {o.matte && (
          <div className="mt-2">
            <Slider label="רוחב שוליים" value={o.matte.pad} min={0.005} max={0.08} step={0.001} onChange={(v) => set({ matte: { ...o.matte!, pad: v } })} scale={1000} />
            <Slider label="שוליים תחתונים" value={o.matte.bottom} min={0.005} max={0.15} step={0.001} onChange={(v) => set({ matte: { ...o.matte!, bottom: v } })} scale={1000} />
            <Swatches value={o.matte.color} onChange={(c) => set({ matte: { ...o.matte!, color: c } })} />
          </div>
        )}
      </Section>
  );
}

function TextContentTab({ o, onEditText }: { o: TextObject; onEditText: (id: string) => void }) {
  const set = useSet<TextObject>(o);
  return (
      <Section title="תוכן" aside={<button className="text-xs text-accent" onClick={() => onEditText(o.id)}>עריכה על העמוד</button>}>
        <textarea dir="rtl" className="field min-h-20 resize-y" value={o.text} onChange={(e) => set({ text: e.target.value }, `${o.id}:text`)} />
      </Section>
  );
}

function FontTab({ o }: { o: TextObject }) {
  const set = useSet<TextObject>(o);
  const bold = o.fontStyle.includes("bold");
  const italic = o.fontStyle.includes("italic");
  const style = (b: boolean, i: boolean) => (b && i ? "italic bold" : b ? "bold" : i ? "italic" : "normal") as TextObject["fontStyle"];
  return (
      <Section title="גופן">
        <select className="field mb-3" value={o.fontFamily} onChange={(e) => set({ fontFamily: e.target.value }, null)} style={{ fontFamily: `"${o.fontFamily}"` }}>
          {!FONTS.some((f) => f.family === o.fontFamily) && <option value={o.fontFamily}>{o.fontFamily}</option>}
          {FONT_GROUPS.map((g) => (
            <optgroup key={g} label={g}>
              {FONTS.filter((f) => f.group === g).map((f) => (
                <option key={f.family} value={f.family} style={{ fontFamily: `"${f.family}"` }}>
                  {f.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <Slider label="גודל" value={o.fontSize} min={0.012} max={0.2} step={0.001} onChange={(v) => set({ fontSize: v })} scale={1000} />
        <div className="mt-2 flex gap-1">
          <button className="icon-btn border border-line font-bold" data-on={bold} onClick={() => set({ fontStyle: style(!bold, italic) }, null)}>
            B
          </button>
          <button className="icon-btn border border-line italic" data-on={italic} onClick={() => set({ fontStyle: style(bold, !italic) }, null)}>
            I
          </button>
          <span className="mx-1 w-px bg-line" />
          {(
            [
              ["right", "alignRight"],
              ["center", "alignCenterH"],
              ["left", "alignLeft"],
            ] as const
          ).map(([a, icon]) => (
            <button key={a} className="icon-btn border border-line" data-on={o.align === a} onClick={() => set({ align: a }, null)}>
              <Icon name={icon} size={16} />
            </button>
          ))}
        </div>
      </Section>
  );
}

function TextColorTab({ o }: { o: TextObject }) {
  const set = useSet<TextObject>(o);
  return (
      <Section title="צבע">
        <Swatches value={o.color} onChange={(c) => set({ color: c })} />
      </Section>
  );
}

function SpacingTab({ o }: { o: TextObject }) {
  const set = useSet<TextObject>(o);
  return (
      <Section title="ריווח ורקע">
        <Slider label="ריווח אותיות" value={o.letterSpacing} min={-2} max={12} step={0.5} onChange={(v) => set({ letterSpacing: v })} decimals={1} />
        <Slider label="גובה שורה" value={o.lineHeight} min={0.8} max={2.2} step={0.05} onChange={(v) => set({ lineHeight: v })} decimals={2} />
        <Toggle label="רקע לטקסט" on={!!o.background} onChange={(v) => set({ background: v ? "rgba(255,255,255,0.85)" : null })} />
        {o.background && <Swatches value={o.background} onChange={(c) => set({ background: c })} />}
      </Section>
  );
}

function DoodleStyleTab({ o }: { o: ShapeObject }) {
  const set = useSet<ShapeObject>(o);
  const style = o.doodleStyle ?? "line";
  return (
        <Section title="סגנון הקישוט">
          <div className="grid grid-cols-3 gap-1">
            {DOODLE_STYLES.map((s) => (
              <button
                key={s.id}
                onClick={() => set({ doodleStyle: s.id }, null)}
                className={`rounded-md border py-1.5 text-xs ${style === s.id ? "border-ink bg-ink text-paper" : "border-line text-ink-2 hover:border-ink-3"}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-ink-3">מס׳ {String(doodleNumber(o.doodle ?? "hearts:0", style)).padStart(4, "0")}</p>
        </Section>
  );
}

function DoodleLineTab({ o }: { o: ShapeObject }) {
  const set = useSet<ShapeObject>(o);
  return (
        <Section title="צבע הקו">
          <Swatches value={o.stroke} onChange={(c) => set({ stroke: c === "transparent" ? "#3a3430" : c })} />
          <div className="mt-3">
            <Slider label="עובי" value={o.strokeWidth} min={0.0008} max={0.012} step={0.0002} onChange={(v) => set({ strokeWidth: v })} scale={1000} decimals={1} />
          </div>
        </Section>
  );
}

function DoodleFillTab({ o }: { o: ShapeObject }) {
  const set = useSet<ShapeObject>(o);
  return (
          <Section title="צבע המילוי">
            <Swatches allowNone value={o.fill} onChange={(c) => set({ fill: c })} />
          </Section>
  );
}

function ShapeFillTab({ o }: { o: ShapeObject }) {
  const set = useSet<ShapeObject>(o);
  return (
      <Section title="מילוי">
        <Swatches allowNone value={o.fill} onChange={(c) => set({ fill: c })} />
      </Section>
  );
}

function ShapeLineTab({ o }: { o: ShapeObject }) {
  const set = useSet<ShapeObject>(o);
  return (
      <Section title="קו מתאר">
        <Swatches allowNone value={o.stroke} onChange={(c) => set({ stroke: c, strokeWidth: o.strokeWidth || 0.003 })} />
        <div className="mt-3">
          <Slider label="עובי" value={o.strokeWidth} min={0} max={0.03} step={0.0005} onChange={(v) => set({ strokeWidth: v })} scale={1000} decimals={1} />
        </div>
        {o.kind === "rect" && (
          <Slider label="פינות מעוגלות" value={o.radius ?? 0} min={0} max={0.1} step={0.002} onChange={(v) => set({ radius: v })} scale={1000} />
        )}
      </Section>
  );
}
