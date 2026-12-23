"use client";
// Files on the user's computer, next to the browser's own storage:
// - the site runs from a local server  -> the server writes to a folder (see app/api/store)
// - the single-file HTML version       -> a folder the user picks once (Chrome / Edge)
import { createStore, get, set } from "idb-keyval";
import { keyToPath, pathToKey, STORE_FOLDERS } from "./diskKeys";

export interface Disk {
  /** folder shown to the user */
  where: string;
  read(key: string): Promise<Blob | undefined>;
  write(key: string, data: Blob): Promise<void>;
  remove(key: string): Promise<void>;
  keys(prefix: string): Promise<string[]>;
}

export type DiskStatus =
  | { kind: "on"; where: string }
  /** a folder was chosen before; the browser wants a click before opening it again */
  | { kind: "locked"; where: string }
  /** no folder yet, but this browser can use one */
  | { kind: "choose" }
  | { kind: "unsupported" };

// ---------------------------------------------------------------- local server
const url = (q: "key" | "list", v: string) => `/api/store?${q}=${encodeURIComponent(v)}`;

async function ok(r: Promise<Response>) {
  const res = await r;
  if (!res.ok) throw new Error(`disk: ${res.status}`);
  return res;
}

async function serverDisk(): Promise<Disk | null> {
  if (!location.protocol.startsWith("http")) return null;
  try {
    const res = await fetch(url("list", "sys:"), { cache: "no-store" });
    if (!res.ok || !res.headers.get("content-type")?.includes("json")) return null;
    const { where } = (await res.json()) as { where?: string };
    if (!where) return null;
    return {
      where,
      async read(key) {
        const r = await fetch(url("key", key), { cache: "no-store" });
        if (r.status === 404) return undefined;
        if (!r.ok) throw new Error(`disk: ${r.status}`);
        return r.blob();
      },
      write: async (key, data) => void (await ok(fetch(url("key", key), { method: "PUT", body: data }))),
      remove: async (key) => void (await ok(fetch(url("key", key), { method: "DELETE" }))),
      keys: async (prefix) => ((await (await ok(fetch(url("list", prefix), { cache: "no-store" }))).json()) as { keys: string[] }).keys,
    };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- folder picked by the user
type Permission = { mode: "readwrite" };
type Folder = FileSystemDirectoryHandle & {
  queryPermission(o: Permission): Promise<PermissionState>;
  requestPermission(o: Permission): Promise<PermissionState>;
  keys(): AsyncIterable<string>;
};
type Picker = (o: object) => Promise<Folder>;
const picker = () => (window as unknown as { showDirectoryPicker?: Picker }).showDirectoryPicker;
const handles = typeof indexedDB !== "undefined" ? createStore("album-studio-folder", "kv") : undefined;
const notFound = (e: unknown) => (e as Error).name === "NotFoundError";

function folderDisk(root: Folder): Disk {
  const at = async (key: string, create: boolean) => {
    const p = keyToPath(key);
    if (!p) throw new Error(`bad key ${key}`);
    return { dir: await root.getDirectoryHandle(p[0], { create }), name: p[1] };
  };
  return {
    where: root.name,
    async read(key) {
      try {
        const { dir, name } = await at(key, false);
        return await (await dir.getFileHandle(name)).getFile();
      } catch (e) {
        if (notFound(e)) return undefined;
        throw e;
      }
    },
    async write(key, data) {
      const { dir, name } = await at(key, true);
      const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
      await w.write(data);
      await w.close();
    },
    async remove(key) {
      try {
        const { dir, name } = await at(key, false);
        await dir.removeEntry(name);
      } catch (e) {
        if (!notFound(e)) throw e;
      }
    },
    async keys(prefix) {
      const out: string[] = [];
      for (const folder of STORE_FOLDERS) {
        try {
          const dir = (await root.getDirectoryHandle(folder)) as Folder;
          for await (const name of dir.keys()) {
            const key = pathToKey(folder, name);
            if (key?.startsWith(prefix)) out.push(key);
          }
        } catch (e) {
          if (!notFound(e)) throw e;
        }
      }
      return out;
    },
  };
}

// ---------------------------------------------------------------- current disk
let current: Promise<{ disk: Disk | null; status: DiskStatus }> | null = null;

async function detect(): Promise<{ disk: Disk | null; status: DiskStatus }> {
  const server = await serverDisk();
  if (server) return { disk: server, status: { kind: "on", where: server.where } };
  if (!picker() || !handles) return { disk: null, status: { kind: "unsupported" } };
  try {
    const root = await get<Folder>("root", handles);
    if (!root) return { disk: null, status: { kind: "choose" } };
    if ((await root.queryPermission({ mode: "readwrite" })) !== "granted") return { disk: null, status: { kind: "locked", where: root.name } };
    return { disk: folderDisk(root), status: { kind: "on", where: root.name } };
  } catch {
    return { disk: null, status: { kind: "choose" } };
  }
}

const state = () => (current ??= detect());
export const getDisk = async () => (await state()).disk;
export const diskStatus = async () => (await state()).status;

/** Opens the remembered folder, or asks for one. Must be called from a click. Returns false when cancelled. */
export async function connectFolder(pickNew = false): Promise<boolean> {
  const known = pickNew ? undefined : await get<Folder>("root", handles);
  if (known) {
    if ((await known.requestPermission({ mode: "readwrite" })) !== "granted") return false;
  } else {
    let root: Folder;
    try {
      root = await picker()!.call(window, { id: "album-library", mode: "readwrite", startIn: "documents" });
    } catch (e) {
      if ((e as Error).name === "AbortError") return false;
      throw e;
    }
    await set("root", root, handles);
  }
  current = null;
  return (await diskStatus()).kind === "on";
}
