# Docker Deployment — BE-0.3 Skeleton

Portable, container-based deployment skeleton for local / on-premise trial
installations. **Not production-ready** — see
[`docs/deployment/deployment-limitations.md`](../../docs/deployment/deployment-limitations.md).

## Files

- `Dockerfile.frontend` — multi-stage frontend image (Node 20 LTS, non-root runtime).
- `docker-compose.yml` — reverse proxy + frontend + PostgreSQL + MinIO + minio-init.
- `docker-compose.override.example.yml` — optional dev overrides (host port exposure).
- `env.example` — environment contract. Copy to `.env`.
- `healthchecks/` — reference healthcheck scripts.
- `scripts/` — bootstrap, validation, wait, smoke test, backup/restore skeleton.

## Quick start

```bash
cp deploy/docker/env.example deploy/docker/.env
# edit .env, replace every CHANGE_ME value
npm run deploy:validate
npm run deploy:config
npm run deploy:up
npm run deploy:smoke
```

Full runbook: [`docs/deployment/local-onprem-installation.md`](../../docs/deployment/local-onprem-installation.md).

## Networks

- `edge` — reverse proxy + frontend. Only the reverse proxy publishes ports.
- `backend` — PostgreSQL + MinIO. Not published to the host by default.

## Persistent volumes

- `postgres-data` — PostgreSQL data directory.
- `minio-data` — MinIO object data.

`docker compose down -v` is destructive: it removes both volumes. Always back up
before running it.

## Image pinning

All service images are pinned to specific tags. `latest` is forbidden.

## Reference example

The pre-BE-0.3 `docker-compose.example.yml` is retained for architectural
reference only. The runtime file is `docker-compose.yml`.
