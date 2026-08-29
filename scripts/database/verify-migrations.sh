#!/usr/bin/env bash
# Static-first verification. Runtime phases run only if psql + DATABASE_URL exist.
set -euo pipefail

echo "=== static ==="
node scripts/database/migration-lint.mjs
node scripts/database/migration-integrity.mjs
node scripts/database/validate-seeds.mjs
node scripts/database/schema-drift-check.mjs --from-files
node scripts/architecture/check-database-governance.mjs

echo "=== runtime ==="
if [[ -z "${DATABASE_URL:-}" ]] || ! command -v psql >/dev/null 2>&1; then
  echo "runtime: NOT RUN — database runtime unavailable"
  exit 0
fi

t0=$(date +%s)
CONFIRM=REBUILD bash scripts/database/clean-rebuild.sh
t1=$(date +%s)
echo "runtime: first rebuild ${t1}s-${t0}s"

# Determinism: rebuild a second time and compare fingerprints.
FP1=$(node scripts/database/schema-fingerprint.mjs)
CONFIRM=REBUILD bash scripts/database/clean-rebuild.sh
FP2=$(node scripts/database/schema-fingerprint.mjs)
if [[ "$FP1" != "$FP2" ]]; then
  echo "runtime: FAIL — non-deterministic rebuild" >&2; exit 1
fi

node scripts/database/schema-drift-check.mjs --from-database
echo "runtime: PASS"
