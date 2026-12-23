"use client";
import { create } from "zustand";
import type { Background, EditorObject, PageDesign, Project, RuntimeImage } from "@/lib/types";

const HISTORY_LIMIT = 80;
const COALESCE_MS = 700;

interface EditorState {
  project: Project | null;
  images: Record<string, RuntimeImage>;
  past: PageDesign[];
  future: PageDesign[];
  /** the single selected object (null when nothing or several are selected) */
  selectedId: string | null;
  /** every selected object (multi-selection), in selection order */
  selectedIds: string[];
  cropId: string | null;
  cropFree: boolean;
  dirty: boolean;
  lastKey: string | null;
  lastAt: number;

  load: (p: Project, imgs: RuntimeImage[]) => void;
  addImages: (imgs: RuntimeImage[]) => void;
  select: (id: string | null) => void;
  /** replace the selection with several objects */
  selectMany: (ids: string[]) => void;
  /** add / remove one object from the selection (Shift / Ctrl + click) */
  toggleSelect: (id: string) => void;
  /** apply patches to several objects as ONE undo step */
  updateMany: (patches: Record<string, Partial<EditorObject>>, key?: string | null) => void;
  removeMany: (ids: string[]) => void;
  duplicateMany: (ids: string[]) => void;
  reorderMany: (ids: string[], dir: "top" | "bottom") => void;
  /** free = the frame edges are dragged over the photo, without keeping proportions */
  setCrop: (id: string | null, free?: boolean) => void;
  /** apply a change; `key` lets rapid changes (sliders, typing) merge into one undo step */
  apply: (fn: (d: PageDesign) => PageDesign, key?: string | null) => void;
  /** key: undefined = merge by changed fields, null = always a separate undo step */
  update: (id: string, patch: Partial<EditorObject>, key?: string | null) => void;
  add: (o: EditorObject) => void;
  remove: (id: string) => void;
  duplicate: (id: string) => void;
  clipboard: EditorObject[] | null;
  copy: (id: string | string[]) => void;
  paste: () => void;
  reorder: (id: string, dir: "up" | "down" | "top" | "bottom") => void;
  setBackground: (b: Background) => void;
  undo: () => void;
  redo: () => void;
  markSaved: () => void;
  /** album: switch the edited spread (cover = 0) */
  goTo: (index: number) => void;
  /** album: insert an empty open page (two pages) after `after` (default: the last one) and open it */
  addSpread: (after?: number) => void;
  /** album: delete an open page (not the cover; at least one page always stays) */
  removeSpread: (index: number) => void;
}

/** Project with the spread being edited written back into `spreads`. */
export function syncedProject(p: Project): Project {
  if (!p.spreads) return p;
  const active = p.active ?? 0;
  return { ...p, spreads: p.spreads.map((d, i) => (i === active ? p.design : d)) };
}

const clone = (d: PageDesign): PageDesign => JSON.parse(JSON.stringify(d));
const sel = (ids: string[]) => ({ selectedIds: ids, selectedId: ids.length === 1 ? ids[0] : null });
let idSeq = 0;
const newId = (o: EditorObject) => `${o.type[0]}${Date.now().toString(36)}${(++idSeq).toString(36)}`;

