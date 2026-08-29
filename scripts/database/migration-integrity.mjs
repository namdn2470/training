#!/usr/bin/env node
import { existsSync } from "node:fs";
import { join } from "node:path";
import { MIGRATIONS_DIR, listMigrationFiles, sha256File, readManifest } from "./_shared.mjs";

const files = new Set(listMigrationFiles());
const manifest = readManifest();
const entries = manifest.migrations || [];
const errors = [];

const seenTs = new Map();
for (const f of files) {
  const ts = f.slice(0, 14);
  if (seenTs.has(ts)) errors.push(`duplicate timestamp: ${f} vs ${seenTs.get(ts)}`);
  seenTs.set(ts, f);
}

for (const entry of entries) {
  const path = join(MIGRATIONS_DIR, entry.filename);
  if (!existsSync(path)) {
    errors.push(`tracked migration deleted: ${entry.filename}`);
    continue;
  }
  const actual = sha256File(path);
  if (entry.released && entry.sha256 && entry.sha256 !== actual) {
    errors.push(
      `released checksum drift: ${entry.filename} expected ${entry.sha256} got ${actual}`,
    );
  }
}

const tracked = new Set(entries.map((e) => e.filename));
for (const f of files)
  if (!tracked.has(f)) errors.push(`untracked migration: ${f} (run npm run db:migration:manifest)`);

if (errors.length) {
  console.error("[migration:integrity] FAIL");
  for (const e of errors) console.error("  " + e);
  process.exit(1);
}
console.log(`[migration:integrity] PASS (${entries.length} tracked)`);
