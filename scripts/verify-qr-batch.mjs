#!/usr/bin/env node
/**
 * Batch verifier for public certificate QR codes.
 *
 * Usage:
 *   node scripts/verify-qr-batch.mjs CODE1 CODE2 ...
 *   node scripts/verify-qr-batch.mjs --file codes.txt
 *   node scripts/verify-qr-batch.mjs --file codes.csv --expect expected.json
 *
 * Env (optional overrides):
 *   VERIFY_BASE_URL   default https://qlcdt.lovable.app
 *   SUPABASE_URL      default from src/integrations/supabase/client
 *   SUPABASE_ANON_KEY default from src/integrations/supabase/client
 *
 * `expected.json` format (optional):
 *   { "CERT-...": { "student_code": "HV001", "class_code": "UI001", "status": "ACTIVE" }, ... }
 *
 * Exit code: 0 if all pass; 1 if any mismatch/invalid/HTTP error.
 */
import fs from "node:fs";
import path from "node:path";

const SUPABASE_URL = process.env.SUPABASE_URL || "https://icdpeqvwfthxmvoacvxz.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImljZHBlcXZ3ZnRoeG12b2Fjdnh6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyODEwODksImV4cCI6MjA5OTg1NzA4OX0.Chvm-iZB8_9hw0PT5dEDcP0fhA_zSmNkIVxUdbgyCCo";
const BASE_URL = process.env.VERIFY_BASE_URL || "https://qlcdt.lovable.app";

const args = process.argv.slice(2);
let codes = [];
let expectedPath = null;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--file") {
    const p = args[++i];
    const raw = fs.readFileSync(p, "utf8");
    codes.push(
      ...raw
        .split(/[\r\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .filter((s) => !s.startsWith("#")),
    );
  } else if (a === "--expect") {
    expectedPath = args[++i];
  } else if (a.startsWith("--")) {
    console.error(`Unknown flag: ${a}`);
    process.exit(2);
  } else {
    codes.push(a);
  }
}

if (codes.length === 0) {
  console.error(
    "Usage: node scripts/verify-qr-batch.mjs <CODE...> | --file codes.txt [--expect expected.json]",
  );
  process.exit(2);
}

const expected = expectedPath ? JSON.parse(fs.readFileSync(expectedPath, "utf8")) : {};

async function callRpc(code) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/training_verify_certificate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({ _code: code }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${await res.text()}`);
  const rows = await res.json();
  return Array.isArray(rows) ? (rows[0] ?? null) : null;
}

function check(code, row, exp) {
  const errs = [];
  if (!row) return ["not found"];
  const now = Date.now();
  const revoked = row.status === "REVOKED";
  const expired = row.expire_at && new Date(row.expire_at).getTime() < now;
  if (revoked) errs.push("REVOKED");
  if (expired) errs.push("EXPIRED");
  if (row.code !== code) errs.push(`code mismatch: ${row.code}`);
  if (exp) {
    for (const [k, v] of Object.entries(exp)) {
      if (String(row[k]) !== String(v)) errs.push(`${k} expected="${v}" got="${row[k]}"`);
    }
  }
  return errs;
}

const results = [];
let failed = 0;
for (const code of codes) {
  const publicUrl = `${BASE_URL}/certificate/verify/${code}`;
  try {
    const row = await callRpc(code);
    const errs = check(code, row, expected[code]);
    const ok = errs.length === 0;
    if (!ok) failed++;
    results.push({ code, ok, errors: errs, url: publicUrl, row });
    const badge = ok ? "PASS" : "FAIL";
    console.log(
      `[${badge}] ${code}  ${ok ? row.student_name + " / " + row.class_code : errs.join("; ")}`,
    );
  } catch (e) {
    failed++;
    results.push({ code, ok: false, errors: [String(e.message || e)], url: publicUrl });
    console.log(`[FAIL] ${code}  ${e.message || e}`);
  }
}

const outDir = "reports";
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, `verify-qr-${Date.now()}.json`);
fs.writeFileSync(outPath, JSON.stringify({ baseUrl: BASE_URL, results }, null, 2));

console.log(`\nSummary: ${results.length - failed}/${results.length} passed. Report: ${outPath}`);
process.exit(failed === 0 ? 0 : 1);
