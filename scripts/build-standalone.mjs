// Builds ONE self-contained HTML file with the whole app (code, styles, fonts).
// Usage: npx next build && node scripts/build-standalone.mjs [output.html]
// Needs no extra packages: TypeScript (already in the project) turns each module
// into CommonJS, and this script links them into a single file.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(ROOT, "package.json"));
const ts = require("typescript");
const OUT = path.resolve(process.argv[2] ?? path.join(ROOT, "..", "Click-and-Keep.html"));
const SHIMS = path.join(ROOT, "scripts", "standalone");
const ALIAS = {
  "next/link": path.join(SHIMS, "next-link.js"),
  "next/navigation": path.join(SHIMS, "next-navigation.js"),
  "next/dynamic": path.join(SHIMS, "next-dynamic.js"),
};
const EXT = [".tsx", ".ts", ".js", ".mjs", ".cjs", ".json"];
const EMPTY = "\0empty";

const isFile = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };
const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };

function asFile(p) {
  if (isFile(p)) return p;
  for (const e of EXT) if (isFile(p + e)) return p + e;
  if (isDir(p)) {
    const pj = path.join(p, "package.json");
    if (isFile(pj)) {
      const r = fromPackage(p, JSON.parse(fs.readFileSync(pj, "utf8")), ".");
      if (r) return r;
    }
    for (const e of EXT) if (isFile(path.join(p, "index" + e))) return path.join(p, "index" + e);
  }
  return null;
}

const CONDS = ["browser", "import", "module", "default", "require"];
function pickExport(x) {
  if (typeof x === "string") return x;
  if (Array.isArray(x)) { for (const y of x) { const r = pickExport(y); if (r) return r; } return null; }
  if (x && typeof x === "object") for (const c of CONDS) if (c in x) { const r = pickExport(x[c]); if (r) return r; }
  return null;
}

function fromPackage(dir, pkg, sub) {
  if (pkg.exports) {
    const ex = typeof pkg.exports === "string" || Array.isArray(pkg.exports) || !Object.keys(pkg.exports).some((k) => k.startsWith(".")) ? { ".": pkg.exports } : pkg.exports;
    const targets = ex[sub] !== undefined ? [pickExport(ex[sub])] : [];
    for (const [k, v] of Object.entries(ex)) {
      if (!k.includes("*")) continue;
      const [a, b] = k.split("*");
      if (sub.startsWith(a) && sub.endsWith(b)) {
        const t = pickExport(v);
        if (t) targets.push(t.replace("*", sub.slice(a.length, sub.length - b.length)));
      }
    }
    for (const t of targets) {
      const r = t && asFile(path.join(dir, t));
      if (r) return r;
    }
  }
  if (sub === ".") {
    const b = typeof pkg.browser === "string" ? pkg.browser : null;
    for (const f of [b, pkg.module, pkg.main, "index.js"]) if (f) { const r = asFile(path.join(dir, f)); if (r) return r; }
    return null;
  }
  return asFile(path.join(dir, sub));
}

function resolve(spec, from) {
  if (ALIAS[spec]) return ALIAS[spec];
  if (spec.endsWith(".css")) return EMPTY;
  if (spec.startsWith("@/")) return asFile(path.join(ROOT, "src", spec.slice(2)));
  if (spec.startsWith(".") || path.isAbsolute(spec)) return asFile(path.resolve(path.dirname(from), spec));
  const parts = spec.split("/");
  const name = spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
  const sub = "." + spec.slice(name.length);
  for (let d = path.dirname(from); ; d = path.dirname(d)) {
    const dir = path.join(d, "node_modules", name);
    if (isDir(dir)) {
      const pj = path.join(dir, "package.json");
      const pkg = isFile(pj) ? JSON.parse(fs.readFileSync(pj, "utf8")) : {};
      return fromPackage(dir, pkg, sub === "." ? "." : sub);
    }
    if (path.dirname(d) === d) return null;
  }
}

// ---------------------------------------------------------------- modules
const ids = new Map();
const code = [];
let missing = [];

