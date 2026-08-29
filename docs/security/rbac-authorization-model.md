# RBAC Authorization Model

BE-1.2 authorization is a five-step composition. Every step must succeed; any failure defaults to deny.

```
auth.users.id  →  user_profiles.id  →  user_role_assignments  →  roles  →  role_permissions  →  permissions
```

## The five checks

1. **Profile is ACTIVE.** `user_profiles.status = 'ACTIVE'` — suspended/inactive fails closed.
2. **Organization membership is valid.** For tenant/facility/department scopes the caller must have an active `organization_memberships` row in the tenant.
3. **Assignment is valid.** `user_role_assignments.status = 'ACTIVE'` and the current time falls inside `[valid_from, valid_to]` (either bound optional).
4. **Role is ACTIVE.** `roles.status = 'ACTIVE'`.
5. **Permission is ACTIVE.** `permissions.status = 'ACTIVE'` and the code matches the resource guard.

The `has_permission(code)` helper composes all five in a single query and returns `boolean`. `has_permission_in_tenant`, `has_permission_in_facility`, and `has_permission_in_department` add scope-aware WHERE clauses (see `permission-scope-resolution.md`).

## Trust boundary

- **Trusted inputs**: `auth.uid()` (validated by Supabase Auth).
- **Untrusted inputs**: any client-provided `user_id`, `role_code`, `tenant_id`, `facility_id`, `department_id`. The database never reads authorization signals from a request body.

## System roles (seed catalog)

`SYSTEM_ADMIN`, `TENANT_ADMIN`, `FACILITY_ADMIN`, `DEPARTMENT_MANAGER`, `TRAINING_MANAGER`, `TRAINING_COORDINATOR`, `INSTRUCTOR`, `LEARNER`, `REFERRAL_MANAGER`, `REPORT_VIEWER`, `AUDITOR`. See the seed block of the BE-1.2 migration for exact permission mappings.

## Non-goals for BE-1.2

- Delegated administration UI.
- Runtime permission editor.
- Invitation / bootstrap workflow.
- Wildcard permissions (explicitly forbidden by check constraint).
