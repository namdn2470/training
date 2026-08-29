#!/usr/bin/env bash
# Validates deploy/docker/.env against BE-0.3 environment contract.
# Never prints secret VALUES; only variable names.
set -euo pipefail

ENV_FILE="${1:-deploy/docker/.env}"

fail() { echo "[deploy:validate] FAIL: $*" >&2; exit 1; }
warn() { echo "[deploy:validate] WARN: $*" >&2; }
info() { echo "[deploy:validate] $*"; }

[ -f "$ENV_FILE" ] || fail "env file not found at $ENV_FILE (copy from env.example)"

# Load without exporting; parse KEY=VALUE lines only.
declare -A E
while IFS= read -r line || [ -n "$line" ]; do
  case "$line" in ''|\#*) continue ;; esac
  key="${line%%=*}"
  val="${line#*=}"
  # Strip surrounding quotes
  val="${val%\"}"; val="${val#\"}"
  val="${val%\'}"; val="${val#\'}"
  E["$key"]="$val"
done < "$ENV_FILE"

REQUIRED=(
  APP_ENV APP_HOST APP_PORT APP_BASE_URL TZ
  FRONTEND_INTERNAL_PORT
  POSTGRES_HOST POSTGRES_PORT POSTGRES_DB POSTGRES_USER POSTGRES_PASSWORD
  MINIO_ENDPOINT MINIO_ROOT_USER MINIO_ROOT_PASSWORD MINIO_BUCKET STORAGE_PROVIDER
  VITE_APP_ENV VITE_APP_URL VITE_DATA_ADAPTER
)

for k in "${REQUIRED[@]}"; do
  if [ -z "${E[$k]+x}" ] || [ -z "${E[$k]}" ]; then
    fail "missing required variable: $k"
  fi
done

# CHANGE_ME must be replaced.
for k in "${!E[@]}"; do
  if [ "${E[$k]}" = "CHANGE_ME" ]; then
    fail "variable $k still set to CHANGE_ME"
  fi
done

# Password minimum length.
for k in POSTGRES_PASSWORD MINIO_ROOT_PASSWORD; do
  if [ "${#E[$k]}" -lt 12 ]; then
    fail "$k must be at least 12 characters"
  fi
done

# Weak defaults are forbidden.
weak_re='^(postgres|password|admin|minioadmin|root|changeme|change_me)$'
for k in POSTGRES_PASSWORD MINIO_ROOT_PASSWORD POSTGRES_USER MINIO_ROOT_USER; do
  low="$(printf '%s' "${E[$k]}" | tr '[:upper:]' '[:lower:]')"
  if [[ "$low" =~ $weak_re ]]; then
    fail "$k uses a known-weak default value"
  fi
done

# Numeric ports.
is_port() { case "$1" in ''|*[!0-9]*) return 1 ;; esac; [ "$1" -ge 1 ] && [ "$1" -le 65535 ]; }
for k in APP_PORT FRONTEND_INTERNAL_PORT POSTGRES_PORT; do
  is_port "${E[$k]}" || fail "$k is not a valid port number"
done

# URL sanity.
url_re='^https?://[^[:space:]]+$'
for k in APP_BASE_URL VITE_APP_URL MINIO_ENDPOINT; do
  [[ "${E[$k]}" =~ $url_re ]] || fail "$k is not a valid http(s) URL"
done
if [ -n "${E[VITE_SUPABASE_URL]:-}" ]; then
  [[ "${E[VITE_SUPABASE_URL]}" =~ $url_re ]] || fail "VITE_SUPABASE_URL is not a valid http(s) URL"
fi

# Production rules.
if [ "${E[APP_ENV]}" = "production" ]; then
  [ "${E[VITE_APP_ENV]}" = "production" ] || fail "VITE_APP_ENV must be 'production' when APP_ENV=production"
  [ "${E[VITE_DATA_ADAPTER]}" = "supabase" ] || fail "VITE_DATA_ADAPTER=mock is not permitted in production"
  case "${E[APP_BASE_URL]}" in
    *localhost*|*127.0.0.1*) fail "APP_BASE_URL must not be localhost in production" ;;
  esac
  case "${E[VITE_APP_URL]}" in
    *localhost*|*127.0.0.1*) fail "VITE_APP_URL must not be localhost in production" ;;
  esac
fi

# Frontend must not receive a service-role key.
for k in "${!E[@]}"; do
  case "$k" in
    VITE_*SERVICE_ROLE*|VITE_*SECRET*|VITE_*SERVICE_KEY*)
      fail "frontend variable $k is forbidden (service-role / secret leak)"
      ;;
  esac
done

# No hard-coded cloud host in required app URLs.
for k in APP_BASE_URL VITE_APP_URL; do
  case "${E[$k]}" in
    *lovable.app*|*lovable.dev*|*supabase.co*|*supabase.in*)
      warn "$k points at a hosted cloud domain; ensure this is intended for on-prem"
      ;;
  esac
done

info "env validation PASS ($ENV_FILE)"
