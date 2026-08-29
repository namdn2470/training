# Migrations

Immutable, forward-only SQL migrations. PostgreSQL is the system of record (ADR-002) and every schema change ships as a numbered SQL file here (ADR-009).

## Naming

`YYYYMMDDHHMMSS_<scope>_<action>_<subject>.sql` — lowercase snake_case, 14-digit UTC timestamp, no spaces or special characters. See `../../docs/database/naming-conventions.md`.

## Header

Every new migration MUST begin with the BE-0.4 header block. See `templates/schema-change.sql.template`.

## Governance

- `manifest.json` tracks each migration with SHA-256, risk, and released status.
- Released migrations are immutable. Fixes ship as new forward-fix migrations.
- Two pre-BE-0.4 migrations are grandfathered via `exempt: true`.

Commands:

    npm run db:migration:lint
    npm run db:migration:manifest       # regenerate manifest (explicit only)
    npm run db:migration:integrity
    npm run db:seed:validate
    npm run db:schema:drift -- --from-files
