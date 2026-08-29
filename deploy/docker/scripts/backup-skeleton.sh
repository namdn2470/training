#!/usr/bin/env bash
# BE-0.3 backup skeleton. NOT a production backup scheduler.
# Creates a timestamped pg_dump and a mc mirror of the MinIO bucket.
set -euo pipefail

ENV_FILE="${ENV_FILE:-deploy/docker/.env}"
[ -f "$ENV_FILE" ] || { echo "[backup] env file not found: $ENV_FILE" >&2; exit 1; }
# shellcheck disable=SC1090
set -a; . "$ENV_FILE"; set +a

TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_DIR="${BACKUP_DIR:-./backups}/$TS"
mkdir -p "$OUT_DIR"

COMPOSE=(docker compose --env-file "$ENV_FILE" -f deploy/docker/docker-compose.yml)

echo "[backup] pg_dump -> $OUT_DIR/postgres.sql.gz"
"${COMPOSE[@]}" exec -T postgres \
  sh -c "pg_dump -U \"$POSTGRES_USER\" -d \"$POSTGRES_DB\" --no-owner --format=plain" \
  | gzip -9 > "$OUT_DIR/postgres.sql.gz"

echo "[backup] minio mirror -> $OUT_DIR/minio/"
"${COMPOSE[@]}" run --rm --no-deps -T -v "$PWD/$OUT_DIR:/backup" minio-init /bin/sh -c \
  "mc alias set c http://minio:9000 \"$MINIO_ROOT_USER\" \"$MINIO_ROOT_PASSWORD\" >/dev/null && \
   mc mirror --overwrite=false --quiet c/${MINIO_BUCKET} /backup/minio"

# Checksums
( cd "$OUT_DIR" && find . -type f ! -name SHA256SUMS -print0 | xargs -0 sha256sum > SHA256SUMS )
echo "[backup] complete: $OUT_DIR"
echo "[backup] NOTE: encrypt at rest before shipping off-host. Skeleton only."
