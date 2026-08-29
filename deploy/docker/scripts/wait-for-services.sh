#!/usr/bin/env bash
# Poll `docker compose ps` until required services report healthy or timeout.
set -euo pipefail

TIMEOUT="${TIMEOUT:-180}"
INTERVAL=3
SERVICES=("${@:-reverse-proxy frontend postgres minio}")
COMPOSE=(docker compose --env-file deploy/docker/.env -f deploy/docker/docker-compose.yml)

deadline=$(( $(date +%s) + TIMEOUT ))
while :; do
  all_ok=1
  for svc in ${SERVICES[@]}; do
    state="$("${COMPOSE[@]}" ps --format '{{.Service}}={{.Health}}' | awk -F= -v s="$svc" '$1==s{print $2}')"
    if [ "$state" != "healthy" ] && [ "$state" != "running" ]; then
      all_ok=0
      break
    fi
  done
  if [ "$all_ok" = "1" ]; then
    echo "[deploy:wait] all services healthy"
    exit 0
  fi
  if [ "$(date +%s)" -ge "$deadline" ]; then
    echo "[deploy:wait] timeout waiting for services" >&2
    "${COMPOSE[@]}" ps >&2 || true
    exit 1
  fi
  sleep "$INTERVAL"
done
