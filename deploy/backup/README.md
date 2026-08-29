# Backup — BE-0.3 Skeleton

This directory documents the backup skeleton shipped with BE-0.3. It is NOT a
production backup scheduler.

## Included

- `deploy/docker/scripts/backup-skeleton.sh` — timestamped `pg_dump` +
  `mc mirror` of the MinIO bucket. Writes to `./backups/<ISO-timestamp>/` with
  `SHA256SUMS` checksums.
- `deploy/docker/scripts/restore-skeleton.sh` — restores from a backup directory
  after explicit confirmation.
- `retention-policy.example.md` — sample retention outline.

## Warnings

- Backups are unencrypted by default. Encrypt at rest before shipping off-host.
- Restore is destructive — it overwrites the current database and bucket
  contents. Test in a staging environment before running against production.
- Restore is NOT production-verified. Run a full restore drill before relying
  on this skeleton.

## Next stage

Production backup automation (scheduler, retention enforcement, off-host
replication, encryption, disaster-recovery drills) is out of scope for BE-0.3.
