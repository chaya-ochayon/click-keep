"use client";
// Local persistence layer. Everything is kept in the browser (IndexedDB) and, when
// available, also as files on the computer (see disk.ts) – the files are the main copy,
// so the projects appear in every browser and survive clearing the browser's data.
// Original photos are stored byte-for-byte and never modified; edits live in the
// project JSON. This module is the only place the UI uses to reach the storage.
import { createStore, del, get, set, keys } from "idb-keyval";
import { nanoid } from "nanoid";
import { getDisk, type Disk } from "./disk";
import type { PageDesign, PageSettings, Project, RuntimeImage, StoredImage } from "./types";

const store = typeof indexedDB !== "undefined" ? createStore("album-studio", "kv") : undefined;

// ---------- browser + disk ----------
const isBlobKey = (key: string) => /^img:.*:(orig|prev)$/.test(key);
const toFile = (value: unknown) => (value instanceof Blob ? value : new Blob([JSON.stringify(value)], { type: "application/json" }));
const fromFile = async <T,>(key: string, b: Blob) => (isBlobKey(key) ? b : JSON.parse(await b.text())) as T;

/** Keys of this browser that were already copied to the disk with this id. */
interface Synced {
  diskId: string;
  keys: string[];
}
let synced: Promise<{ diskId: string; keys: Set<string> }> | null = null;

function loadSynced(disk: Disk) {
  synced ??= (async () => {
    const file = await disk.read("sys:disk-id");
    let diskId = file && (await file.text());
    if (!diskId) {
      diskId = nanoid();
      await disk.write("sys:disk-id", new Blob([diskId]));
    }
    const saved = await get<Synced>("disk-synced", store).catch(() => undefined);
    // another folder / a new computer: everything in the browser is copied again
    return { diskId, keys: new Set(saved?.diskId === diskId ? saved.keys : []) };
  })();
  synced.catch(() => (synced = null));
  return synced;
}

async function markSynced(disk: Disk, key: string) {
  const s = await loadSynced(disk);
  if (s.keys.has(key)) return;
  s.keys.add(key);
  await set("disk-synced", { diskId: s.diskId, keys: [...s.keys] } satisfies Synced, store).catch(() => {});
}

async function putItem(key: string, value: unknown) {
  const disk = await getDisk();
  if (!disk) return set(key, value, store);
  await disk.write(key, toFile(value));
  if (!key.startsWith("img:")) await markSynced(disk, key);
  // the browser copy is a spare one – a full browser quota must not fail the save
  await set(key, value, store).catch(() => {});
}

async function getItem<T>(key: string): Promise<T | undefined> {
  // photos never change, so the copy in the browser is as good as the file (and faster)
  if (key.startsWith("img:")) {
    const local = await get<T>(key, store).catch(() => undefined);
    if (local) return local;
  }
  const disk = await getDisk();
  const file = disk && (await disk.read(key));
  if (file) return fromFile<T>(key, file);
  return get<T>(key, store);
}

async function delItem(key: string) {
  const disk = await getDisk();
  if (disk) await disk.remove(key);
  await del(key, store);
}

/** every stored item of one kind ("proj:" / "utpl:"); strict = fail when one of them cannot be read */
async function listItems<T>(prefix: string, strict = false): Promise<T[]> {
  const disk = await getDisk();
  const copied = !!disk && (await copyToDisk(disk));
  const all = new Set(disk ? await disk.keys(prefix) : []);
  if (!copied) ((await keys(store)) as string[]).forEach((x) => String(x).startsWith(prefix) && all.add(String(x)));
  const items = await Promise.all(
    [...all].map((key) =>
      getItem<T>(key).catch((e) => {
        if (strict) throw e;
        return undefined; // one damaged file must not hide all the other projects
      }),
    ),
  );
  return items.filter(Boolean) as T[];
}

let copying: Promise<boolean> | null = null;
/**
 * Copies to the disk whatever exists only in this browser: projects made before the
 * disk was used, and projects edited while it was not available. False when it failed.
 */
function copyToDisk(disk: Disk) {
  return (copying ??= (async () => {
    const done = (await loadSynced(disk)).keys;
    const local = ((await keys(store)) as string[]).map(String);
    const onDisk = new Set(await disk.keys(""));
    const photos: string[] = [];
    for (const key of local.filter((x) => x.startsWith("proj:") || x.startsWith("utpl:"))) {
      const mine = await get<{ updatedAt?: number; imageIds?: string[] }>(key, store);
      if (!mine) continue;
      let copy = !onDisk.has(key) && !done.has(key); // synced before and gone now = deleted elsewhere
      if (onDisk.has(key) && mine.updatedAt) {
        const theirs = await disk.read(key).then((b) => b && fromFile<{ updatedAt?: number }>(key, b)).catch(() => undefined);
        copy = !theirs || (theirs.updatedAt ?? 0) < mine.updatedAt;
      }
      if (copy) await disk.write(key, toFile(mine));
      if (copy || onDisk.has(key)) {
        photos.push(...(mine.imageIds ?? []).flatMap((id) => [k.orig(id), k.prev(id), k.meta(id)]));
        await markSynced(disk, key);
      }
    }
    // the photos can be heavy: they are copied in the background
    void (async () => {
      for (const key of new Set(photos)) {
        if (onDisk.has(key)) continue;
        const value = await get(key, store);
        if (value) await disk.write(key, toFile(value));
      }
    })().catch((e) => console.error("copying photos to the disk failed", e));
    return true;
  })().catch((e) => {
    copying = null;
    console.error("copying to the disk failed", e);
    return false;
  }));
}

