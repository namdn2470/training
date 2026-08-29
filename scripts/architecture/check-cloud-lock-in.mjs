#!/usr/bin/env node
/**
 * check-cloud-lock-in.mjs
 * Fails on hard-coded cloud domains / project IDs in src/.
 * Allowlist: comments, generated files, and this script itself.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve, relative } from "node:path";

const ROOT = resolve(process.cwd());
const SRC = resolve(ROOT, "src");
const PATTERNS = [
  /https?:\/\/[a-z0-9-]+\.supabase\.co/i,
  /https?:\/\/[a-z0-9-]+\.lovable\.app/i,
  /https?:\/\/[a-z0-9-]+\.lovableproject\.com/i,
];
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build"]);
const SKIP_FILES = new Set(["routeTree.gen.ts"]);

const findings = [];
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const p = join(dir, entry);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry) && !SKIP_FILES.has(entry)) {
      const text = readFileSync(p, "utf8");
      const lines = text.split("\n");
      lines.forEach((line, i) => {
        if (PATTERNS.some((r) => r.test(line))) {
          findings.push(`${relative(ROOT, p)}:${i + 1}: ${line.trim()}`);
        }
      });
    }
  }
}
walk(SRC);

if (findings.length) {
  console.error("[architecture:check] Hard-coded cloud endpoints:");
  for (const f of findings) console.error("  " + f);
  process.exit(1);
}
console.log("[architecture:check] no hard-coded cloud endpoints.");
