# Troubleshooting — BE-0.3

Symptoms and safe first steps. Never propose deleting volumes as a default fix.

## Container will not start

- `docker compose ... ps` to see exit code.
- `docker compose ... logs <service>` for the failing service.
- Re-run `npm run deploy:validate` — invalid env is the most common cause.

## Port conflict on host

- Another process is bound to `APP_PORT`.
- Change `APP_PORT` in `.env`, run `npm run deploy:up` again.

## PostgreSQL unhealthy

- `docker compose ... exec postgres pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"`.
- Check password matches the running container: PostgreSQL only reads env vars
  on first boot; changing `POSTGRES_PASSWORD` after initialization has no
  effect on the existing volume.

## MinIO unhealthy

- `docker compose ... exec minio curl -fsS http://127.0.0.1:9000/minio/health/live`.
- If `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` changed after first boot, MinIO
  keeps the initial credentials until the data volume is recreated.

## Frontend build failure

- `docker compose ... build frontend` to see full build output.
- Missing or invalid `VITE_*` build args are usually the cause.

## Reverse proxy 502

- Frontend not yet healthy — wait, then re-check.
- `docker compose ... logs reverse-proxy` and `... logs frontend`.

## Invalid env

- `npm run deploy:validate` reports which variable failed and why.
- Fix, re-run — no service restart required until validation passes.

## Permission errors on a volume

- Named volumes are managed by Docker. If bind mounts were introduced later,
  match container UID/GID to the host path owner.

## Disk full

- Check `docker system df`.
- Rotate old backups outside the stack. Do NOT delete named volumes to
  reclaim space.

## DNS / TLS not configured

- BE-0.3 does not terminate TLS. Front with a load balancer or upstream proxy.

## Smoke test fails

- `bash deploy/docker/scripts/smoke-test.sh` prints exactly which check failed.
- Consult `docs/deployment/smoke-test-runbook.md`.

## Logs

```bash
docker compose --env-file deploy/docker/.env -f deploy/docker/docker-compose.yml logs -f <service>
```

## Safe restart

```bash
docker compose --env-file deploy/docker/.env -f deploy/docker/docker-compose.yml restart <service>
```

Full-stack restart:

```bash
npm run deploy:down
npm run deploy:up
```

**Do not** run `down -v` unless you intend to erase all data.
