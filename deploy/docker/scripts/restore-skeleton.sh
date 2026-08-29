#!/usr/bin/env bash
# BE-0.3 restore skeleton. Requires explicit confirmation. NOT for production.
set -euo pipefail

usage() { echo "usage: $0 <backup-dir> --yes-i-understand-this-is-destructive" >&2; exit 1; }
[ $# -ge 2 ] || usage
DIR="$1"; CONFIRM="$2"
[ "$CONFIRM" = "--yes-i-understand-this-is-destructive" ] || usage
[ -d "$DIR" ] || { echo "[restore] backup directory not found: $DIR" >&2; exit 1; }

ENV_FILE="${ENV_FILE:-deploy/docker/.env}"
# shellcheck disable=SC1090
set -a; . "$ENV_FILE"; set +a

if [ -f "$DIR/SHA256SUMS" ]; then
  ( cd "$DIR" && sha256sum -c SHA256SUMS ) || { echo "[restore] checksum mismatch" >&2; exit 1; }
fi

COMPOSE=(docker compose --env-file "$ENV_FILE" -f deploy/docker/docker-compose.yml)

echo "[restore] restoring PostgreSQL from $DIR/postgres.sql.gz"
gunzip -c "$DIR/postgres.sql.gz" | \
  "${COMPOSE[@]}" exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"

if [ -d "$DIR/minio" ]; then
  echo "[restore] mirroring MinIO from $DIR/minio"
  "${COMPOSE[@]}" run --rm --no-deps -T -v "$PWD/$DIR/minio:/restore" minio-init /bin/sh -c \
    "mc alias set c http://minio:9000 \"$MINIO_ROOT_USER\" \"$MINIO_ROOT_PASSWORD\" >/dev/null && \
     mc mirror --overwrite /restore c/${MINIO_BUCKET}"
fi
echo "[restore] complete."
