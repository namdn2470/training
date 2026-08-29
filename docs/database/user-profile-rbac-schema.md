# BE-1.2 — User Profile & RBAC Schema

BE-1.2 introduces the application identity layer and the role-based access-control catalog. Everything downstream (training, referral, audit) reads from these tables.

## Tables

| Table                          | Purpose                                                                 | Isolation surface                                                                                                    |
| ------------------------------ | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `public.user_profiles`         | Application user identity mapped to `auth.users.id`.                    | Unique `auth_user_id`; partial-unique `email_normalized`, `employee_code`.                                           |
| `public.permissions`           | Global permission catalog (immutable codes).                            | Unique `code`; no wildcards; check constraint rejects `*`.                                                           |
| `public.roles`                 | Role catalog — system and tenant-scoped.                                | Unique system role `code`; unique `(tenant_id, code)` for tenant roles; system roles must have `tenant_id IS NULL`.  |
| `public.role_permissions`      | Role ↔ permission mapping.                                              | Unique `(role_id, permission_id)`.                                                                                   |
| `public.user_role_assignments` | Scope-aware role assignments (tenant / facility / department / global). | Composite FKs to facilities/departments enforce tenant consistency; scope-shape check rejects malformed assignments. |

## Key invariants (enforced by the database, not the application)

- A tenant role assignment cannot cross tenants — the assignment's `facility_id` and `department_id` are validated by composite FK against `(tenant_id, id)` and `(tenant_id, facility_id, id)`.
- `user_role_assignments_enforce_scope` trigger rejects assignments whose `scope_type` doesn't match the role's `scope_type` AND rejects non-system roles used across tenants.
- No user can hold two ACTIVE assignments with the same `(user_id, role_id, tenant, facility, department)` tuple (partial unique index scoped to `status = 'ACTIVE'`).
- System roles (`is_system = true`) must have `tenant_id IS NULL`.
- Permission codes are lowercase dotted (`^[a-z][a-z0-9_.-]+$`) and never contain wildcards.
- `valid_to >= valid_from` when both are set.

## Enums

`user_profile_status`, `role_type`, `permission_scope`, `role_status`, `permission_risk`, `permission_status`, `assignment_status`.

## Timestamps

All five tables (`role_permissions` excepted) carry `created_at`, `updated_at`, `created_by`, `updated_by`, and `row_version`. `updated_at` is refreshed via the shared `public.update_updated_at_column()` trigger.

## Grants

- `authenticated`: `SELECT` only on all five tables — writes are performed by `service_role` via server code (BE-1.3 will expose scoped write helpers).
- `service_role`: `ALL` on every table.
- `anon`: no grants — every RBAC read requires an authenticated session.

## Related docs

- `docs/security/rbac-authorization-model.md` — the authorization model.
- `docs/security/permission-scope-resolution.md` — how scopes are resolved.
- `docs/security/frontend-backend-authorization-boundary.md` — where trust lives.
- `docs/architecture/current-access-context.md` — the client-safe access-context shape.
- `docs/testing/rbac-isolation-verification.md` — SQL tests that pin the invariants.
- `docs/operations/rbac-bootstrap.md` — how operators seed the first tenant admin.
