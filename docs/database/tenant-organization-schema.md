# BE-1.1 — Tenant / Organization Schema

BE-1.1 introduces the multi-tenant organizational backbone that all later modules (training, referral, reference, audit) depend on.

## Tables

| Table                             | Purpose                                                                         | Composite key surface                                                           |
| --------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `public.tenants`                  | Top-level organizational boundary. One row per hospital / health-system tenant. | `(id)`; unique `(code)`                                                         |
| `public.facilities`               | Physical or logical site inside a tenant.                                       | `(id)`; unique `(tenant_id, code)`, `(tenant_id, id)`                           |
| `public.departments`              | Adjacency-tree department hierarchy inside a facility.                          | `(id)`; unique `(tenant_id, facility_id, code)`, `(tenant_id, facility_id, id)` |
| `public.organization_memberships` | Link an authenticated user to a tenant (and optionally facility/department).    | `(id)`; partial-unique `(tenant_id, user_id) where is_primary`                  |

## Isolation invariants (enforced by the database, not the application)

- A department cannot reference a facility that belongs to a different tenant — the FK is composite: `(tenant_id, facility_id)` → `facilities (tenant_id, id)`.
- A department's parent must live in the same `(tenant_id, facility_id)` — the parent FK is composite as well.
- An `organization_memberships` row cannot point at a facility or department in a different tenant — composite FKs to both.
- A user can only be primary in at most one membership per tenant (partial unique index).
- Department depth is bounded (`0..10`) and cycles are rejected by the `departments_enforce_tree` trigger.

## Enums

`tenant_status`, `facility_status`, `facility_type`, `department_status`, `department_type`, `membership_status`, `membership_type`.

## Timestamps and versioning

Every row carries `created_at`, `updated_at`, `created_by`, `updated_by`, and `row_version` (bigint, default 1). `updated_at` is refreshed by `public.update_updated_at_column()` on every `UPDATE`.

## Grants (all in the creating migration)

- `authenticated`: `SELECT` on all four tables; write paths are deferred to later stages.
- `service_role`: `ALL` on all four tables for privileged server code.
- `anon`: no grants — no policy allows anonymous access.

## Related documentation

- `docs/architecture/multi-tenant-context.md` — how the session derives its tenant/facility/department context.
- `docs/architecture/rls-organization-patterns.md` — canonical RLS patterns downstream tables reuse.
- `docs/security/tenant-isolation.md` — the isolation threat model and the defenses.
- `docs/operations/organization-onboarding.md` — the operator runbook.
