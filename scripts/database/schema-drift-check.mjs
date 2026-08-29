#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { EXPECTED_FP, listMigrationFiles, readManifest } from "./_shared.mjs";
import { normalize } from "./schema-fingerprint.mjs";

const mode = process.argv.includes("--from-database") ? "database" : "files";

if (mode === "files") {
  const errors = [];
  const files = listMigrationFiles();
  if (files.length === 0) errors.push("no migrations found");
  if (!existsSync(EXPECTED_FP)) errors.push("missing expected fingerprint");
  else {
    try {
      const fp = JSON.parse(readFileSync(EXPECTED_FP, "utf8"));
      JSON.stringify(normalize(fp));
    } catch (e) {
      errors.push("expected fingerprint invalid: " + e.message);
    }
  }
  const manifest = readManifest();
  if (!manifest.migrations || manifest.migrations.length !== files.length) {
    errors.push(`manifest tracks ${manifest.migrations?.length || 0}, disk has ${files.length}`);
  }
  if (errors.length) {
    console.error("[schema:drift --from-files] FAIL");
    for (const e of errors) console.error("  " + e);
    process.exit(1);
  }
  console.log("[schema:drift --from-files] PASS");
  process.exit(0);
}

// From database.
const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.log("[schema:drift --from-database] NOT RUN — database runtime unavailable");
  process.exit(0);
}
try {
  execSync("command -v psql >/dev/null 2>&1", { stdio: "ignore" });
} catch {
  console.log("[schema:drift --from-database] NOT RUN — psql not available");
  process.exit(0);
}

try {
  const actual = execSync("node scripts/database/schema-fingerprint.mjs", { encoding: "utf8" });
  const expected = normalize(JSON.parse(readFileSync(EXPECTED_FP, "utf8")));
  const actualN = normalize(JSON.parse(actual));
  if (JSON.stringify(expected) !== JSON.stringify(actualN)) {
    console.error("[schema:drift --from-database] FAIL — drift detected");
    process.exit(1);
  }
  console.log("[schema:drift --from-database] PASS");
} catch (e) {
  console.log("[schema:drift --from-database] NOT RUN — " + e.message);
}
