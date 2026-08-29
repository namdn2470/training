# Migration Release Checklist

Before flipping `released: true` in `manifest.json`:

- [ ] Filename follows `YYYYMMDDHHMMSS_<scope>_<action>_<subject>.sql`.
- [ ] Header complete (Migration, Purpose, Scope, Risk, Backward compatible, Data migration, Requires downtime, Author, Related stage, Verification, Rollback strategy).
- [ ] `npm run db:migration:lint` passes.
- [ ] `npm run db:migration:integrity` passes.
- [ ] `npm run db:seed:validate` passes.
- [ ] `npm run db:schema:drift -- --from-files` passes.
- [ ] SQL assertion added under `supabase/tests/sql/` if invariants changed.
- [ ] Expected fingerprint updated if schema structure changed.
- [ ] `npm run architecture:check` passes.
- [ ] For HIGH risk: verification query, backup requirement, downtime note, rollback/forward-fix strategy documented; `approver` recorded in the manifest entry.
- [ ] `npm run db:migration:manifest -- --write` executed and diff reviewed.
- [ ] Reviewer sign-off recorded out-of-band.

Only then set `released: true` and merge.
