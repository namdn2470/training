# Migration Verification

`scripts/database/verify-migrations.sh` runs two phases.

## Static (always)

1. `migration-lint.mjs` — filenames, headers, SQL rules.
2. `migration-integrity.mjs` — checksums, duplicate timestamps, untracked/deleted files.
3. `validate-seeds.mjs` — dev/test/prod seed separation and safety.
4. `schema-drift-check.mjs --from-files` — manifest + fingerprint parseability.
5. `check-database-governance.mjs` — required paths, no stray migrations, no secrets.

## Runtime (only when `DATABASE_URL` and `psql` exist)

1. Clean-rebuild the target database from migrations in order.
2. Apply the test seed.
3. Run every `supabase/tests/sql/*.sql` assertion.
4. Generate the live fingerprint.
5. Rebuild a second time and compare fingerprints to prove determinism.
6. Compare live fingerprint against `supabase/tests/expected/schema-fingerprint.json`.

If any runtime dependency is missing, the runtime phase reports
`NOT RUN — database runtime unavailable` and the overall BE-0.4 verdict is
**CONDITIONAL PASS**, not full PASS. A false PASS is never emitted.
