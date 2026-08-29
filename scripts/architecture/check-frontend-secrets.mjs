#!/usr/bin/env node
/**
 * check-frontend-secrets.mjs
 * Fails if server-only secrets appear in files reachable by the client bundle.
 * Allowlist: files ending with `.server.ts` / `.server.tsx` and this script.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve, relative } from "node:path";

const ROOT = resolve(process.cwd());
const SRC = resolve(ROOT, "src");

const FORBIDDEN = [/SUPABASE_SERVICE_ROLE_KEY/, /service[_-]?role[_-]?key/i];
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build"]);
const SERVER_ONLY = /\.server\.(ts|tsx|js|mjs)$/;
const TEST_FILE = /\.(test|spec)\.(ts|tsx|js|mjs)$/;

const findings = [];
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const p = join(dir, entry);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (
      /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry) &&
      !SERVER_ONLY.test(entry) &&
      !TEST_FILE.test(entry)
    ) {
      const text = readFileSync(p, "utf8");
      const lines = text.split("\n");
      lines.forEach((line, i) => {
        if (FORBIDDEN.some((r) => r.test(line))) {
          findings.push(`${relative(ROOT, p)}:${i + 1}: ${line.trim()}`);
        }
      });
    }
  }
}
walk(SRC);

if (findings.length) {
  console.error("[architecture:check] Service-role / secret reference in client-reachable file:");
  for (const f of findings) console.error("  " + f);
  process.exit(1);
}
console.log("[architecture:check] no service-role leakage.");
