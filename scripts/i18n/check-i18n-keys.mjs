#!/usr/bin/env node
/**
 * i18n key integrity check.
 *
 * - Scans src/ for `t("...")` / `t('...')` usages (skips dynamic keys).
 * - Loads vi/en locale tables via ts import.
 * - Fails when a key is missing in any locale.
 * - Warns (non-fatal) about locale keys that are never referenced.
 *
 * Flags:
 *   --strict-unused   Treat unused locale keys as errors too.
 *   --json            Emit machine-readable report to stdout.
 */
import { readdirSync, readFileSync, statSync, mkdirSync, writeFileSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..", "..");
const SRC = join(ROOT, "src");
const REPORT_DIR = join(__dirname, "reports");
const REPORT_FILE = join(REPORT_DIR, "i18n-missing-keys.json");

const args = new Set(process.argv.slice(2));
const STRICT_UNUSED = args.has("--strict-unused");
const AS_JSON = args.has("--json");

const EXT = new Set([".ts", ".tsx"]);
const IGNORE_DIRS = new Set(["node_modules", "dist", ".output", ".nitro", "routeTree.gen.ts"]);

/** Walk src/ collecting .ts/.tsx files. */
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (IGNORE_DIRS.has(name)) continue;
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, out);
    else if (EXT.has(p.slice(p.lastIndexOf(".")))) out.push(p);
  }
  return out;
}

const KEY_RE = /\bt\(\s*(["'])([a-zA-Z0-9_.-]+)\1/g;

function collectUsedKeys(files) {
  const used = new Map(); // key -> Set(files)
  for (const file of files) {
    if (file.endsWith("i18n.ts") || file.includes("/locales/")) continue;
    const src = readFileSync(file, "utf8");
    let m;
    while ((m = KEY_RE.exec(src)) !== null) {
      const key = m[2];
      if (!key.includes(".")) continue; // skip flat identifiers unlikely to be i18n
      if (!used.has(key)) used.set(key, new Set());
      used.get(key).add(relative(ROOT, file));
    }
  }
  return used;
}

function flatten(obj, prefix = "", out = new Set()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(v, key, out);
    else out.add(key);
  }
  return out;
}

async function loadLocale(name) {
  const url = pathToFileURL(join(SRC, "lib", "locales", `${name}.ts`)).href;
  const mod = await import(url);
  return mod[name];
}

async function main() {
  const files = walk(SRC);
  const used = collectUsedKeys(files);
  const vi = await loadLocale("vi");
  const en = await loadLocale("en");
  const viKeys = flatten(vi);
  const enKeys = flatten(en);

  const missing = []; // { key, locales: [], files: [] }
  for (const [key, filesSet] of used) {
    const locales = [];
    if (!viKeys.has(key)) locales.push("vi");
    if (!enKeys.has(key)) locales.push("en");
    if (locales.length) missing.push({ key, locales, files: [...filesSet].sort() });
  }
  missing.sort((a, b) => a.key.localeCompare(b.key));

  const usedSet = new Set(used.keys());
  const unused = [...viKeys, ...enKeys]
    .filter((k) => !usedSet.has(k))
    .filter((k, i, a) => a.indexOf(k) === i)
    .sort();

  const report = {
    generatedAt: new Date().toISOString(),
    scanned: files.length,
    usedKeys: usedSet.size,
    localeKeys: { vi: viKeys.size, en: enKeys.size },
    missing,
    unused,
  };

  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(REPORT_FILE, JSON.stringify(report, null, 2));

  if (AS_JSON) {
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  } else {
    console.log(
      `[i18n] scanned ${files.length} files · used ${usedSet.size} keys · vi=${viKeys.size} en=${enKeys.size}`,
    );
    if (missing.length) {
      console.error(`\n✖ Missing ${missing.length} i18n key(s):`);
      for (const m of missing.slice(0, 50)) {
        console.error(`  - ${m.key}  [${m.locales.join(",")}]`);
        for (const f of m.files.slice(0, 3)) console.error(`      · ${f}`);
        if (m.files.length > 3) console.error(`      · (+${m.files.length - 3} more)`);
      }
      if (missing.length > 50) console.error(`  … and ${missing.length - 50} more`);
      console.error(`\nFull report: ${relative(ROOT, REPORT_FILE)}`);
    }
    if (unused.length) {
      console.warn(`\n⚠ ${unused.length} locale key(s) never referenced (informational).`);
    }
  }

  const fail = missing.length > 0 || (STRICT_UNUSED && unused.length > 0);
  process.exit(fail ? 1 : 0);
}

main().catch((err) => {
  console.error("[i18n] check failed:", err);
  process.exit(2);
});
