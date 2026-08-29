#!/usr/bin/env bash
# Destructive: drops and recreates the target database, applies migrations and test seed.
# Refuses production. Requires explicit confirmation. Never runs in npm run check.
set -euo pipefail

APP_ENV="${APP_ENV:-development}"
CONFIRM="${CONFIRM:-}"
DB_URL="${DATABASE_URL:-}"

if [[ "$APP_ENV" == "production" ]]; then
  echo "[clean-rebuild] REFUSED — APP_ENV=production" >&2; exit 2
fi
if [[ "$CONFIRM" != "REBUILD" ]]; then
  echo "[clean-rebuild] REFUSED — set CONFIRM=REBUILD to proceed" >&2; exit 2
fi
if [[ -z "$DB_URL" ]]; then
  echo "[clean-rebuild] NOT RUN — DATABASE_URL not set"; exit 0
fi
if ! command -v psql >/dev/null 2>&1; then
  echo "[clean-rebuild] NOT RUN — psql not available"; exit 0
fi

# Deny unsafe hosts unless allowlisted.
HOST_ALLOWLIST="${DB_HOST_ALLOWLIST:-localhost,127.0.0.1,postgres}"
HOST=$(printf '%s' "$DB_URL" | sed -E 's|.*://[^@]*@([^:/]+).*|\1|')
if ! echo ",$HOST_ALLOWLIST," | grep -q ",$HOST,"; then
  echo "[clean-rebuild] REFUSED — host '$HOST' not in DB_HOST_ALLOWLIST" >&2; exit 2
fi

echo "[clean-rebuild] target host: $HOST (secrets redacted)"
psql "$DB_URL" -v ON_ERROR_STOP=1 -c "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;"

for f in supabase/migrations/*.sql; do
  echo "[clean-rebuild] apply $(basename "$f")"
  psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$f"
done

if [[ -f supabase/seed/test/seed.sql ]]; then
  psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/seed/test/seed.sql
fi

for f in supabase/tests/sql/*.sql; do
  [[ -e "$f" ]] || continue
  psql "$DB_URL" -v ON_ERROR_STOP=1 -f "$f"
done

echo "[clean-rebuild] DONE"
