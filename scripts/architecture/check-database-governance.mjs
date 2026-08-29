#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

const ROOT = resolve(process.cwd());
const errors = [];

function posixRel(absPath) {
  return relative(ROOT, absPath).split(sep).join("/");
}

const REQUIRED_PATHS = [
  "supabase/migrations",
  "supabase/migrations/manifest.json",
  "supabase/migrations/README.md",
  "supabase/migrations/templates/schema-change.sql.template",
  "supabase/migrations/templates/security-policy.sql.template",
  "supabase/migrations/templates/data-backfill.sql.template",
  "supabase/seed/development/seed.sql",
  "supabase/seed/test/seed.sql",
  "supabase/seed/production/bootstrap.sql",
  "supabase/tests/expected/schema-fingerprint.json",
  "scripts/database/migration-lint.mjs",
  "scripts/database/migration-manifest.mjs",
  "scripts/database/migration-integrity.mjs",
  "scripts/database/schema-fingerprint.mjs",
  "scripts/database/schema-drift-check.mjs",
  "scripts/database/clean-rebuild.sh",
  "scripts/database/verify-migrations.sh",
  "scripts/database/validate-seeds.mjs",
  "docs/database/migration-governance.md",
  "docs/database/naming-conventions.md",
  "docs/database/schema-security-rules.md",
  "docs/database/seed-strategy.md",
  "docs/database/schema-drift-detection.md",
  "docs/database/migration-verification.md",
  "docs/migration/authoring-runbook.md",
  "docs/migration/forward-fix-and-rollback.md",
  "docs/migration/release-checklist.md",
  "docs/migration/production-change-control.md",
  "docs/operations/database-rebuild-and-recovery.md",
];
for (const p of REQUIRED_PATHS) if (!existsSync(resolve(ROOT, p))) errors.push(`missing: ${p}`);

// No stray SQL migrations outside supabase/migrations.
function walk(dir, hits) {
  for (const e of readdirSync(dir)) {
    if (["node_modules", ".git", "dist", "build"].includes(e)) continue;
    const p = join(dir, e);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, hits);
    else if (/^\d{14}_.+\.sql$/.test(e)) hits.push(p);
  }
}
const hits = [];
walk(ROOT, hits);
for (const p of hits) {
  if (!posixRel(p).startsWith("supabase/migrations/"))
    errors.push(`stray migration file outside supabase/migrations: ${p}`);
}

// No hard-coded cloud URLs or service-role keys in migrations/seeds.
function scan(dir, patterns) {
  if (!existsSync(dir)) return;
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    const st = statSync(p);
    if (st.isDirectory()) scan(p, patterns);
    else if (/\.sql$/.test(e)) {
      const t = readFileSync(p, "utf8");
      for (const { re, msg } of patterns) if (re.test(t)) errors.push(`${p}: ${msg}`);
    } else if (/\.(json|md)$/.test(e) && posixRel(p).startsWith("supabase/migrations/")) {
      const t = readFileSync(p, "utf8");
      for (const { re, msg } of patterns) if (re.test(t)) errors.push(`${p}: ${msg}`);
    }
  }
}
scan(resolve(ROOT, "supabase/migrations"), [
  { re: /https:\/\/[a-z0-9-]+\.supabase\.co/i, msg: "hard-coded cloud URL" },
  { re: /sb_secret_[A-Za-z0-9]+/, msg: "service-role key literal" },
]);
scan(resolve(ROOT, "supabase/seed/production"), [
  { re: /CHANGE_ME/i, msg: "CHANGE_ME in production seed" },
  {
    re: /password\s*=\s*['"]?(123456|password|admin|demo)/i,
    msg: "weak default password in production seed",
  },
]);

if (errors.length) {
  console.error("[architecture:check-database-governance] FAIL");
  for (const e of errors) console.error("  " + e);
  process.exit(1);
}
console.log("[architecture:check-database-governance] PASS");
