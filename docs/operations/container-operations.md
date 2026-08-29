# Container Operations — BE-0.3

Everyday operator commands. All commands assume repo root as CWD.

```bash
# Start / stop / restart
npm run deploy:up
npm run deploy:down
docker compose --env-file deploy/docker/.env -f deploy/docker/docker-compose.yml restart <service>

# Status and logs
docker compose --env-file deploy/docker/.env -f deploy/docker/docker-compose.yml ps
npm run deploy:logs
docker compose --env-file deploy/docker/.env -f deploy/docker/docker-compose.yml logs -f <service>

# Shell into a service
docker compose --env-file deploy/docker/.env -f deploy/docker/docker-compose.yml exec <service> sh

# Validate before change
npm run deploy:validate
npm run deploy:config

# Smoke test after change
npm run deploy:smoke

# Backup / restore skeleton
bash deploy/docker/scripts/backup-skeleton.sh
bash deploy/docker/scripts/restore-skeleton.sh ./backups/<timestamp> --yes-i-understand-this-is-destructive
```

## Volume safety

`docker compose ... down -v` deletes `postgres-data` and `minio-data`.
Never run it as part of a routine restart. Always back up first.

## Timezone

`TZ` in `.env` propagates to every service. Change requires container recreate.
