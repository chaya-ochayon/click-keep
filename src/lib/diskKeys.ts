// Storage keys <-> files in the data folder. Shared by the local server and the browser.
export const STORE_FOLDERS = ["projects", "templates", "photos", "system"] as const;

const ID = "[A-Za-z0-9_-]{1,40}";
const RULES: { key: RegExp; file: RegExp; folder: (typeof STORE_FOLDERS)[number]; toFile: (m: RegExpMatchArray) => string; toKey: (m: RegExpMatchArray) => string }[] = [
  { folder: "projects", key: new RegExp(`^proj:(${ID})$`), file: new RegExp(`^(${ID})\\.json$`), toFile: (m) => `${m[1]}.json`, toKey: (m) => `proj:${m[1]}` },
  { folder: "templates", key: new RegExp(`^utpl:(${ID})$`), file: new RegExp(`^(${ID})\\.json$`), toFile: (m) => `${m[1]}.json`, toKey: (m) => `utpl:${m[1]}` },
  { folder: "photos", key: new RegExp(`^img:(${ID}):(meta|orig|prev)$`), file: new RegExp(`^(${ID})\\.(meta|orig|prev)$`), toFile: (m) => `${m[1]}.${m[2]}`, toKey: (m) => `img:${m[1]}:${m[2]}` },
  { folder: "system", key: /^sys:(disk-id)$/, file: /^(disk-id)$/, toFile: (m) => m[1], toKey: (m) => `sys:${m[1]}` },
];

/** [folder, file name] of a key, or null when the key is not a valid one */
export function keyToPath(key: string): [string, string] | null {
  for (const r of RULES) {
    const m = key.match(r.key);
    if (m) return [r.folder, r.toFile(m)];
  }
  return null;
}

export function pathToKey(folder: string, name: string): string | null {
  for (const r of RULES) {
    const m = r.folder === folder && name.match(r.file);
    if (m) return r.toKey(m);
  }
  return null;
}
