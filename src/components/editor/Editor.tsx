"use client";
import { dims } from "@/lib/constants";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { img } from "@/lib/templates/dsl";
import { loadImages, loadProject, saveProject } from "@/lib/storage";
import type { ImageObject, PageDesign, TextObject } from "@/lib/types";
import { syncedProject, useEditor } from "@/store/editor";
import { canvasPage, isAlbum } from "@/lib/album";
import { flipDesign } from "@/lib/flip";
import { Filmstrip } from "./Filmstrip";
import { isTyping } from "./keys";
import { ensureColors } from "@/lib/colors";
import { PageCanvas, type PageCanvasHandle } from "../render/PageCanvas";
import { Logo, fitBox } from "../ui/Header";
import { Icon } from "../ui/Icon";
import { ExportDialog } from "./ExportDialog";
import { Inspector } from "./Inspector";
import { ToolsPanel, newImageBox } from "./ToolsPanel";

export default function Editor() {
  const params = useSearchParams();
  const id = params.get("id");
  const ed = useEditor();
  const { project, images, selectedId, selectedIds, cropId, cropFree, past, future, dirty } = ed;
  const [status, setStatus] = useState<"loading" | "missing" | "ready">("loading");
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [showExport, setShowExport] = useState(false);
  const [editingText, setEditingText] = useState<string | null>(null);
  /** the cover design the saved thumbnail was made from */
  const coverRef = useRef<PageDesign | null>(null);
  const canvasRef = useRef<PageCanvasHandle>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ w: 0, h: 0 });

  // ---------- load
  useEffect(() => {
    if (!id) return;
    (async () => {
      const saved = await loadProject(id);
      if (!saved) return setStatus("missing");
      // an album always opens on its cover
      const p = saved.spreads?.length ? { ...saved, active: 0, design: saved.spreads[0] } : saved;
      coverRef.current = p.thumbCover ? p.design : null;
      const imgs = await loadImages(p.imageIds);
      useEditor.getState().load(p, imgs);
      void ensureColors(imgs); // for "match background to photos"

      setStatus("ready");
    })();
  }, [id]);

  // ---------- canvas area size
  useEffect(() => {
    if (!areaRef.current) return;
    const ro = new ResizeObserver(([e]) => setArea({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(areaRef.current);
    return () => ro.disconnect();
  }, [status]);

  // ---------- save (manual + autosave)
  const save = useCallback(async () => {
    const s = useEditor.getState();
    if (!s.project) return;
    setSaveState("saving");
    try {
      const stage = canvasRef.current?.stage();
      let { thumbnail, thumbCover } = s.project;
      // the picture of an album is always its cover
      const onCover = !s.project.spreads || (s.project.active ?? 0) === 0;
      if (stage && onCover) {
        const marks = [...stage.find("Transformer"), ...stage.find(".pan-handle"), ...stage.find(".ui")];
        marks.forEach((n) => n.visible(false));
        thumbnail = stage.toDataURL({ pixelRatio: 360 / Math.max(stage.width(), stage.height()), mimeType: "image/jpeg", quality: 0.8 });
        marks.forEach((n) => n.visible(true));
        thumbCover = true;
        coverRef.current = s.project.design;
      } else if (s.project.spreads && coverRef.current !== s.project.spreads[0]) {
        thumbCover = false; // the cover changed since – the home page draws it again
      }
      const p = { ...syncedProject(s.project), updatedAt: Date.now(), thumbnail, thumbCover };
      await saveProject(p);
      s.markSaved();
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(save, 1200);
    return () => clearTimeout(t);
  }, [dirty, project, save]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (useEditor.getState().dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  // ---------- keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // ignore keys only while typing text (sliders / checkboxes keep focus after use and must not block shortcuts)
      if (isTyping(e.target)) return;
      const s = useEditor.getState();
      const mod = e.ctrlKey || e.metaKey;
      // e.code is the physical key, so shortcuts also work with a Hebrew keyboard layout ("ז" instead of "z")
      if (mod && (e.code === "KeyZ" || e.key.toLowerCase() === "z")) {
        e.preventDefault();
        if (e.shiftKey) s.redo();
        else s.undo();
      } else if (mod && (e.code === "KeyY" || e.key.toLowerCase() === "y")) {
        e.preventDefault();
        s.redo();
      } else if (mod && (e.code === "KeyS" || e.key.toLowerCase() === "s")) {
        e.preventDefault();
        save();
      } else if (mod && (e.code === "KeyA" || e.key.toLowerCase() === "a") && s.project) {
        e.preventDefault();
        s.selectMany(s.project.design.objects.filter((o) => !o.locked).map((o) => o.id));
      } else if (mod && (e.code === "KeyC" || e.key.toLowerCase() === "c") && s.selectedIds.length) {
        e.preventDefault();
        s.copy(s.selectedIds);
      } else if (mod && (e.code === "KeyV" || e.key.toLowerCase() === "v")) {
        e.preventDefault();
        s.paste();
      } else if (mod && (e.code === "KeyD" || e.key.toLowerCase() === "d") && s.selectedIds.length) {
        e.preventDefault();
        s.duplicateMany(s.selectedIds);
      } else if ((e.key === "Delete" || e.key === "Backspace") && s.selectedIds.length) {
        e.preventDefault();
        s.removeMany(s.selectedIds);
      } else if (e.key === "Escape") {
        if (s.cropId) s.setCrop(null);
        else s.select(null);
      } else if (e.key.startsWith("Arrow") && s.selectedIds.length && s.project) {
        e.preventDefault();
        const objs = s.project.design.objects.filter((x) => s.selectedIds.includes(x.id) && !x.locked);
        if (!objs.length) return;
        const step = e.shiftKey ? 0.02 : 0.004;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        s.updateMany(Object.fromEntries(objs.map((o) => [o.id, { x: o.x + dx, y: o.y + dy }])), `nudge:${objs.map((o) => o.id).join()}`);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  if (!id) return <Missing />;
  if (status === "loading") return <p className="mt-32 text-center text-ink-3">טוען את הפרויקט…</p>;
  if (status === "missing" || !project) return <Missing />;


  const album = isAlbum(project.page);
  const page = canvasPage(project.page);
  const box = fitBox(page.widthCm / page.heightCm, Math.max(100, area.w - 80), Math.max(100, area.h - (album ? 90 : 70)));
  const editObj = project.design.objects.find((o) => o.id === editingText) as TextObject | undefined;

  // ---------- drop photos from the gallery onto the page
  const onDrop = (e: React.DragEvent) => {
    const imageId = e.dataTransfer.getData("text/album-image");
    const stage = canvasRef.current?.stage();
    if (!imageId || !stage) return;
    e.preventDefault();
    stage.setPointersPositions(e.nativeEvent);
    const pos = stage.getPointerPosition();
    if (!pos) return;
    let node = stage.getIntersection(pos) as import("konva/lib/Node").Node | null;
    while (node && node.name() !== "obj") node = node.getParent();
    const target = node ? project.design.objects.find((o) => o.id === node!.id()) : undefined;
    if (target?.type === "image") {
      ed.update(target.id, { imageId, crop: { zoom: 1, fx: 0.5, fy: 0.45 } } as Partial<ImageObject>, null);
      ed.select(target.id);
    } else if (images[imageId]) {
      ed.add(img(0, 0, 0, 0, { ...newImageBox(images[imageId], page.widthCm, page.heightCm, pos.x / box.w, pos.y / box.h), imageId, stroke: "#ffffff" }));
    }
  };

  return (
    <div className="flex h-dvh flex-col">
      {/* top bar */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-card px-4">
        <Logo small />
        <span className="mx-1 h-6 w-px bg-line" />
        <input
          className="w-56 rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-medium hover:border-line focus:border-ink focus:outline-none"
          value={project.name}
          onChange={(e) => useEditor.setState((s) => ({ project: s.project && { ...s.project, name: e.target.value }, dirty: true }))}
          aria-label="שם הפרויקט"
        />
        <div className="flex items-center">
          <button className="icon-btn" title="ביטול (Ctrl+Z)" disabled={!past.length} onClick={ed.undo}>
            <Icon name="undo" />
          </button>
          <button className="icon-btn" title="שחזור (Ctrl+Y)" disabled={!future.length} onClick={ed.redo}>
            <Icon name="redo" />
          </button>
          <button
            className="btn-ghost ms-2 px-3 py-1.5 text-sm"
            title="היפוך העיצוב מימין לשמאל – התמונות והכיתובים עוברים צד, בלי להתהפך בעצמם"
            disabled={!project.design.objects.length}
            onClick={() => {
              setEditingText(null);
              ed.setCrop(null);
              // on the album cover each side is flipped in place, so the front cover stays the front
              ed.apply((d) => flipDesign(d, album && (project.active ?? 0) === 0), null);
            }}
          >
            <Icon name="flipH" size={15} /> היפוך עיצוב
          </button>
        </div>
        <span className="text-xs text-ink-3">
          {saveState === "saving" ? "שומר…" : saveState === "error" ? <span className="text-accent">השמירה נכשלה</span> : dirty ? "שינויים לא שמורים" : "נשמר במחשב ✓"}
        </span>
        <div className="ms-auto flex items-center gap-2">
          <Link href="/" className="btn-ghost px-4 py-2 text-sm">
            <Icon name="home" size={15} /> הפרויקטים שלי
          </Link>
          <button className="btn-ghost px-4 py-2 text-sm" onClick={save}>
            <Icon name="save" size={15} /> שמירה
          </button>
          <button className="btn-accent px-4 py-2 text-sm" onClick={() => setShowExport(true)}>
            <Icon name="download" size={15} /> הורדה
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <ToolsPanel />

        <div className="flex min-w-0 flex-1 flex-col">
        <main
          ref={areaRef}
          className="relative flex min-w-0 flex-1 items-center justify-center overflow-hidden bg-paper-2/70"
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes("text/album-image")) e.preventDefault();
          }}
          onDrop={onDrop}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) ed.select(null);
          }}
        >
          {area.w > 0 && (
            <div className="relative shadow-[var(--shadow-page)]" style={{ width: box.w, height: box.h }}>
              <PageCanvas
                ref={canvasRef}
                design={project.design}
                width={box.w}
                height={box.h}
                images={images}
                interactive
                selectedId={selectedId}
                selectedIds={selectedIds}
                cropId={cropId}
                cropFree={cropFree}
                hiddenTextId={editingText}
                onSelect={(sid, additive) => {
                  if (sid && additive) ed.toggleSelect(sid);
                  // pressing on an object that is already part of a multi-selection keeps the group (to drag it)
                  else if (!(sid && selectedIds.length > 1 && selectedIds.includes(sid))) ed.select(sid);
                  if (editingText && sid !== editingText) setEditingText(null);
                }}
                onSelectMany={(ids, additive) => ed.selectMany(additive ? Array.from(new Set([...selectedIds, ...ids])) : ids)}
                onChange={(oid, patch) => ed.update(oid, patch)}
                onChangeMany={(patches) => ed.updateMany(patches, `group:${Object.keys(patches).sort().join()}`)}
                onTextDblClick={(tid) => setEditingText(tid)}
                onImageDblClick={(iid) => ed.setCrop(cropId === iid ? null : iid)}
              />
              {album && (
                // fold / cut line in the middle of the spread (screen only – not exported)
                <div className="pointer-events-none absolute inset-y-0 left-1/2 w-0 border-l border-dashed border-black/40" title="קו הקיפול" />
              )}
              {editObj && (
                <textarea
                  autoFocus
                  dir="rtl"
                  value={editObj.text}
                  onChange={(e) => ed.update(editObj.id, { text: e.target.value }, `${editObj.id}:text`)}
                  onBlur={() => setEditingText(null)}
                  onKeyDown={(e) => e.key === "Escape" && setEditingText(null)}
                  className="absolute resize-none overflow-hidden border border-dashed border-accent bg-white/40 p-0 outline-none"
                  style={{
                    left: editObj.x * box.w,
                    top: editObj.y * box.h,
                    width: editObj.w * box.w,
                    height: editObj.h * box.h,
                    transform: `rotate(${editObj.rotation}deg)`,
                    fontFamily: `"${editObj.fontFamily}"`,
                    fontSize: editObj.fontSize * Math.min(box.w, box.h),
                    fontWeight: editObj.fontStyle.includes("bold") ? 700 : 400,
                    fontStyle: editObj.fontStyle.includes("italic") ? "italic" : "normal",
                    color: editObj.color,
                    textAlign: editObj.align,
                    lineHeight: editObj.lineHeight,
                    paddingTop: Math.max(0, (editObj.h * box.h - editObj.fontSize * Math.min(box.w, box.h) * editObj.lineHeight * editObj.text.split("\n").length) / 2),
                  }}
                />
              )}
            </div>
          )}
          <div className="pointer-events-none absolute bottom-3 inset-x-0 text-center text-xs text-ink-3">
            {album ? (
              <span className="text-ink-2">
                ⤴ הקו המקווקו באמצע הוא קו הקיפול של האלבום – מומלץ לא למקם עליו פנים או טקסט. · כפולה {dims(page.widthCm, page.heightCm)} ס״מ
              </span>
            ) : (
              <>{dims(page.widthCm, page.heightCm)} ס״מ</>
            )}{" "}
            {cropId && (cropFree ? "· חיתוך חופשי: גררו את הסימונים שבקצוות ובפינות, Esc לסיום" : "· מצב חיתוך: גררו את התמונה בתוך המסגרת, Esc לסיום")}
          </div>
        </main>
        {album && <Filmstrip />}
        </div>

        <Inspector onEditText={(tid) => setEditingText(tid)} />
      </div>

      {showExport && <ExportDialog onClose={() => setShowExport(false)} onBeforeExport={save} />}
    </div>
  );
}

function Missing() {
  return (
      <div className="mt-32 text-center">
        <p className="font-display text-2xl font-bold">הפרויקט לא נמצא</p>
        <p className="mt-2 text-ink-3">ייתכן שנמחק, או שנשמר בדפדפן אחר.</p>
        <Link href="/create" className="btn-primary mt-6">
          עיצוב עמוד חדש
        </Link>
      </div>
  );
}
