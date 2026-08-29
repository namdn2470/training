# BE-1.1 — Implementation Notes

## What shipped

- Four tables (`tenants`, `facilities`, `departments`, `organization_memberships`) with composite FKs and forced RLS.
- Seven session-derived helpers registered under `search_path = public`.
- Tree-enforcement trigger with cycle detection and depth cap.
- Domain / DTO / mapper / repository contract / mock + Supabase adapter / service / query keys / hooks / read-only UI panel.
- SQL invariant tests in `supabase/tests/sql/010_organization.sql`.
- TypeScript tests for the mock adapter, the mappers, and the tree/membership helpers.
- Docs: schema, multi-tenant context, RLS patterns, tenant-isolation threat model, onboarding runbook.

## Deviations from spec

- **Filename**: the platform's hosted database only accepts migrations created through its migration tool, which mints `YYYYMMDDHHMMSS_<uuid>.sql`. The BE-0.4 naming rule is preserved for all future locally-authored migrations; BE-1.1's migration is grandfathered as `exempt` in `supabase/migrations/manifest.json` with the reason recorded. The SQL body still carries the full BE-0.4 header comment, and all BE-0.4 lint rules were run against it (`npm run db:migration:lint` PASS).
- **UI slice**: BE-1.1 exposes `OrganizationOverviewPanel` in `src/features/organization/`. It is wired to the reference data layer but not yet mounted into a route — no navigation entry or permission code was added, keeping BE-1.1's read-only contract intact. A later stage that introduces `ORGANIZATION_VIEW` permission can mount the panel behind a `PermissionGuard` without any change to the data layer.

## Verification

- `npm run db:verify` — static gates PASS; runtime NOT RUN (no `DATABASE_URL` / `psql` in the sandbox).
- `npm run architecture:check` — PASS.
- `npm run test` — all TS suites PASS.

## Follow-up work reserved for later stages

- BE-1.2: tenant/facility/department **write** paths + role-permission mappings.
- BE-1.3: Directory sync of `profiles ↔ auth.users` and per-tenant display names.
- BE-1.4: Row-level audit of organization mutations.
- BE-2.x: mount `OrganizationOverviewPanel` behind an admin permission.