/** Call after the user connected a folder. */
export function diskChanged() {
  copying = null;
  synced = null;
}

const k = {
  meta: (id: string) => `img:${id}:meta`,
  orig: (id: string) => `img:${id}:orig`,
  prev: (id: string) => `img:${id}:prev`,
  proj: (id: string) => `proj:${id}`,
};

// ---------- images ----------
const runtime = new Map<string, RuntimeImage>();

export function registerRuntime(meta: StoredImage, original: Blob, preview: Blob): RuntimeImage {
  const existing = runtime.get(meta.id);
  if (existing) return existing;
  const r: RuntimeImage = {
    ...meta,
    originalUrl: URL.createObjectURL(original),
    previewUrl: URL.createObjectURL(preview),
  };
  runtime.set(meta.id, r);
  return r;
}

export function getRuntime(id: string) {
  return runtime.get(id);
}

export async function saveImage(meta: StoredImage, original: Blob, preview: Blob) {
  await putItem(k.orig(meta.id), original);
  await putItem(k.prev(meta.id), preview);
  await putItem(k.meta(meta.id), meta);
}

export async function loadImages(ids: string[]): Promise<RuntimeImage[]> {
  const out: RuntimeImage[] = [];
  for (const id of ids) {
    const cached = runtime.get(id);
    if (cached) {
      out.push(cached);
      continue;
    }
    const [meta, orig, prev] = await Promise.all([
      getItem<StoredImage>(k.meta(id)),
      getItem<Blob>(k.orig(id)),
      getItem<Blob>(k.prev(id)),
    ]);
    if (meta && orig && prev) out.push(registerRuntime(meta, orig, prev));
  }
  return out;
}

export async function deleteImageData(id: string) {
  await Promise.all([delItem(k.meta(id)), delItem(k.orig(id)), delItem(k.prev(id))]);
}

// ---------- projects ----------
export async function saveProject(p: Project) {
  await putItem(k.proj(p.id), p);
}

export async function loadProject(id: string) {
  const [saved, local] = [await getItem<Project>(k.proj(id)), await get<Project>(k.proj(id), store).catch(() => undefined)];
  // edited in this browser while the disk was not available
  return local && saved && local.updatedAt > saved.updatedAt ? local : saved;
}

export async function listProjects(): Promise<Project[]> {
  return (await listItems<Project>("proj:")).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deleteProject(id: string) {
  const p = await loadProject(id);
  await delItem(k.proj(id));
  if (!p) return;
  // remove photos that no other project uses
  const others = (await listItems<Project>("proj:", true)).flatMap((x) => x.imageIds);
  for (const img of p.imageIds) if (!others.includes(img)) await deleteImageData(img);
}

// ---------- draft wizard session (survives refresh) ----------
export async function saveDraft(draft: unknown) {
  await set("draft", draft, store);
}
export async function loadDraft<T>() {
  return get<T>("draft", store);
}

export async function createProject(name: string, page: PageSettings, imageIds: string[], templateId: string, design: PageDesign, spreads?: PageDesign[]) {
  const now = Date.now();
  const project: Project = {
    id: nanoid(12), name, page, imageIds, templateId,
    design: spreads ? spreads[0] : design,
    ...(spreads && { spreads, active: 0 }), // an album opens on its cover
    createdAt: now, updatedAt: now,
  };
  await saveProject(project);
  return project;
}

// ---------- personal templates (designs the user saved as templates) ----------
export interface UserTemplate {
  id: string;
  name: string;
  /** the design with its photos taken out (photo frames stay as empty slots) */
  design: PageDesign;
  /** saved from a whole open album page (two sheets) */
  spread: boolean;
  /** width / height of the page it was made on */
  aspect: number;
  createdAt: number;
}

export async function saveUserTemplate(t: Omit<UserTemplate, "id" | "createdAt">) {
  const full: UserTemplate = { ...t, id: nanoid(10), createdAt: Date.now() };
  await putItem(`utpl:${full.id}`, full);
  return full;
}

export async function listUserTemplates(): Promise<UserTemplate[]> {
  return (await listItems<UserTemplate>("utpl:")).sort((a, b) => b.createdAt - a.createdAt);
}

export async function renameUserTemplate(id: string, name: string) {
  const t = await getItem<UserTemplate>(`utpl:${id}`);
  if (t) await putItem(`utpl:${id}`, { ...t, name });
}

export async function deleteUserTemplate(id: string) {
  await delItem(`utpl:${id}`);
}
