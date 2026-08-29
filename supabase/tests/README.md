# SQL verification tests

Framework-neutral SQL assertions. Executed by `scripts/database/verify-migrations.sh`
when a PostgreSQL runtime is available.

- `sql/` — `.sql` files, each executed with `psql -v ON_ERROR_STOP=1`.
- `fixtures/` — deterministic input fixtures for normalization tests.
- `expected/schema-fingerprint.json` — canonical schema fingerprint.
