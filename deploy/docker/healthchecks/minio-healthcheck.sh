#!/usr/bin/env sh
set -eu
ENDPOINT="${MINIO_ENDPOINT:-http://127.0.0.1:9000}"
curl -fsS "${ENDPOINT%/}/minio/health/live" >/dev/null
