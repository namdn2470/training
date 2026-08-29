# Migration Authoring Runbook

1. **Pick a scope and action** from the allowlist (`docs/database/naming-conventions.md`).
2. **Copy a template** from `supabase/migrations/templates/`:
   - `schema-change.sql.template` — additive DDL.
   - `security-policy.sql.template` — RLS/grant changes.
   - `data-backfill.sql.template` — data migrations.
3. **Name the file** `YYYYMMDDHHMMSS_<scope>_<action>_<subject>.sql`. Use `date -u +%Y%m%d%H%M%S`.
4. **Fill the header** — every field is mandatory. Risk `HIGH` for `drop`/`disable`/`repair` or destructive changes.
5. **Write SQL**:
   - Wrap in `BEGIN; ... COMMIT;` unless documented otherwise.
   - Every `CREATE TABLE public.*` ships GRANTs and RLS in the same migration.
   - Use `timestamptz`, `uuid` primary keys, foreign keys with explicit delete behavior.
   - No `DROP ... CASCADE`, `TRUNCATE`, `GRANT ALL`, `USING (true)`, or `WITH CHECK (true)`.
   - Every function declares `SECURITY INVOKER` or `SECURITY DEFINER`; definer functions set `search_path`.
6. **Add SQL tests** in `supabase/tests/sql/` (row-count, policy behavior, invariant assertions).
7. **Update the expected fingerprint** if schema structure changed.
8. **Run**:

   ```
   npm run db:migration:manifest -- --write
   npm run db:migration:lint
   npm run db:migration:integrity
   npm run db:schema:drift -- --from-files
   ```

9. **Suppression** (rare): only `-- migration-lint-disable-next-line RULE_ID` with a mandatory `-- Reason:`. Blanket suppression is forbidden.
10. **Never edit or delete released migrations.** Ship a forward-fix migration instead.