export const useEditor = create<EditorState>((set, get) => ({
  project: null,
  images: {},
  past: [],
  future: [],
  selectedId: null,
  selectedIds: [],
  cropId: null,
  cropFree: false,
  dirty: false,
  lastKey: null,
  lastAt: 0,

  load: (p, imgs) =>
    set({
      project: p,
      images: Object.fromEntries(imgs.map((i) => [i.id, i])),
      past: [],
      future: [],
      ...sel([]),
      cropId: null,
      dirty: false,
    }),

  addImages: (imgs) =>
    set((s) => {
      if (!s.project) return s;
      const ids = imgs.map((i) => i.id).filter((id) => !s.project!.imageIds.includes(id));
      return {
        images: { ...s.images, ...Object.fromEntries(imgs.map((i) => [i.id, i])) },
        project: { ...s.project, imageIds: [...s.project.imageIds, ...ids] },
        dirty: true,
      };
    }),

  select: (id) => set((s) => ({ ...sel(id ? [id] : []), cropId: s.cropId && s.cropId !== id ? null : s.cropId })),
  selectMany: (ids) => set({ ...sel(ids), cropId: null }),
  toggleSelect: (id) =>
    set((s) => ({ ...sel(s.selectedIds.includes(id) ? s.selectedIds.filter((x) => x !== id) : [...s.selectedIds, id]), cropId: null })),
  setCrop: (id, free = false) => set(id ? { cropId: id, cropFree: free, ...sel([id]) } : { cropId: null }),

  apply: (fn, key) =>
    set((s) => {
      if (!s.project) return s;
      const now = Date.now();
      const merge = !!key && key === s.lastKey && now - s.lastAt < COALESCE_MS;
      const before = s.project.design;
      const after = fn(clone(before));
      return {
        project: { ...s.project, design: after },
        past: merge ? s.past : [...s.past, before].slice(-HISTORY_LIMIT),
        future: [],
        dirty: true,
        lastKey: key ?? null,
        lastAt: now,
      };
    }),

  update: (id, patch, key) =>
    get().apply(
      (d) => ({ ...d, objects: d.objects.map((o) => (o.id === id ? ({ ...o, ...patch } as EditorObject) : o)) }),
      key === undefined ? `${id}:${Object.keys(patch).sort().join(",")}` : key,
    ),

  updateMany: (patches, key) =>
    get().apply(
      (d) => ({ ...d, objects: d.objects.map((o) => (patches[o.id] ? ({ ...o, ...patches[o.id] } as EditorObject) : o)) }),
      key === undefined ? `many:${Object.keys(patches).sort().join(",")}` : key,
    ),

  add: (o) => {
    get().apply((d) => ({ ...d, objects: [...d.objects, o] }));
    set(sel([o.id]));
  },

  remove: (id) => get().removeMany([id]),

  removeMany: (ids) => {
    if (!ids.length) return;
    get().apply((d) => ({ ...d, objects: d.objects.filter((o) => !ids.includes(o.id)) }));
    set({ ...sel([]), cropId: null });
  },

  duplicate: (id) => get().duplicateMany([id]),

  duplicateMany: (ids) => {
    const objs = get().project?.design.objects.filter((o) => ids.includes(o.id)) ?? [];
    if (!objs.length) return;
    const copies = objs.map((src) => ({ ...JSON.parse(JSON.stringify(src)), id: newId(src), x: src.x + 0.03, y: src.y + 0.03, locked: false }) as EditorObject);
    get().apply((d) => ({ ...d, objects: [...d.objects, ...copies] }));
    set(sel(copies.map((c) => c.id)));
  },

  clipboard: null,
  copy: (id) => {
    const ids = Array.isArray(id) ? id : [id];
    const src = get().project?.design.objects.filter((o) => ids.includes(o.id)) ?? [];
    if (src.length) set({ clipboard: JSON.parse(JSON.stringify(src)) });
  },
  paste: () => {
    const src = get().clipboard;
    if (!src?.length) return;
    // pasting again keeps stepping the copy so it never hides under the previous one
    const stepped = src.map((o) => ({ ...o, x: o.x + 0.03, y: o.y + 0.03 }));
    set({ clipboard: stepped });
    const copies = stepped.map((o) => ({ ...JSON.parse(JSON.stringify(o)), id: newId(o) }) as EditorObject);
    get().apply((d) => ({ ...d, objects: [...d.objects, ...copies] }));
    set(sel(copies.map((c) => c.id)));
  },

  reorderMany: (ids, dir) =>
    get().apply((d) => {
      const moving = d.objects.filter((o) => ids.includes(o.id));
      const rest = d.objects.filter((o) => !ids.includes(o.id));
      return { ...d, objects: dir === "top" ? [...rest, ...moving] : [...moving, ...rest] };
    }),

  reorder: (id, dir) =>
    get().apply((d) => {
      const list = [...d.objects];
      const i = list.findIndex((o) => o.id === id);
      if (i < 0) return d;
      const [o] = list.splice(i, 1);
      const j = dir === "top" ? list.length : dir === "bottom" ? 0 : dir === "up" ? Math.min(list.length, i + 1) : Math.max(0, i - 1);
      list.splice(j, 0, o);
      return { ...d, objects: list };
    }),

  setBackground: (b) => get().apply((d) => ({ ...d, background: b }), "background"),

  undo: () =>
    set((s) => {
      if (!s.project || !s.past.length) return s;
      const prev = s.past[s.past.length - 1];
      return {
        project: { ...s.project, design: prev },
        past: s.past.slice(0, -1),
        future: [s.project.design, ...s.future],
        dirty: true,
        lastKey: null,
      };
    }),

  redo: () =>
    set((s) => {
      if (!s.project || !s.future.length) return s;
      const [next, ...rest] = s.future;
      return {
        project: { ...s.project, design: next },
        past: [...s.past, s.project.design],
        future: rest,
        dirty: true,
        lastKey: null,
      };
    }),

  markSaved: () => set({ dirty: false }),

  goTo: (index) =>
    set((s) => {
      if (!s.project?.spreads || index === (s.project.active ?? 0) || !s.project.spreads[index]) return s;
      const synced = syncedProject(s.project);
      return {
        project: { ...synced, active: index, design: synced.spreads![index] },
        past: [],
        future: [],
        ...sel([]),
        cropId: null,
        dirty: true,
        lastKey: null,
      };
    }),

  addSpread: (after) =>
    set((s) => {
      if (!s.project?.spreads) return s;
      const synced = syncedProject(s.project);
      const list = [...synced.spreads!];
      const at = Math.max(1, Math.min(list.length, (after ?? list.length - 1) + 1));
      // the new page keeps the background of the page before it (the cover's only when there is no other page)
      const from = list[at - 1 >= 1 ? at - 1 : 1] ?? list[0];
      const blank: PageDesign = { background: clone(from).background, objects: [] };
      list.splice(at, 0, blank);
      return {
        project: { ...synced, spreads: list, active: at, design: blank, page: { ...synced.page, pageCount: 2 * (list.length - 1) } },
        past: [],
        future: [],
        ...sel([]),
        cropId: null,
        dirty: true,
        lastKey: null,
      };
    }),

  removeSpread: (index) =>
    set((s) => {
      if (!s.project?.spreads || index < 1 || s.project.spreads.length <= 2) return s;
      const synced = syncedProject(s.project);
      const list = synced.spreads!.filter((_, i) => i !== index);
      const cur = synced.active ?? 0;
      const active = Math.min(list.length - 1, cur > index ? cur - 1 : cur === index ? Math.max(1, index - 1) : cur);
      return {
        project: { ...synced, spreads: list, active, design: list[active], page: { ...synced.page, pageCount: 2 * (list.length - 1) } },
        past: [],
        future: [],
        ...sel([]),
        cropId: null,
        dirty: true,
        lastKey: null,
      };
    }),
}));
