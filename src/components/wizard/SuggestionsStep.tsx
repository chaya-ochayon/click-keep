"use client";
import { dims } from "@/lib/constants";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { buildAlbum, canvasPage, COVER_NAMES, isAlbum, planAlbum, planCover, renderAlbum, renderUnit, spreadLabel, unitAlternatives, type AlbumPlan, type AlbumUnit } from "@/lib/album";
import { createProject } from "@/lib/storage";
import type { PageDesign, RuntimeImage, Template } from "@/lib/types";
import { useWizard } from "@/store/wizard";
import { PageCanvas } from "../render/PageCanvas";
import { fitBox } from "../ui/Header";
import { Icon } from "../ui/Icon";

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function SuggestionsStep() {
  const { suggestions, generate, setStep, images, page, round } = useWizard();
  const router = useRouter();
  const [opening, setOpening] = useState<string | null>(null);
  // long albums: only the names are listed, and one suggestion is open at a time
  const folded = (page.pageCount ?? 1) > 20;
  const [openKey, setOpenKey] = useState<string | null>(null);
  const imageMap = Object.fromEntries(images.map((i) => [i.id, i]));

  async function choose(key: string, albumSpreads?: PageDesign[]) {
    const s = suggestions.find((x) => x.key === key);
    if (!s) return;
    setOpening(key);
    const spreads = isAlbum(page) ? albumSpreads ?? buildAlbum(s.template, images, page) : undefined;
    const project = await createProject(
      `${spreads ? "אלבום" : "עמוד"} – ${s.template.name}`,
      { ...page, spread: true },
      images.map((i) => i.id),
      s.template.id,
      s.design,
      spreads,
    );
    router.push(`/editor?id=${project.id}`);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl font-bold">בחרו עיצוב</h3>
          <p className="text-sm text-ink-3">
            {dims(page.widthCm, page.heightCm)} ס״מ · {isAlbum(page) ? `אלבום ${page.pageCount} עמודים · ` : ""}
            {images.length} תמונות · סבב {round + 1}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => setStep("settings")}>
            <Icon name="arrowRight" size={16} /> שינוי הגדרות
          </button>
          <button className="btn-accent" onClick={() => generate(false)}>
            <Icon name="refresh" size={16} /> 6 הצעות נוספות
          </button>
        </div>
      </div>

      {isAlbum(page) ? (
        <div className={`flex flex-col ${folded ? "gap-3" : "gap-6"}`}>
          {suggestions.map((s, i) => {
            const card = (
              <AlbumSuggestionCard
                key={s.key}
                index={i}
                template={s.template}
                images={imageMap}
                onChoose={(spreads) => choose(s.key, spreads)}
                busy={opening === s.key}
                titled={!folded}
              />
            );
            return folded ? (
              <Fold key={s.key} title={s.template.name} open={openKey === s.key} onToggle={() => setOpenKey(openKey === s.key ? null : s.key)}>
                {card}
              </Fold>
            ) : (
              card
            );
          })}
        </div>
      ) : (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {suggestions.map((s, i) => (
          <SuggestionCard
            key={s.key}
            index={i}
            name={s.template.name}
            number={s.template.number}
            category={s.template.category}
            slots={s.template.slotCount}
            onChoose={() => choose(s.key)}
            busy={opening === s.key}
          >
            {(w, h) => <SuggestionPreview design={s.design} template={s.template} w={w} h={h} images={imageMap} />}
          </SuggestionCard>
        ))}
      </div>
      )}
    </div>
  );
}

