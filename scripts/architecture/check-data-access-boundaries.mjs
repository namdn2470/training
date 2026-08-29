#!/usr/bin/env node
/**
 * check-data-access-boundaries.mjs
 * Fails on direct Supabase data/storage access outside allowlisted directories.
 *
 * Uses the TypeScript AST (not regex) so it catches:
 *   - multi-line chains: `supabase\n  .from("t")`
 *   - comments/whitespace between the identifier and the member call
 *   - aliases: `const c = supabase; c.from(...)` or `const { from } = supabase` (call sites)
 *
 * `supabase.auth.*` is intentionally ignored (auth is bound by ADR-007).
 */
import { readdirSync, readFileSync, statSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve, relative, dirname } from "node:path";
import ts from "typescript";

const ROOT = resolve(process.cwd());
const SRC = resolve(ROOT, "src");
const ALLOWED_DIRS = [
  "src/integrations/supabase",
  "src/integrations/lovable",
  "src/data/adapters/supabase",
  "src/data/client",
  "src/infrastructure/auth",
];
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build"]);
const BANNED_MEMBERS = new Set(["from", "rpc", "storage"]);

const findings = [];

function isAllowed(rel) {
  return ALLOWED_DIRS.some((d) => rel.startsWith(d + "/") || rel === d);
}

function leftmostIdentifier(node) {
  let cur = node;
  // Unwrap chained access to reach the leftmost identifier / call target.
  // e.g. supabase.from("x").select(...) => leftmost is `supabase`
  //      c.from("x") => leftmost is `c`
  //      (await supabase).from(...) => leftmost is `supabase`
  //      getRepositories().identityAdmin => leftmost is `getRepositories` (call — ignored)
  while (cur) {
    if (ts.isPropertyAccessExpression(cur)) {
      cur = cur.expression;
    } else if (ts.isElementAccessExpression(cur)) {
      cur = cur.expression;
    } else if (ts.isParenthesizedExpression(cur)) {
      cur = cur.expression;
    } else if (ts.isNonNullExpression(cur)) {
      cur = cur.expression;
    } else if (ts.isAwaitExpression(cur)) {
      cur = cur.expression;
    } else if (ts.isAsExpression(cur) || ts.isTypeAssertionExpression?.(cur)) {
      cur = cur.expression;
    } else {
      break;
    }
  }
  return cur;
}

function checkFile(rel, text) {
  const kind = rel.endsWith(".tsx") || rel.endsWith(".jsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, kind);
  const aliases = new Set(["supabase"]);
  // Bound-method aliases: `const rpc = supabase.rpc.bind(supabase)` →
  //   boundMethods.set("rpc", "rpc"). Later `rpc(...)` calls are banned.
  const boundMethods = new Map();

  function unwrap(node) {
    while (
      node &&
      (ts.isParenthesizedExpression(node) ||
        ts.isAsExpression(node) ||
        ts.isNonNullExpression(node) ||
        (ts.isTypeAssertionExpression && ts.isTypeAssertionExpression(node)))
    ) {
      node = node.expression;
    }
    return node;
  }

  // Two-pass: collect aliases (`const x = supabase;`, `const x = supabase as ...`)
  // and bound-method aliases (`const r = supabase.rpc.bind(supabase)`).
  function collectAliases(node) {
    if (ts.isVariableDeclaration(node) && node.initializer && ts.isIdentifier(node.name)) {
      const init = unwrap(node.initializer);
      if (ts.isIdentifier(init) && aliases.has(init.text)) {
        aliases.add(node.name.text);
      } else if (
        ts.isCallExpression(init) &&
        ts.isPropertyAccessExpression(init.expression) &&
        init.expression.name.text === "bind"
      ) {
        // shape: <X>.<member>.bind(...)
        const bindTarget = init.expression.expression;
        if (ts.isPropertyAccessExpression(bindTarget) && BANNED_MEMBERS.has(bindTarget.name.text)) {
          const base = leftmostIdentifier(bindTarget.expression);
          if (base && ts.isIdentifier(base) && aliases.has(base.text)) {
            boundMethods.set(node.name.text, bindTarget.name.text);
          }
        }
      }
    }
    ts.forEachChild(node, collectAliases);
  }
  let prevSize = -1;
  while (prevSize !== aliases.size + boundMethods.size) {
    prevSize = aliases.size + boundMethods.size;
    collectAliases(sf);
  }

  function report(node, snippet) {
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    findings.push(`${rel}:${line + 1}: ${snippet}`);
  }

  function visit(node) {
    // supabase.from / .rpc / .storage (or alias)
    if (ts.isPropertyAccessExpression(node) && BANNED_MEMBERS.has(node.name.text)) {
      const base = leftmostIdentifier(node.expression);
      if (base && ts.isIdentifier(base) && aliases.has(base.text)) {
        const raw = node.getText(sf).replace(/\s+/g, " ").slice(0, 160);
        report(node, raw);
      }
    }
    // Bound-method alias call site: `rpc(...)` where rpc = supabase.rpc.bind(...)
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      boundMethods.has(node.expression.text)
    ) {
      const method = boundMethods.get(node.expression.text);
      report(node, `supabase.${method} (bound alias ${node.expression.text})`);
    }
    // createClient(...) call from @supabase/supabase-js
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "createClient"
    ) {
      const raw = node.getText(sf).replace(/\s+/g, " ").slice(0, 160);
      report(node, raw);
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
}

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const p = join(dir, entry);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry)) {
      const rel = relative(ROOT, p);
      if (isAllowed(rel)) continue;
      // Skip test files and type declarations — they don't ship to runtime.
      if (/\.d\.ts$/.test(entry)) continue;
      const text = readFileSync(p, "utf8");
      checkFile(rel, text);
    }
  }
}

walk(SRC);

// Aggregate per-file counts and emit a JSON report — the SINGLE source of truth
// for planning domain refactors (avoids grep-by-alias misses).
const byFile = new Map();
for (const f of findings) {
  const file = f.split(":")[0];
  byFile.set(file, (byFile.get(file) ?? 0) + 1);
}
const report = {
  total: findings.length,
  fileCount: byFile.size,
  byFile: Object.fromEntries([...byFile.entries()].sort((a, b) => b[1] - a[1])),
  findings,
};
const reportPath = resolve(ROOT, "scripts/architecture/reports/data-access-violations.json");
mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, JSON.stringify(report, null, 2));

if (findings.length) {
  console.error("[architecture:check] Direct Supabase data/storage access outside allowed dirs:");
  for (const f of findings) console.error("  " + f);
  console.error(
    `[architecture:check] total violations: ${findings.length} across ${byFile.size} files`,
  );
  console.error(`[architecture:check] report: ${relative(ROOT, reportPath)}`);
  process.exit(1);
}
console.log("[architecture:check] data-access boundary clean.");
