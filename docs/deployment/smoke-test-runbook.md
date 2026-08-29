# Smoke Test Runbook — BE-0.3

`bash deploy/docker/scripts/smoke-test.sh` runs after `npm run deploy:up` and
`wait-for-services.sh`.

## Checks

1. `GET http://APP_HOST:APP_PORT/healthz` returns 200.
2. `GET http://APP_HOST:APP_PORT/` returns any 2xx (frontend served through proxy).
3. `pg_isready` succeeds inside the `postgres` container.
4. MinIO `/minio/health/live` returns 200 inside the `minio` container.
5. Bucket `MINIO_BUCKET` exists.
6. Host TCP port `POSTGRES_PORT` is NOT listening.
7. Host TCP port 9001 (MinIO console) is NOT listening.
8. `docker compose ps` output printed for operator review.

## Interpretation

- Any FAIL line causes a non-zero exit.
- Smoke test does not validate business logic; there is no schema yet.
- Re-run after every upgrade.

## Machine-readable mode

`grep '^\[smoke\] '` produces stable prefixes:
`[smoke] PASS ...`, `[smoke] FAIL ...`.
