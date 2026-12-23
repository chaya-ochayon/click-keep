"use client";
import { dims } from "@/lib/constants";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { canvasPage } from "@/lib/album";
import { connectFolder, diskStatus, type DiskStatus } from "@/lib/disk";
import { deleteProject, diskChanged, listProjects, loadImages, loadProject, saveProject } from "@/lib/storage";
import { TEMPLATE_BY_ID } from "@/lib/templates/library";
import type { Project, RuntimeImage } from "@/lib/types";
import { PageCanvas, type PageCanvasHandle } from "../render/PageCanvas";
import { fitBox } from "../ui/Header";
import { Icon } from "../ui/Icon";

/** Three real templates rendered as wireframes – the hero visual. */
export function Showcase() {
  const picks = [
    { id: "t06", rot: -7, x: "0%", y: "10%", z: 1 },
    { id: "t11", rot: 4, x: "27%", y: "0%", z: 2 },
    { id: "t13", rot: -2, x: "53%", y: "16%", z: 3 },
  ];
  return (
    <div className="relative h-[380px] w-full">
      {picks.map((p) => {
        const t = TEMPLATE_BY_ID.get(p.id)!;
        return (
          <div
            key={p.id}
            className="absolute h-[280px] w-[280px] bg-white shadow-[var(--shadow-page)] transition-transform duration-500 hover:-translate-y-2"
            style={{ transform: `rotate(${p.rot}deg)`, left: p.x, top: p.y, zIndex: p.z }}
          >
            <PageCanvas design={t.build()} width={280} height={280} images={{}} showPlaceholders />
          </div>
        );
      })}
    </div>
  );
}

/** Where the projects are kept, and the button that connects a folder when one is needed. */
function StorageNote({ status, onConnected }: { status: DiskStatus; onConnected: () => void }) {
  const [failed, setFailed] = useState(false);
  const connect = async (pickNew: boolean) => {
    setFailed(false);
    try {
      if (!(await connectFolder(pickNew))) return;
      diskChanged();
      onConnected();
    } catch (e) {
      console.error(e);
      setFailed(true);
    }
  };
  if (status.kind === "on")
    return (
      <p className="text-sm text-ink-3">
        נשמרים במחשב הזה, בתיקייה <bdi className="font-medium text-ink-2">{status.where}</bdi>
      </p>
    );
  if (status.kind === "unsupported") return <p className="text-sm text-ink-3">נשמרים בדפדפן זה בלבד.</p>;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-3 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-sm">
      <p className="min-w-60 flex-1 text-ink-2">
        {status.kind === "locked" ? (
          <>
            הפרויקטים שמורים בתיקייה <bdi className="font-medium">{status.where}</bdi>. הדפדפן מבקש אישור כדי לפתוח אותה.
          </>
        ) : (
          "כרגע הפרויקטים נשמרים בדפדפן בלבד. בחרו תיקייה במחשב, והאלבומים והתמונות יישמרו גם בה."
        )}
        {failed && <span className="block text-accent-2">החיבור לתיקייה נכשל. נסו תיקייה אחרת.</span>}
      </p>
      <button className="btn-accent px-4 py-2 text-sm" onClick={() => void connect(false)}>
        <Icon name="save" size={15} /> {status.kind === "locked" ? "פתיחת התיקייה" : "בחירת תיקייה"}
      </button>
      {status.kind === "locked" && (
        <button className="btn-ghost px-4 py-2 text-sm" onClick={() => void connect(true)}>
          תיקייה אחרת
        </button>
      )}
    </div>
  );
}

