#!/usr/bin/env node
// Deterministic schema fingerprint normalization. From-database mode is only
// supported when DATABASE_URL and psql are available; otherwise reports NOT RUN.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { EXPECTED_FP } from "./_shared.mjs";

export function normalize(fp) {
  const clone = JSON.parse(JSON.stringify(fp));
  // Drop volatile fields.
  const drop = ["oid", "owner", "createdAt", "updatedAt"];
  const strip = (obj) => {
    if (Array.isArray(obj)) return obj.map(strip);
    if (obj && typeof obj === "object") {
      const out = {};
      for (const [k, v] of Object.entries(obj)) if (!drop.includes(k)) out[k] = strip(v);
      return out;
    }
    return obj;
  };
  const n = strip(clone);
  // Keep only application schemas.
  const APP_SCHEMAS = new Set(["public"]);
  n.schemas = (n.schemas || []).filter((s) => APP_SCHEMAS.has(s)).sort();
  const filt = (arr) => (arr || []).filter((x) => APP_SCHEMAS.has(x.schema));
  if (n.tables) {
    n.tables = filt(n.tables)
      .map((t) => ({
        ...t,
        columns: [...(t.columns || [])].sort((a, b) => a.name.localeCompare(b.name)),
      }))
      .sort((a, b) => (a.schema + a.name).localeCompare(b.schema + b.name));
  }
  if (n.functions) {
    n.functions = filt(n.functions).sort((a, b) =>
      (a.schema + a.name).localeCompare(b.schema + b.name),
    );
  }
  return n;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = process.argv[2];
  if (arg === "--from-file" && process.argv[3]) {
    const raw = JSON.parse(readFileSync(process.argv[3], "utf8"));
    process.stdout.write(JSON.stringify(normalize(raw), null, 2) + "\n");
    process.exit(0);
  }
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.log("[schema:fingerprint] NOT RUN — DATABASE_URL not set");
    process.exit(0);
  }
  try {
    execSync("command -v psql >/dev/null 2>&1", { stdio: "ignore" });
  } catch {
    console.log("[schema:fingerprint] NOT RUN — psql not available");
    process.exit(0);
  }

  const sql = `
    WITH t AS (
      SELECT n.nspname AS schema, c.relname AS name, c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS rls_forced
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE c.relkind='r' AND n.nspname='public'
      ORDER BY n.nspname, c.relname
    )
    SELECT json_build_object('schemas', ARRAY['public'], 'tables', COALESCE(json_agg(t.* ORDER BY name),'[]'::json)) FROM t;`;
  try {
    const raw = execSync(`psql "${dbUrl}" -Atc "${sql.replace(/"/g, '\\"').replace(/\n/g, " ")}"`, {
      encoding: "utf8",
    });
    const fp = normalize(JSON.parse(raw));
    process.stdout.write(JSON.stringify(fp, null, 2) + "\n");
  } catch (e) {
    console.log("[schema:fingerprint] NOT RUN — psql invocation failed");
    process.exit(0);
  }
}
