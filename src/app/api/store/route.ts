// Keeps projects and photos as ordinary files on the computer the site runs on.
// Default folder: <home>/Click-and-Keep (change with the ALBUM_DATA_DIR environment variable).
//   GET    /api/store?list=<prefix>  -> { where, keys }
//   GET    /api/store?key=<key>      -> the file (404 when missing)
//   PUT    /api/store?key=<key>      -> writes the body
//   DELETE /api/store?key=<key>
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { keyToPath, pathToKey, STORE_FOLDERS } from "@/lib/diskKeys";

const dataDir = () => process.env.ALBUM_DATA_DIR || path.join(/*turbopackIgnore: true*/ os.homedir(), "Click-and-Keep");

/** Only pages of this site, opened on this computer, may touch the files. */
function forbidden(req: Request) {
  const host = req.headers.get("host") ?? "";
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)) return true;
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return true;
  const origin = req.headers.get("origin");
  return !!origin && origin.replace(/^https?:\/\//, "") !== host;
}

const fileOf = (key: string | null) => {
  const rel = key && keyToPath(key);
  return rel ? path.join(/*turbopackIgnore: true*/ dataDir(), ...rel) : null;
};
const missing = (e: unknown) => (e as NodeJS.ErrnoException).code === "ENOENT";
const fail = (status: number) => new Response(null, { status });

export async function GET(req: Request) {
  if (forbidden(req)) return fail(403);
  const q = new URL(req.url).searchParams;
  const prefix = q.get("list");
  if (prefix !== null) {
    const keys: string[] = [];
    for (const folder of STORE_FOLDERS) {
      const names = await fs.readdir(path.join(/*turbopackIgnore: true*/ dataDir(), folder)).catch((e) => {
        if (missing(e)) return [] as string[];
        throw e;
      });
      for (const n of names) {
        const key = pathToKey(folder, n);
        if (key?.startsWith(prefix)) keys.push(key);
      }
    }
    return Response.json({ where: dataDir(), keys }, { headers: { "Cache-Control": "no-store" } });
  }
  const file = fileOf(q.get("key"));
  if (!file) return fail(400);
  try {
    const data = await fs.readFile(file);
    return new Response(new Uint8Array(data), { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (e) {
    if (missing(e)) return fail(404);
    throw e;
  }
}

export async function PUT(req: Request) {
  if (forbidden(req)) return fail(403);
  const file = fileOf(new URL(req.url).searchParams.get("key"));
  if (!file) return fail(400);
  const data = Buffer.from(await req.arrayBuffer());
  await fs.mkdir(path.dirname(file), { recursive: true });
  // write aside and rename, so a crash in the middle never leaves half a project
  const tmp = `${file}.${randomUUID()}.tmp`;
  try {
    await fs.writeFile(tmp, data);
    await fs.rename(tmp, file);
  } catch (e) {
    await fs.rm(tmp, { force: true });
    throw e;
  }
  return fail(204);
}

export async function DELETE(req: Request) {
  if (forbidden(req)) return fail(403);
  const file = fileOf(new URL(req.url).searchParams.get("key"));
  if (!file) return fail(400);
  await fs.rm(file, { force: true });
  return fail(204);
}
