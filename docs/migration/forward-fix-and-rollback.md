# Forward-Fix and Rollback

## Principles

- Released migrations are **never** edited, renamed, or deleted.
- Prefer **forward-fix** migrations over downgrade scripts.
- Database downgrade is not assumed safe. Data-migration rollback is often impossible.
- Backup restore is the **final** recovery path.
- Application rollback must remain **schema-compatible** with the last N released migrations (compatibility window).

## Expand-and-contract for breaking changes

1. **Expand** — add the new column/table alongside the old one.
2. **Migrate** — backfill and dual-write from the application.
3. **Contract** — remove the old column in a later HIGH-risk migration once no client depends on it.

## Compatibility window

The application must run against at least the current and previous released schema. This lets us roll back the app without rolling back the DB.

## Forward-fix workflow

1. Identify the defect in a released migration.
2. Author a new migration (`YYYYMMDDHHMMSS_<scope>_repair_<subject>.sql`, Risk: HIGH) that corrects the state idempotently.
3. Include a verification query in the header.
4. Update `supabase/tests/sql/` and the expected fingerprint.
5. Ship.
