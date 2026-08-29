# BE-1.2 — Implementation Notes

## Scope delivered

- Schema: `user_profiles`, `roles`, `permissions`, `role_permissions`, `user_role_assignments` with forced RLS.
- Helpers: `current_application_user_id`, `current_user_role_codes`, `current_user_permission_codes`, `has_permission`, `has_permission_in_tenant`, `has_permission_in_facility`, `has_permission_in_department`, `has_any_permission`, `has_all_permissions` — all `SECURITY DEFINER` with `SET search_path = public`, `EXECUTE` revoked from `PUBLIC` and granted to `authenticated`.
- Seed: 29 permissions across `system`, `organization`, `identity`, `training`, `referral`; 11 system roles with permission mappings.
- TypeScript layer:
  - Domain: `UserProfile`, `Role`, `Permission`, `RoleAssignment`, `CurrentAccessContext`.
  - Registry: `src/domain/policies/permission-codes.ts` — backend-aligned constants.
  - Row/mapper/adapter: `src/data/adapters/supabase/identity-row.ts`, `src/data/mappers/identity.mapper.ts`, `src/data/adapters/supabase/supabase-identity-access.repository.ts`, `src/data/adapters/mock/mock-identity-access.repository.ts`.
  - Service + hooks: `IdentityAccessService`, `useCurrentProfile`, `useCurrentAccessContext`, `useHasPermission`, `useMyRoleAssignments`.
  - Frontend RBAC migration: `usePermissionEvaluator` prefers the backend `CurrentAccessContext` and falls back to the legacy mock only when no backend profile exists (dev/test surface).

## Deviations from spec

- **Migration filename**: The platform migration tool mints UUID filenames (`20260718083230_*`). The manifest grandfathers the file as `exempt`; the SQL body carries the BE-0.4 header and passes body-lint rules. This mirrors BE-1.1.
- **Linter WARN 0028**: The `SECURITY DEFINER` helpers trigger the Supabase linter's "Public Can Execute" WARN. This is intentional (ADR-006): `EXECUTE` is granted only to `authenticated`, and the linter reports the WARN because the function is `security definer`. No action required.

## What is NOT in BE-1.2

- Write paths for roles / assignments (BE-1.3).
- Bootstrap tooling (operator runbook only, `docs/operations/rbac-bootstrap.md`).
- Training / referral schema (later stages).
- Delegated administration UI.

## Runtime verification

- Static gates (lint, typecheck, tests, architecture, DB governance) — PASS.
- Runtime SQL tests (`supabase/tests/sql/020_identity_rbac.sql`) — NOT RUN in sandbox (no `psql`). Runs on operator hosts via `npm run db:verify`.
- Migration applied to the cloud database via the platform migration tool; the DB reports 29 permissions, 11 system roles, 117 role-permission pairs, and 0 assignments (correct — no default admin).

## Follow-up

Ready for BE-1.3 — RLS & Authorization Runtime Hardening.
