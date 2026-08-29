#!/usr/bin/env bash
# Runs the RLS regression SQL suite (supabase/tests/sql/*.sql) against a
# freshly rebuilt database. Intended for CI. Fails on any mismatch.
set -euo pipefail

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "[rls-regression] FAIL — DATABASE_URL not set" >&2
  exit 1
fi
if ! command -v psql >/dev/null 2>&1; then
  echo "[rls-regression] FAIL — psql not available" >&2
  exit 1
fi

export CONFIRM=REBUILD
export APP_ENV="${APP_ENV:-ci}"
export DB_HOST_ALLOWLIST="${DB_HOST_ALLOWLIST:-localhost,127.0.0.1,postgres}"

echo "[rls-regression] rebuilding database and applying migrations + SQL tests"
bash scripts/database/clean-rebuild.sh

echo "[rls-regression] PASS"
