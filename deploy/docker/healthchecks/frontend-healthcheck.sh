#!/usr/bin/env sh
# Reference frontend healthcheck. The container itself uses HEALTHCHECK in the Dockerfile.
set -eu
PORT="${PORT:-3000}"
wget -qO- "http://127.0.0.1:${PORT}/" >/dev/null 2>&1
