# ADR-006 — RLS as Security Boundary

- **Status:** Accepted
- **Date:** 2026-07-18
- **Stage:** BE-0.1

## Context

Frontend RBAC exists (55 permission codes, `PermissionGuard`, route guards). This protects UX and reduces mistakes but is not a security boundary: any authenticated client can hit PostgREST directly.

## Decision

**Row-Level Security is the authoritative authorization boundary.** Every public table has RLS enabled, at least one policy, and matching `GRANT` statements. Frontend permission checks are defense-in-depth, not enforcement.

## Consequences

- Migrations MUST include `ALTER TABLE … ENABLE ROW LEVEL SECURITY` and policies.
- Policies use `has_role(auth.uid(), 'role')` from a `SECURITY DEFINER` helper.
- Roles live in a separate `user_roles` table (never on profiles).

## Alternatives Considered

- **API-layer authorization only.** Rejected — bypassable when PostgREST is exposed.
- **Application-layer authorization only.** Rejected — bypassable via direct DB access.

## Cloud Impact

Standard Supabase RLS.

## On-Premise Impact

Same PostgreSQL RLS; portable.

## Security Considerations

Tenant-first check, then role/permission. Cross-tenant reference prevention through FK + policy.

## Migration Considerations

BE-1.3 introduces the full RLS runtime.