function add(file) {
  if (ids.has(file)) return ids.get(file);
  const id = ids.size;
  ids.set(file, id);
  code[id] = "";
  if (file === EMPTY || /\.development\.js$/.test(file)) {
    code[id] = "";
    return id;
  }
  let src = fs.readFileSync(file, "utf8");
  if (file.endsWith(".json")) {
    code[id] = "module.exports = " + src + ";";
    return id;
  }
  src = src.replace(/process\.env\.NODE_ENV/g, '"production"');
  const out = ts.transpileModule(src, {
    fileName: file.replace(/\.(mjs|cjs)$/, ".js"),
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
      allowJs: true,
      importHelpers: false,
      verbatimModuleSyntax: false,
      isolatedModules: true,
    },
  }).outputText;
  const deps = {};
  const reqRe = /\brequire\(\s*(["'])([^"']+)\1\s*\)/g;
  let m;
  while ((m = reqRe.exec(out))) {
    const spec = m[2];
    if (spec in deps) continue;
    const r = resolve(spec, file);
    if (!r) { missing.push(`${spec}  (from ${path.relative(ROOT, file)})`); deps[spec] = -1; continue; }
    deps[spec] = add(r);
  }
  code[id] = `[function (module, exports, require) {\n${out}\n}, ${JSON.stringify(deps)}]`;
  return id;
}

const entry = add(path.join(SHIMS, "main.js"));
const modules = code.map((c) => c || "[function () {}, {}]");

const runtime = `
var process = { env: { NODE_ENV: "production" }, browser: true };
var global = globalThis;
(function (defs) {
  var cache = {};
  function load(id) {
    if (cache[id]) return cache[id].exports;
    var module = (cache[id] = { exports: {} });
    var def = defs[id];
    def[0].call(module.exports, module, module.exports, function (spec) {
      var d = def[1][spec];
      if (d === undefined || d < 0) throw new Error("Module not found: " + spec);
      return load(d);
    });
    return module.exports;
  }
  load(${entry});
})([
${modules.join(",\n")}
]);`;

// ---------------------------------------------------------------- styles + fonts (from the Next build)
const chunks = path.join(ROOT, ".next", "static", "chunks");
const media = path.join(ROOT, ".next", "static", "media");
const html = fs.readFileSync(path.join(ROOT, ".next", "server", "app", "index.html"), "utf8");
const cssFiles = [...new Set([...html.matchAll(/\/_next\/static\/chunks\/([^"]+?\.css)/g)].map((x) => x[1]))];
if (!cssFiles.length) throw new Error("no CSS found – run `npx next build` first");
let css = cssFiles.map((f) => fs.readFileSync(path.join(chunks, f), "utf8")).join("\n");
let kept = 0, dropped = 0, fontBytes = 0;
css = css.replace(/@font-face\s*\{[^}]*\}/g, (block) => {
  const w2 = block.match(/url\(["']?(?:\.\.\/media\/|\/_next\/static\/media\/)([^"')]+\.woff2)["']?\)/);
  // keep the Hebrew and basic Latin letters only (other alphabets are not used in the app)
  if (!w2 || !/-(hebrew|latin)-\d+-(normal|italic)\./.test(w2[1])) { dropped++; return ""; }
  const data = fs.readFileSync(path.join(media, w2[1]));
  fontBytes += data.length;
  kept++;
  return block.replace(/src\s*:[^;}]*/, `src:url(data:font/woff2;base64,${data.toString("base64")}) format("woff2")`);
});

const page = `<!DOCTYPE html>
<html lang="he" dir="rtl" class="h-full antialiased">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Click &amp; Keep · צילמתם? עכשיו שומרים.</title>
<meta name="description" content="Click &amp; Keep – מעלים תמונות, בוחרים עיצוב, עורכים ומורידים אלבום מעוצב באיכות הדפסה.">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${fs.readFileSync(path.join(ROOT, "src", "app", "icon.svg")).toString("base64")}">
<style>
${css}
</style>
</head>
<body class="min-h-full flex flex-col">
<div id="root" class="min-h-full flex flex-1 flex-col"></div>
<script>
${runtime.replace(/<\/script/gi, "<\\/script")}
</script>
</body>
</html>
`;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, page);
console.log(`modules: ${ids.size}, fonts kept: ${kept} (${(fontBytes / 1048576).toFixed(1)} MB), font faces dropped: ${dropped}`);
if (missing.length) console.log("unresolved (left as errors if used):\n  " + [...new Set(missing)].join("\n  "));
console.log(`written: ${OUT} (${(fs.statSync(OUT).size / 1048576).toFixed(1)} MB)`);
