#!/usr/bin/env sh
set -eu
: "${POSTGRES_USER:?POSTGRES_USER is required}"
: "${POSTGRES_DB:?POSTGRES_DB is required}"
pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"
