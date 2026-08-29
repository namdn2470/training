#!/usr/bin/env node
// Explicit regeneration only. Preserves released entries; adds new files as unreleased.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  MIGRATIONS_DIR,
  MANIFEST_PATH,
  listMigrationFiles,
  sha256File,
  readManifest,
} from "./_shared.mjs";

const flag = process.argv[2];
if (flag !== "--write" && flag !== "--check") {
  console.error("Usage: migration-manifest.mjs --write | --check");
  process.exit(2);
}

const files = listMigrationFiles();
const current = readManifest();
const byFile = new Map((current.migrations || []).map((m) => [m.filename, m]));

const next = [];
const errors = [];
for (const f of files) {
  const sha = sha256File(join(MIGRATIONS_DIR, f));
  const existing = byFile.get(f);
  if (existing?.released && existing.sha256 && existing.sha256 !== sha) {
    errors.push(
      `${f}: checksum changed on released migration (was ${existing.sha256}, now ${sha})`,
    );
  }
  next.push({
    filename: f,
    sha256: existing?.sha256 && existing.released ? existing.sha256 : sha,
    stage: existing?.stage || "BE-0.4",
    risk: existing?.risk || "LOW",
    released: existing?.released ?? false,
    ...(existing?.exempt ? { exempt: true, reason: existing.reason } : {}),
    ...(existing?.approver ? { approver: existing.approver } : {}),
  });
}

if (errors.length) {
  console.error("[migration:manifest] FAIL");
  for (const e of errors) console.error("  " + e);
  process.exit(1);
}

const out = {
  ...current,
  stage: current.stage || "BE-0.4",
  generatedBy: "scripts/database/migration-manifest.mjs",
  migrations: next,
};

if (flag === "--check") {
  const currentJson = JSON.stringify(current, null, 2);
  const nextJson = JSON.stringify(out, null, 2);
  if (currentJson.trim() !== nextJson.trim()) {
    console.error(
      "[migration:manifest] manifest is out of date. Run: npm run db:migration:manifest",
    );
    process.exit(1);
  }
  console.log("[migration:manifest] up to date");
} else {
  writeFileSync(MANIFEST_PATH, JSON.stringify(out, null, 2) + "\n");
  console.log(`[migration:manifest] wrote ${files.length} entries`);
}
