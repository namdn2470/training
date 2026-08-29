# Migration Governance (BE-0.4)

PostgreSQL is the system of record (ADR-002). Every schema change ships as an immutable, numbered SQL migration in `supabase/migrations/` (ADR-009).

## Invariants

- **Immutable**: once a migration has `released: true` in `manifest.json`, its filename and SHA-256 cannot change. Fixes ship as new forward-fix migrations.
- **Reproducible**: a fresh database is rebuilt deterministically from `supabase/migrations/` alone.
- **Portable**: identical SQL applies to Cloud (Supabase) and On-Premise PostgreSQL 15+.
- **Detectable drift**: `manifest.json` tracks every migration; `migration-integrity.mjs` fails on modification, deletion, rename, missing entry, or untracked file.

## Manifest schema

```
{
  "filename": "YYYYMMDDHHMMSS_scope_action_subject.sql",
  "sha256": "...",
  "stage": "BE-x.y",
  "risk": "LOW|MEDIUM|HIGH",
  "released": true|false,
  "exempt": true    // optional, pre-BE-0.4 grandfathered migrations only
}
```

## Commands

| Command                                      | Purpose                                                               |
| -------------------------------------------- | --------------------------------------------------------------------- |
| `npm run db:migration:lint`                  | Filename + header + SQL rule enforcement                              |
| `npm run db:migration:manifest`              | Explicit manifest regeneration (`--write`) or drift check (`--check`) |
| `npm run db:migration:integrity`             | Checksum + presence + duplicate checks                                |
| `npm run db:seed:validate`                   | Production seed safety rules                                          |
| `npm run db:schema:drift -- --from-files`    | Static drift check                                                    |
| `npm run db:schema:drift -- --from-database` | Runtime drift check (requires `DATABASE_URL` + psql)                  |
| `npm run db:verify`                          | Full harness (static + runtime when available)                        |
| `npm run db:rebuild`                         | Destructive rebuild (dev/test only, requires `CONFIRM=REBUILD`)       |

Non-destructive checks are wired into `npm run architecture:check`. Destructive commands are never invoked by `npm run check`.

## Grandfathered migrations

Two pre-BE-0.4 migrations (`20260717104140_*`, `20260717104203_*`) are marked `released: true` and `exempt: true`. The BE-0.4 lint rules skip header/naming checks for exempt entries. New migrations MUST NOT set `exempt`.
