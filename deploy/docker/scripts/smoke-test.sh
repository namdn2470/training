#!/usr/bin/env bash
# BE-0.3 smoke test. Verifies the running stack. Requires Docker daemon.
set -euo pipefail

ENV_FILE="${ENV_FILE:-deploy/docker/.env}"
[ -f "$ENV_FILE" ] || { echo "[smoke] env file not found: $ENV_FILE" >&2; exit 1; }
# shellcheck disable=SC1090
set -a; . "$ENV_FILE"; set +a

COMPOSE=(docker compose --env-file "$ENV_FILE" -f deploy/docker/docker-compose.yml)
FAIL=0
pass() { echo "[smoke] PASS $*"; }
fail() { echo "[smoke] FAIL $*" >&2; FAIL=1; }

# 1. Reverse proxy /healthz
if curl -fsS "http://${APP_HOST:-localhost}:${APP_PORT:-8080}/healthz" >/dev/null; then
  pass "reverse-proxy /healthz"
else
  fail "reverse-proxy /healthz"
fi

# 2. Frontend root via proxy
if curl -fsS -o /dev/null "http://${APP_HOST:-localhost}:${APP_PORT:-8080}/"; then
  pass "frontend / via proxy"
else
  fail "frontend / via proxy"
fi

# 3. Postgres healthy
if "${COMPOSE[@]}" exec -T postgres pg_isready -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" >/dev/null 2>&1; then
  pass "postgres pg_isready"
else
  fail "postgres pg_isready"
fi

# 4. MinIO live
if "${COMPOSE[@]}" exec -T minio curl -fsS http://127.0.0.1:9000/minio/health/live >/dev/null 2>&1; then
  pass "minio /minio/health/live"
else
  fail "minio /minio/health/live"
fi

# 5. Bucket exists (via a throwaway mc alias in the running init image? use exec on minio via curl HEAD)
if "${COMPOSE[@]}" run --rm --no-deps -T minio-init /bin/sh -c \
     "mc alias set c http://minio:9000 \"$MINIO_ROOT_USER\" \"$MINIO_ROOT_PASSWORD\" >/dev/null && mc ls c/${MINIO_BUCKET} >/dev/null" 2>/dev/null; then
  pass "minio bucket ${MINIO_BUCKET} exists"
else
  fail "minio bucket ${MINIO_BUCKET} exists"
fi

# 6. Postgres NOT published to host
if ss -ltn 2>/dev/null | grep -q ":${POSTGRES_PORT:-5432} "; then
  fail "postgres port ${POSTGRES_PORT:-5432} is exposed on host"
else
  pass "postgres port not exposed on host"
fi

# 7. MinIO admin NOT published to host
if ss -ltn 2>/dev/null | grep -q ":9001 "; then
  fail "minio console port 9001 exposed on host"
else
  pass "minio console not exposed on host"
fi

# 8. Container status
"${COMPOSE[@]}" ps

if [ "$FAIL" -ne 0 ]; then
  echo "[smoke] one or more checks failed" >&2
  exit 1
fi
echo "[smoke] all checks passed"
