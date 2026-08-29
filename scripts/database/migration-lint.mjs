#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import {
  MIGRATIONS_DIR,
  listMigrationFiles,
  NAME_RE,
  LEGACY_UUID_RE,
  ALLOWED_SCOPES,
  ALLOWED_ACTIONS,
  HIGH_RISK_ACTIONS,
  REQUIRED_HEADER_FIELDS,
  parseHeader,
  readManifest,
  lintSqlContent,
  parseSuppressions,
} from "./_shared.mjs";

const errors = [];
const suppressions = [];
const files = listMigrationFiles();
const manifest = readManifest();
const manifestByFile = new Map((manifest.migrations || []).map((m) => [m.filename, m]));

// Duplicate timestamps.
const tsSeen = new Map();
for (const f of files) {
  const ts = f.slice(0, 14);
  if (!/^\d{14}$/.test(ts)) {
    errors.push(`${f}: invalid timestamp prefix`);
    continue;
  }
  if (tsSeen.has(ts)) errors.push(`${f}: duplicate timestamp with ${tsSeen.get(ts)}`);
  tsSeen.set(ts, f);
}

const VAGUE = new Set(["fix", "update", "changes", "migration1", "misc", "tmp", "temp"]);

for (const f of files) {
  const entry = manifestByFile.get(f);
  const exempt = !!entry?.exempt;
  const legacy = LEGACY_UUID_RE.test(f);
  const m = f.match(NAME_RE);

  if (!m && !exempt) {
    errors.push(`${f}: filename must be YYYYMMDDHHMMSS_<scope>_<action>_<subject>.sql`);
  } else if (m) {
    const [, , scope, action, subject] = m;
    if (!ALLOWED_SCOPES.has(scope)) errors.push(`${f}: invalid scope '${scope}'`);
    if (!ALLOWED_ACTIONS.has(action)) errors.push(`${f}: invalid action '${action}'`);
    if (VAGUE.has(subject)) errors.push(`${f}: vague subject '${subject}'`);
  }

  const sql = readFileSync(join(MIGRATIONS_DIR, f), "utf8");
  if (!exempt) {
    const header = parseHeader(sql);
    for (const req of REQUIRED_HEADER_FIELDS) {
      if (!header[req]) errors.push(`${f}: missing header field '${req}'`);
    }
    if (header.Risk && !["LOW", "MEDIUM", "HIGH"].includes(header.Risk)) {
      errors.push(`${f}: Risk must be LOW|MEDIUM|HIGH`);
    }
    if (m) {
      const action = m[3];
      if (HIGH_RISK_ACTIONS.has(action) && header.Risk !== "HIGH") {
        errors.push(`${f}: action '${action}' requires Risk: HIGH`);
      }
    }
  }

  const findings = lintSqlContent(sql);
  if (!exempt) {
    for (const x of findings)
      errors.push(`${f}${x.line ? ":" + x.line : ""}: [${x.rule}] ${x.message}`);
  }
  for (const s of parseSuppressions(sql)) {
    suppressions.push({ file: f, ...s });
    if (!s.reason) errors.push(`${f}:${s.line}: suppression '${s.rule}' missing Reason`);
  }
}

if (suppressions.length) {
  console.log("[migration:lint] suppressions:");
  for (const s of suppressions)
    console.log(`  ${s.file}:${s.line} ${s.rule} — ${s.reason || "(no reason)"}`);
}

if (errors.length) {
  console.error("[migration:lint] FAIL");
  for (const e of errors) console.error("  " + e);
  process.exit(1);
}
console.log(`[migration:lint] PASS (${files.length} files, ${suppressions.length} suppressions)`);
