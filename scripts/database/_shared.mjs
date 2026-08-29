import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";

export const ROOT = resolve(process.cwd());
export const MIGRATIONS_DIR = resolve(ROOT, "supabase/migrations");
export const MANIFEST_PATH = resolve(MIGRATIONS_DIR, "manifest.json");
export const SEED_DIR = resolve(ROOT, "supabase/seed");
export const EXPECTED_FP = resolve(ROOT, "supabase/tests/expected/schema-fingerprint.json");

export const ALLOWED_SCOPES = new Set([
  "platform",
  "security",
  "identity",
  "tenant",
  "facility",
  "department",
  "reference",
  "training",
  "attendance",
  "certificate",
  "referral",
  "audit",
  "integration",
  "operations",
]);
export const ALLOWED_ACTIONS = new Set([
  "create",
  "alter",
  "drop",
  "rename",
  "backfill",
  "seed",
  "grant",
  "revoke",
  "enable",
  "disable",
  "repair",
]);
export const HIGH_RISK_ACTIONS = new Set(["drop", "disable", "repair"]);

// Filename: 14-digit ts + _ + scope + _ + action + _ + subject.sql
// Grandfathered: 14-digit ts + _ + uuid.sql (exempt in manifest)
export const NAME_RE = /^(\d{14})_([a-z0-9]+)_([a-z0-9]+)_([a-z0-9_]+)\.sql$/;
export const LEGACY_UUID_RE =
  /^(\d{14})_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.sql$/;

export const REQUIRED_HEADER_FIELDS = [
  "Migration",
  "Purpose",
  "Scope",
  "Risk",
  "Backward compatible",
  "Data migration",
  "Requires downtime",
  "Author",
  "Related stage",
  "Verification",
  "Rollback strategy",
];

export function listMigrationFiles() {
  if (!existsSync(MIGRATIONS_DIR)) return [];
  return readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .filter((f) => {
      const p = join(MIGRATIONS_DIR, f);
      return statSync(p).isFile();
    })
    .sort();
}

export function sha256File(path) {
  const buf = readFileSync(path);
  return createHash("sha256").update(buf).digest("hex");
}

export function readManifest() {
  if (!existsSync(MANIFEST_PATH)) return { migrations: [] };
  return JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
}

export function parseHeader(sql) {
  const out = {};
  const lines = sql.split("\n").slice(0, 30);
  for (const l of lines) {
    const m = l.replace(/\r$/, "").match(/^--\s*([A-Za-z][A-Za-z ]+):\s*(.*)$/);
    if (m) out[m[1].trim()] = m[2].trim();
  }
  return out;
}

export function parseSuppressions(sql) {
  const out = [];
  const lines = sql.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/--\s*migration-lint-disable-next-line\s+([A-Z0-9_]+)/);
    if (m) {
      const reason = (lines[i].match(/Reason:\s*(.+)$/) ||
        lines[i + 1]?.match(/--\s*Reason:\s*(.+)$/) ||
        [])[1];
      out.push({ line: i + 1, rule: m[1], reason: reason?.trim() });
    }
  }
  return out;
}

// SQL lint rules. Each returns array of {rule, message, line}.
export const SQL_RULES = [
  {
    id: "DROP_CASCADE",
    re: /\bDROP\b[^;]*\bCASCADE\b/i,
    msg: "DROP ... CASCADE requires explicit high-risk justification",
  },
  { id: "TRUNCATE", re: /\bTRUNCATE\b/i, msg: "TRUNCATE is forbidden in migrations" },
  {
    id: "DELETE_NO_WHERE",
    re: /\bDELETE\s+FROM\s+[a-zA-Z_.\"]+\s*;/i,
    msg: "DELETE without WHERE",
  },
  {
    id: "UPDATE_NO_WHERE",
    re: /\bUPDATE\s+[a-zA-Z_.\"]+\s+SET\s+[^;]*?(?<!WHERE[^;]*);/i,
    msg: "UPDATE without WHERE",
  },
  {
    id: "GRANT_ALL",
    re: /\bGRANT\s+ALL\b[^;]*\bTO\s+(anon|authenticated)\b/i,
    msg: "GRANT ALL to anon/authenticated is forbidden",
  },
  {
    id: "POLICY_USING_TRUE",
    re: /\bUSING\s*\(\s*true\s*\)/i,
    msg: "Policy USING (true) is forbidden",
  },
  {
    id: "POLICY_CHECK_TRUE",
    re: /\bWITH\s+CHECK\s*\(\s*true\s*\)/i,
    msg: "Policy WITH CHECK (true) is forbidden",
  },
  {
    id: "SECDEF_NO_SEARCH_PATH",
    check: (sql) => {
      const findings = [];
      // Split on statement terminators; check each CREATE FUNCTION body.
      const stmts = sql.split(/;\s*$/m);
      for (const stmt of stmts) {
        if (!/CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION/i.test(stmt)) continue;
        if (/SECURITY\s+DEFINER/i.test(stmt) && !/SET\s+search_path\s*=/i.test(stmt)) {
          findings.push({
            rule: "SECDEF_NO_SEARCH_PATH",
            message: "SECURITY DEFINER without SET search_path",
          });
        }
      }
      return findings;
    },
  },
  {
    id: "SERVICE_ROLE_KEY",
    re: /(sb_secret_|SUPABASE_SERVICE_ROLE_KEY\s*=\s*['"][^'"]+['"])/i,
    msg: "Service-role key literal in SQL",
  },
  {
    id: "CLOUD_URL",
    re: /https:\/\/[a-z0-9-]+\.supabase\.co/i,
    msg: "Hard-coded Supabase Cloud URL",
  },
  {
    id: "TIMESTAMP_WITHOUT_TZ",
    re: /\btimestamp\s+without\s+time\s+zone\b/i,
    msg: "Use timestamptz instead of timestamp without time zone",
  },
  {
    id: "TIMESTAMP_BARE",
    re: /\b\w+\s+timestamp\b(?!\s*(with|without))/i,
    msg: "Bare `timestamp` — use timestamptz",
  },
  {
    id: "PLAINTEXT_PASSWORD",
    re: /password\s*=\s*['"][^'"]{1,}['"]/i,
    msg: "Plaintext password in SQL",
  },
  {
    id: "QUOTED_MIXED_CASE_IDENT",
    re: /"[A-Z][A-Za-z0-9_]*"/,
    msg: "Quoted mixed-case identifier",
  },
];

export function lintSqlContent(sql) {
  const findings = [];
  const lines = sql.split("\n");
  const suppressed = new Set();
  // A suppression covers the next non-blank, non-comment line after the marker.
  for (const s of parseSuppressions(sql)) {
    for (let j = s.line; j < lines.length; j++) {
      const t = lines[j].trim();
      if (t === "" || t.startsWith("--")) continue;
      suppressed.add(`${j + 1}:${s.rule}`);
      break;
    }
  }

  for (const r of SQL_RULES) {
    if (r.check) {
      for (const f of r.check(sql)) findings.push({ ...f });
      continue;
    }
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.trim().startsWith("--")) continue;
      if (r.re.test(line)) {
        if (suppressed.has(`${i + 1}:${r.id}`)) continue;
        findings.push({ rule: r.id, message: r.msg, line: i + 1 });
      }
    }
  }
  return findings;
}