/** Draws the album's cover once, and keeps it as the project's picture. */
function CoverThumb({ p, onDone }: { p: Project; onDone: (thumbnail: string, complete: boolean) => void }) {
  const ref = useRef<PageCanvasHandle>(null);
  const [images, setImages] = useState<Record<string, RuntimeImage> | null>(null);
  const cover = p.spreads![0];
  useEffect(() => {
    let alive = true;
    const ids = cover.objects.flatMap((o) => (o.type === "image" && o.imageId ? [o.imageId] : []));
    if (cover.background.type === "image") ids.push(cover.background.imageId);
    loadImages(ids)
      .catch(() => [])
      .then((l) => alive && setImages(Object.fromEntries(l.map((i) => [i.id, i]))));
    return () => {
      alive = false;
    };
  }, [cover]);
  const page = canvasPage(p.page);
  const box = fitBox(page.widthCm / page.heightCm, 360, 360);
  const onReady = useCallback(() => {
    const url = ref.current?.stage()?.toDataURL({ pixelRatio: 1, mimeType: "image/jpeg", quality: 0.8 });
    const complete = cover.objects.every((o) => o.type !== "image" || !o.imageId || images?.[o.imageId]);
    if (url) onDone(url, complete);
  }, [onDone, cover, images]);
  if (!images) return null;
  return (
    <div className="pointer-events-none fixed" style={{ left: -20000, top: 0 }} aria-hidden>
      <PageCanvas ref={ref} design={cover} width={box.w} height={box.h} images={images} showPlaceholders={false} onReady={onReady} />
    </div>
  );
}

const needsCover = (p: Project) => !!p.spreads?.length && !p.thumbCover;

export function ProjectsList() {
  const [status, setStatus] = useState<DiskStatus | null>(null);  const [items, setItems] = useState<Project[] | null>(null);
  const load = useCallback(() => {
    diskStatus().then(setStatus);
    listProjects().then(setItems).catch(() => setItems([]));
  }, []);
  useEffect(load, [load]);

  // one cover at a time, so a long list stays light
  const drawing = items?.find(needsCover);
  const drawingId = drawing?.id;
  const coverDone = useCallback(
    async (thumbnail: string, complete: boolean) => {
      setItems((x) => x?.map((i) => (i.id === drawingId ? { ...i, thumbnail, thumbCover: true } : i)) ?? null);
      if (!complete) return; // a photo could not be read now – try again next time
      const now = drawingId && (await loadProject(drawingId));
      if (now && needsCover(now)) await saveProject({ ...now, thumbnail, thumbCover: true });
    },
    [drawingId],
  );

  return (
    <>
      {status && <StorageNote status={status} onConnected={load} />}
      {drawing && <CoverThumb key={drawing.id} p={drawing} onDone={coverDone} />}
      <div className="mt-6">{items && <ProjectGrid items={items} setItems={setItems} />}</div>
    </>
  );
}

function ProjectGrid({ items, setItems }: { items: Project[]; setItems: React.Dispatch<React.SetStateAction<Project[] | null>> }) {
  const [confirm, setConfirm] = useState<string | null>(null);
  if (!items.length)
    return <p className="rounded-2xl border border-dashed border-line px-6 py-10 text-center text-ink-3">עדיין אין פרויקטים שמורים. העמוד הראשון שתעצבו יופיע כאן.</p>;
  return (
    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((p) => (
        <div key={p.id} className="group">
          <Link href={`/editor?id=${p.id}`} className="block">
            <div className="flex aspect-square items-center justify-center rounded-xl bg-paper-2 p-4 transition group-hover:bg-line/60">
              {p.thumbnail && !needsCover(p) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.thumbnail} alt="" className="max-h-full max-w-full shadow-[var(--shadow-page)]" />
              ) : (
                <Icon name="image" size={32} className="text-ink-3" />
              )}
            </div>
          </Link>
          <div className="mt-2 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{p.name}</p>
              <p className="text-xs text-ink-3">
                {dims(p.page.widthCm, p.page.heightCm)} ס״מ · {(p.page.pageCount ?? 1) > 1 && `${p.page.pageCount} עמודים · `}{new Date(p.updatedAt).toLocaleDateString("he-IL")}
              </p>
            </div>
            {confirm === p.id ? (
              <button
                className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-xs text-white"
                onClick={async () => {
                  await deleteProject(p.id);
                  setItems((x) => x?.filter((i) => i.id !== p.id) ?? null);
                }}
              >
                למחוק?
              </button>
            ) : (
              <button className="icon-btn h-7 w-7 opacity-0 group-hover:opacity-100" title="מחיקה" onClick={() => setConfirm(p.id)}>
                <Icon name="trash" size={15} />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
