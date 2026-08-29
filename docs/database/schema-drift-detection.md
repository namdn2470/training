# Schema Drift Detection

Two modes.

## `npm run db:schema:drift -- --from-files`

Static. Runs without a database.

- Validates every migration file is tracked in `manifest.json`.
- Validates the expected fingerprint (`supabase/tests/expected/schema-fingerprint.json`) parses and normalizes.
- Never modifies expected state.

## `npm run db:schema:drift -- --from-database`

Runtime. Requires `DATABASE_URL` and `psql`.

- Extracts a live fingerprint via `scripts/database/schema-fingerprint.mjs`.
- Normalizes and compares against the expected fingerprint.
- Exits non-zero on drift.
- Reports `NOT RUN — database runtime unavailable` when `DATABASE_URL` is absent or `psql` is missing. Never reports a false PASS.
- Never prints connection secrets.

## Fingerprint contents

Included: schemas, tables, columns (name/type/nullability/default), primary keys, unique constraints, foreign keys with delete behavior, check constraints, indexes, function signatures, triggers, RLS enable/force state, policies, application grants.

Excluded: object OIDs, owners, volatile timestamps, extension internals, environment-specific grants, row data.
