#!/usr/bin/env bash
# BE-0.3 bootstrap. Non-destructive. Never writes secrets, never deletes volumes.
set -euo pipefail

MODE="${1:---validate-only}"
ENV_FILE="deploy/docker/.env"
EXAMPLE="deploy/docker/env.example"

info() { echo "[bootstrap] $*"; }
fail() { echo "[bootstrap] ERROR: $*" >&2; exit 1; }

command -v docker >/dev/null 2>&1 || fail "docker not found on PATH"
docker compose version >/dev/null 2>&1 || fail "docker compose plugin not available"

if [ ! -f "$ENV_FILE" ]; then
  info "creating $ENV_FILE from $EXAMPLE (edit all CHANGE_ME values before continuing)"
  cp "$EXAMPLE" "$ENV_FILE"
fi

bash deploy/docker/scripts/validate-env.sh "$ENV_FILE"

case "$MODE" in
  --validate-only)
    info "validation-only mode complete"
    ;;
  --start)
    info "building and starting stack"
    docker compose --env-file "$ENV_FILE" -f deploy/docker/docker-compose.yml up -d --build
    bash deploy/docker/scripts/wait-for-services.sh
    info "stack started. Next: npm run deploy:smoke"
    ;;
  *)
    fail "unknown mode: $MODE (expected --validate-only or --start)"
    ;;
esac
