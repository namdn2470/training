# Database Rebuild and Recovery

## Clean rebuild (development / test only)

```
export DATABASE_URL=postgres://user:pass@localhost:5432/db
export APP_ENV=development
export CONFIRM=REBUILD
npm run db:rebuild
```

`scripts/database/clean-rebuild.sh`:

- **Refuses** when `APP_ENV=production`.
- Refuses without `CONFIRM=REBUILD`.
- Denies unsafe hosts unless the host is in `DB_HOST_ALLOWLIST` (default: `localhost,127.0.0.1,postgres`).
- Reports `NOT RUN` when `DATABASE_URL` or `psql` is unavailable.
- Never prints passwords.
- Never deletes Docker volumes.
- Applies migrations in filename order, then the test seed, then SQL assertions.

`npm run check` never invokes `db:rebuild`.

## Recovery

1. Restore the most recent verified backup (PITR when available).
2. Re-apply any migrations released after the backup timestamp.
3. Run `npm run db:verify` with `DATABASE_URL` pointing at the recovered instance.
4. Compare fingerprint against `supabase/tests/expected/schema-fingerprint.json`.
5. Ship a forward-fix migration if drift is detected.

## Reference

- `docs/migration/forward-fix-and-rollback.md` — recovery-first philosophy.
- `docs/migration/production-change-control.md` — approval and evidence.
- `docs/database/migration-verification.md` — verification phases.
