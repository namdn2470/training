# Local / On-Premise Installation Runbook — BE-0.3

Skeleton runbook for standing up the Hospital Training & Referral Support
Management System on a single Linux host for **trial / evaluation** use.
Not sized for production.

## 1. Prerequisites

- Ubuntu Server 22.04 LTS or 24.04 LTS (or equivalent modern Linux).
- Docker Engine 24+ and Docker Compose plugin.
- Outbound HTTPS access for pulling base images and `npm` dependencies.

Minimum trial sizing (NOT production sizing):

- 4 vCPU
- 8 GB RAM
- 50 GB SSD

## 2. Ports

- Host TCP 8080 (reverse proxy) — configurable via `APP_PORT`.
- No other ports published to the host by default.

## 3. Clone repository

```bash
git clone <repository-url> hospital-training
cd hospital-training
```

## 4. Configure environment

```bash
cp deploy/docker/env.example deploy/docker/.env
# edit deploy/docker/.env: replace every CHANGE_ME with a strong value
```

## 5. Validate environment

```bash
npm run deploy:validate
```

Any `CHANGE_ME`, weak default (`postgres`, `admin`, `minioadmin`, `password`,
etc.), missing variable, invalid port, or invalid URL will abort.

## 6. Validate compose file

```bash
npm run deploy:config
```

## 7. Build and start

```bash
npm run deploy:up
```

Or use the guided bootstrap script:

```bash
bash deploy/docker/scripts/bootstrap.sh --start
```

## 8. Verify health

```bash
docker compose --env-file deploy/docker/.env -f deploy/docker/docker-compose.yml ps
```

Every service must report `healthy` or `running`.

## 9. Smoke test

```bash
npm run deploy:smoke
```

## 10. Logs

```bash
npm run deploy:logs
```

## 11. Stop / restart

```bash
npm run deploy:down       # stop, keep volumes
docker compose --env-file deploy/docker/.env -f deploy/docker/docker-compose.yml restart <service>
```

## 12. Backup

```bash
bash deploy/docker/scripts/backup-skeleton.sh
```

See [`deploy/backup/README.md`](../../deploy/backup/README.md).

## 13. Common failure cases

See [`docs/operations/troubleshooting.md`](../operations/troubleshooting.md).

## 14. Destructive commands — DO NOT run casually

- `docker compose ... down -v` — deletes `postgres-data` and `minio-data`.
- `docker volume rm ...` — deletes named volumes.
- `restore-skeleton.sh` — overwrites the running database and bucket.

Back up first, always.

## 15. TLS

TLS termination is not configured in BE-0.3. Front the reverse proxy with a
TLS-terminating load balancer or reverse proxy before exposing the service
outside a trusted network.
