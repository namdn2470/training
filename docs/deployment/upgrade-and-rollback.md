# Upgrade & Rollback — BE-0.3 Skeleton

Skeleton procedure. Adapt to customer change-management requirements.

## Upgrade

1. **Backup first.** `bash deploy/docker/scripts/backup-skeleton.sh`.
2. Pull the approved application version (tagged git ref or image digest).
3. Validate env: `npm run deploy:validate`.
4. Validate compose: `npm run deploy:config`.
5. Build new frontend image: `docker compose ... build frontend`.
6. Apply database migrations (BE-0.4+ only — no migrations run in BE-0.3).
7. Roll the frontend service:
   `docker compose ... up -d --no-deps --build frontend`.
8. Wait for healthy: `bash deploy/docker/scripts/wait-for-services.sh`.
9. Smoke test: `npm run deploy:smoke`.

## Rollback

1. Stop the frontend: `docker compose ... stop frontend`.
2. Re-tag / re-build the previous known-good frontend image.
3. Start: `docker compose ... up -d frontend`.
4. Smoke test.

## Database rollback

- Database rollback is **not** automatic.
- Assume migrations are immutable and forward-only (BE-0.4 policy).
- Restore from backup is the last-resort rollback:
  `bash deploy/docker/scripts/restore-skeleton.sh <backup-dir> --yes-i-understand-this-is-destructive`.
- Any restore drops data written after the backup timestamp.

## Version tagging

- Application images: pin to git tag or image digest. `latest` is forbidden.
- Third-party images (`postgres`, `nginx`, `minio`, `minio/mc`, `node`) are
  pinned in `docker-compose.yml` and the Dockerfile. Upgrade major versions
  only after review and a full backup + restore drill.