/** A suggestion folded to its name. The content is built on first opening and then kept, with the changes made in it. */
function Fold({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  const [opened, setOpened] = useState(false);
  const ref = useRef<HTMLElement>(null);
  if (open && !opened) setOpened(true);
  useEffect(() => {
    // the suggestion that closed above may have moved this one out of sight
    if (open) ref.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [open]);
  return (
    <section ref={ref} className="scroll-mt-20 rounded-2xl border border-line bg-card">
      <button type="button" className="flex w-full items-center justify-between gap-3 px-5 py-4 text-right" aria-expanded={open} onClick={onToggle}>
        <span className="font-display text-lg font-bold">{title}</span>
        <Icon name="chevron" size={20} className={`shrink-0 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {opened && (
        <div hidden={!open} className="border-t border-line">
          {children}
        </div>
      )}
    </section>
  );
}

/**
 * Album: the whole album built from the template – cover and every open page.
 * Clicking an open page shows other designs for it (with the same photos).
 */
function AlbumSuggestionCard({
  template, images, onChoose, busy, index, titled,
}: {
  /** false = the name is already shown by the fold around the card */
  titled: boolean;
  template: Template;
  images: Record<string, RuntimeImage>;
  onChoose: (spreads: PageDesign[]) => void;
  busy: boolean;
  index: number;
}) {
  const page = useWizard((s) => s.page);
  const all = useWizard((s) => s.images);
  const base = useMemo(() => planAlbum(template, all, page), [template, all, page]);
  const baseDesigns = useMemo(() => renderAlbum(base, page), [base, page]);
  // pages the user re-designed: unit index -> new unit + its design
  const [changed, setChanged] = useState<{ base: AlbumPlan; map: Record<number, { unit: AlbumUnit; design: PageDesign }> }>({ base, map: {} });
  const overrides = useMemo(() => (changed.base === base ? changed.map : {}), [changed, base]);
  const plan = useMemo(() => ({ ...base, units: base.units.map((u, i) => overrides[i]?.unit ?? u) }), [base, overrides]);
  // the cover design the user picked (null = the album's own)
  const [coverPick, setCoverPick] = useState<{ base: AlbumPlan; variant: number } | null>(null);
  const coverVariant = coverPick?.base === base ? coverPick.variant : base.coverVariant;
  const coverDesignNow = useMemo(() => (coverVariant === base.coverVariant ? baseDesigns[0] : planCover(base, page, coverVariant)), [coverVariant, base, baseDesigns, page]);
  const designs = baseDesigns.map((d, i) => (i === 0 ? coverDesignNow : overrides[i - 1] ? overrides[i - 1].design : d));
  /** open page being re-designed (unit index), -1 = the cover */
  const [editing, setEditing] = useState<number | null>(null);
  const [altPage, setAltPage] = useState(0);

  const [ref, width] = useWidth<HTMLDivElement>();
  const cp = canvasPage(page);
  // as many thumbnails per row as fit at ~240px each
  const perRow = Math.max(1, Math.floor((width + 12) / 252));
  const tw = width > 0 ? (width - 12 * (perRow - 1)) / perRow : 0;
  const box = fitBox(cp.widthCm / cp.heightCm, tw, tw);
  const altW = Math.min(tw, 200);
  const altBox = fitBox(cp.widthCm / cp.heightCm, altW, altW);

  const alts = useMemo(() => (editing == null || editing < 0 ? [] : unitAlternatives(plan, editing, all, page)), [editing, plan, all, page]);
  const coverAlts = useMemo(() => COVER_NAMES.map((_, v) => v).filter((v) => v !== coverVariant), [coverVariant]);
  const count = editing === -1 ? coverAlts.length : alts.length;
  const pages = Math.max(1, Math.ceil(count / 6));
  const shownAlts = useMemo(
    () => alts.slice((altPage % pages) * 6, (altPage % pages) * 6 + 6).map((u) => ({ u, d: renderUnit(u, page) })),
    [alts, altPage, pages, page],
  );
  const shownCovers = useMemo(
    () => (editing === -1 ? coverAlts.slice((altPage % pages) * 6, (altPage % pages) * 6 + 6).map((v) => ({ v, d: planCover(base, page, v) })) : []),
    [editing, coverAlts, altPage, pages, base, page],
  );
  const open = (i: number) => {
    setEditing(editing === i ? null : i);
    setAltPage(0);
  };
  const pick = (i: number, unit: AlbumUnit, design: PageDesign) =>
    setChanged({ base, map: { ...overrides, [i]: { unit, design } } });

  return (
    <article
      className={titled ? "rounded-2xl border border-line bg-card p-4 transition hover:border-ink-3 hover:shadow-lg" : "p-4"}
      style={{ animation: `fadeUp .45s ${index * 60}ms both` }}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          {titled && <h4 className="font-display text-lg font-bold leading-tight">{template.name}</h4>}
          <p className="mt-0.5 text-xs text-ink-3">
            #{template.number} · {template.category} · {designs.length - 1} עמודים פתוחים + כריכה
            {base.unused > 0 && <span className="text-accent"> · {base.unused} תמונות לא נכנסו (אפשר להגדיל את טווח התמונות או את מספר העמודים)</span>}
          </p>
          <p className="mt-0.5 text-xs text-ink-3">לחצו על עמוד כדי לבחור לו עיצוב אחר.</p>
        </div>
        <button className="btn-primary shrink-0 px-4 py-2 text-sm" onClick={() => onChoose(designs)} disabled={busy}>
          {busy ? "פותח…" : "בחירה ועריכה"}
        </button>
      </div>
      <div ref={ref} className="flex flex-wrap gap-3">
        {width > 0 &&
          designs.map((d, i) => (
            <figure key={i} style={{ width: tw }} className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => open(i - 1)}
                className={`rounded-sm transition ${editing === i - 1 ? "ring-2 ring-accent ring-offset-2" : "hover:ring-2 hover:ring-ink-3 hover:ring-offset-2"}`}
              >
                <PageFrame w={box.w} h={box.h}>
                  <PageCanvas design={d} width={box.w} height={box.h} images={images} showPlaceholders />
                  {i > 0 && <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-black/35" />}
                </PageFrame>
              </button>
              <figcaption className="mt-1.5 flex items-center gap-2 text-xs text-ink-3">
                {spreadLabel(i)}
                <button type="button" className="text-ink-2 underline-offset-2 hover:underline" onClick={() => open(i - 1)}>
                  {(i === 0 ? coverVariant !== base.coverVariant : overrides[i - 1]) ? "עוצב מחדש · החלפה" : "החלפת עיצוב"}
                </button>
              </figcaption>
            </figure>
          ))}
      </div>
      {editing != null && (
        <div className="mt-4 rounded-xl border border-line bg-paper-2/50 p-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">
              {editing === -1
                ? `עיצוב אחר לכריכה · כרגע: ${COVER_NAMES[coverVariant]}`
                : `עיצוב אחר ל${spreadLabel(editing + 1)} · ${plan.units[editing].photos.length} תמונות, באותו סדר`}
            </p>
            <div className="flex gap-2">
              {editing === -1 && coverVariant !== base.coverVariant && (
                <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setCoverPick(null)}>
                  חזרה לעיצוב המקורי
                </button>
              )}
              {editing >= 0 && overrides[editing] && (
                <button
                  className="btn-ghost px-3 py-1.5 text-xs"
                  onClick={() => {
                    const rest = { ...overrides };
                    delete rest[editing];
                    setChanged({ base, map: rest });
                  }}
                >
                  חזרה לעיצוב המקורי
                </button>
              )}
              {pages > 1 && (
                <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setAltPage((p) => p + 1)}>
                  <Icon name="refresh" size={13} /> עיצובים נוספים
                </button>
              )}
              <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setEditing(null)}>
                סגירה
              </button>
            </div>
          </div>
          {editing === -1 ? (
            <div className="flex flex-wrap gap-3">
              {shownCovers.map(({ v, d }) => (
                <button key={v} type="button" onClick={() => setCoverPick({ base, variant: v })} className="flex flex-col items-center rounded-sm hover:ring-2 hover:ring-ink-3 hover:ring-offset-2">
                  <PageFrame w={altBox.w} h={altBox.h}>
                    <PageCanvas design={d} width={altBox.w} height={altBox.h} images={images} showPlaceholders />
                  </PageFrame>
                  <span className="mt-1 text-[11px] text-ink-3">{COVER_NAMES[v]}</span>
                </button>
              ))}
            </div>
          ) : shownAlts.length ? (
            <div className="flex flex-wrap gap-3">
              {shownAlts.map(({ u, d }) => (
                <button key={u.templates.map((t) => t.id).join("+")} type="button" onClick={() => pick(editing, u, d)} className="flex flex-col items-center rounded-sm hover:ring-2 hover:ring-ink-3 hover:ring-offset-2">
                  <PageFrame w={altBox.w} h={altBox.h}>
                    <PageCanvas design={d} width={altBox.w} height={altBox.h} images={images} showPlaceholders />
                    <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-black/35" />
                  </PageFrame>
                  <span className="mt-1 text-[11px] text-ink-3">#{u.templates.map((t) => t.number).join(" + ")}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-3">אין עוד עיצובים עם מספר התמונות הזה.</p>
          )}
        </div>
      )}
    </article>
  );
}

function PageFrame({ w, h, children }: { w: number; h: number; children: React.ReactNode }) {
  return (
    <div className="relative bg-paper-2/60 shadow-[var(--shadow-page)]" style={{ width: w, height: h }}>
      {children}
    </div>
  );
}

/** Single page: the suggestion itself. Album: the first double page built from it. */
function SuggestionPreview({
  design, template, w, h, images,
}: {
  design: PageDesign;
  template: Template;
  w: number;
  h: number;
  images: Record<string, RuntimeImage>;
}) {
  const page = useWizard((s) => s.page);
  const all = useWizard((s) => s.images);
  const album = isAlbum(page);
  const spread = useMemo(() => (album ? buildAlbum(template, all, page)[1] : null), [album, template, all, page]);
  return (
    <div className="relative" style={{ width: w, height: h }}>
      <PageCanvas design={spread ?? design} width={w} height={h} images={images} showPlaceholders />
      {album && <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-black/35" />}
    </div>
  );
}

function SuggestionCard({
  children, name, number, category, slots, onChoose, busy, index,
}: {
  children: (w: number, h: number) => React.ReactNode;
  name: string;
  number: number;
  category: string;
  slots: number;
  onChoose: () => void;
  busy: boolean;
  index: number;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const page = useWizard((s) => s.page);
  const cp = canvasPage(page);
  const box = fitBox(cp.widthCm / cp.heightCm, Math.max(0, width - 40), 320);
  return (
    <article
      className="group flex flex-col rounded-2xl border border-line bg-card p-4 transition hover:-translate-y-0.5 hover:border-ink-3 hover:shadow-lg"
      style={{ animation: `fadeUp .45s ${index * 60}ms both` }}
    >
      <div ref={ref} className="flex h-[340px] cursor-pointer items-center justify-center rounded-xl bg-paper-2/60" onClick={onChoose}>
        {width > 0 && (
          <div className="shadow-[var(--shadow-page)]" style={{ width: box.w, height: box.h }}>
            {children(box.w, box.h)}
          </div>
        )}
      </div>
      <div className="mt-4 flex items-start justify-between gap-2">
        <div>
          <h4 className="font-display text-lg font-bold leading-tight">{name}</h4>
          <p className="mt-0.5 text-xs text-ink-3">
            #{number} · {category} · {slots} {slots === 1 ? "תמונה" : "תמונות"}
          </p>
        </div>
        <button className="btn-primary shrink-0 px-4 py-2 text-sm" onClick={onChoose} disabled={busy}>
          {busy ? "פותח…" : "בחירה ועריכה"}
        </button>
      </div>
    </article>
  );
}
