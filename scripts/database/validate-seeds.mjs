#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import { SEED_DIR } from "./_shared.mjs";
import { join } from "node:path";

const errors = [];

function read(p) {
  return existsSync(p) ? readFileSync(p, "utf8") : "";
}

const dev = read(join(SEED_DIR, "development/seed.sql"));
const test = read(join(SEED_DIR, "test/seed.sql"));
const prod = read(join(SEED_DIR, "production/bootstrap.sql"));

if (!dev) errors.push("missing supabase/seed/development/seed.sql");
if (!test) errors.push("missing supabase/seed/test/seed.sql");
if (!prod) errors.push("missing supabase/seed/production/bootstrap.sql");

const PROD_BAD = [
  { re: /CHANGE_ME/i, msg: "CHANGE_ME placeholder present" },
  { re: /\b(admin|demo|test)@[a-z0-9.-]+\.[a-z]{2,}\b/i, msg: "demo/admin email literal" },
  {
    re: /password\s*=\s*['"]?(123456|password|admin|changeme|demo)/i,
    msg: "weak default password",
  },
  {
    re: /\bINSERT\s+INTO\s+(profiles|users|auth\.|user_roles)\b/i,
    msg: "user/profile fixture in production seed",
  },
  { re: /\brandom\(\)/i, msg: "nondeterministic random() in seed" },
  {
    re: /\bTRUNCATE\b|\bDROP\s+TABLE\b|\bDELETE\s+FROM\s+\w+\s*;/i,
    msg: "destructive SQL in production seed",
  },
  { re: /\b(patient|mrn|ssn|dob)\b/i, msg: "sensitive/patient-like data in seed" },
];

for (const rule of PROD_BAD) {
  if (rule.re.test(prod)) errors.push(`production seed: ${rule.msg}`);
}

// Development/test must not silently execute destructive SQL either.
const DEV_BAD = [{ re: /\bTRUNCATE\s+auth\./i, msg: "TRUNCATE on auth schema" }];
for (const rule of DEV_BAD) {
  if (rule.re.test(dev)) errors.push(`development seed: ${rule.msg}`);
  if (rule.re.test(test)) errors.push(`test seed: ${rule.msg}`);
}

if (errors.length) {
  console.error("[seed:validate] FAIL");
  for (const e of errors) console.error("  " + e);
  process.exit(1);
}
console.log("[seed:validate] PASS (development, test, production separated and clean)");
