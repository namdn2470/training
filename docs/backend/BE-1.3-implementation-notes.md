# BE-1.3 — RLS & Authorization Runtime Hardening — Implementation Notes

Stage: BE-1.3
Status: Implemented (static). Runtime SQL invariants under `supabase/tests/sql/030_authorization_hardening.sql`.
Migration: `supabase/migrations/20260718101209_a7946943-04ff-46a0-9d74-bc19690a8b57.sql`
SHA-256: `5a92cc0508a2cad43b60ef43e6b00b1b2267730d183ee890d2af35f083f529d7`

## What changed

### 1. Deterministic authorization model version

- `public.authorization_model_version() → integer` returns `1`. IMMUTABLE, `SET search_path = public`, EXECUTE granted to `authenticated`.
- Every read model surface (see `get_current_access_context`) stamps
  `authorizationModelVersion` so clients can detect breaking semantics.

### 2. Role grant ceilings (`public.role_grant_rules`)

Immutable-by-policy registry that answers: _"which role can grant which role at
which max scope?"_. Seeded with least-privilege ceilings:

| Grantor              | Grantables                                                                                                                                                       | Max scope                   | Tenant-bounded |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------- |
| `SYSTEM_ADMIN`       | every system role                                                                                                                                                | matches role scope          | no             |
| `TENANT_ADMIN`       | `TENANT_ADMIN`, `FACILITY_ADMIN`, `DEPARTMENT_MANAGER`, `TRAINING_MANAGER`, `TRAINING_COORDINATOR`, `INSTRUCTOR`, `LEARNER`, `REFERRAL_MANAGER`, `REPORT_VIEWER` | matches role scope          | yes            |
| `FACILITY_ADMIN`     | `TRAINING_COORDINATOR`, `INSTRUCTOR`, `DEPARTMENT_MANAGER`, `LEARNER`                                                                                            | ≤ `FACILITY` / `DEPARTMENT` | yes            |
| `DEPARTMENT_MANAGER` | `LEARNER`                                                                                                                                                        | `DEPARTMENT` only           | yes            |

The registry is `SELECT`-visible to `authenticated`; only `service_role` may mutate
it. `SYSTEM_ADMIN` cannot be granted by anyone but a pre-existing `SYSTEM_ADMIN`.

### 3. Trusted mutation RPCs (SECURITY DEFINER, `search_path = public`)

All four RPCs derive the actor from `auth.uid()` — no client-supplied actor id
is trusted. Every RPC returns `NOT_FOUND` / `PERMISSION_DENIED` /
`VALIDATION_ERROR` / `STALE_VERSION` / `CONFLICT` / `UNAUTHENTICATED` via SQLSTATE.

- `grant_user_role_assignment(target, role_code, scope_type, tenant, facility, department, valid_from, valid_to, reason)`
  Rejects self-grants, inactive targets, roles whose declared `scope_type` ≠ requested scope, cross-tenant memberships, and any grant that fails `can_grant_role`. Deduplicates against existing ACTIVE rows.
- `revoke_user_role_assignment(id, expected_version)` — optimistic concurrency via `row_version`; sets status `REVOKED`, closes `valid_to`, idempotent on already-revoked.
- `suspend_user_role_assignment(id, expected_version)` — flips `ACTIVE → SUSPENDED`. Refuses to touch terminal states.
- `resume_user_role_assignment(id, expected_version)` — flips `SUSPENDED → ACTIVE`. Refuses terminal states.

All four require the caller to be a legitimate grantor for the assignment's
`(role, scope, tenant, facility, department)` tuple via `can_grant_role`, so
lateral privilege moves are blocked in the same code path as fresh grants.

### 4. Anti-escalation core (`can_grant_role`)

Single SQL function that composes:

1. Caller's ACTIVE assignments (via `assignment_is_valid`).
2. Role-grant-rules match on `(grantor_role_code, grantable_role_code)`.
3. Scope containment: caller's scope must be an ancestor of (or equal to) the
   target scope, and the target scope must not exceed the rule's `max_scope_type`.

There is no wildcard, no string-splitting, and no client input beyond the
requested `(role_code, scope, tenant, facility, department)`.

### 5. `get_current_access_context()` read model

Sanitized JSON snapshot the frontend consumes as the trusted source for
authorization state:

```json
{
  "user": { "id", "authUserId", "displayName", "status" } | null,
  "roleCodes": [...],
  "permissionCodes": [...],
  "scopes": [{ "scopeType", "tenantId", "facilityId", "departmentId" }, ...],
  "generatedAt": "<timestamptz>",
  "authorizationModelVersion": 1
}
```

Arrays are always arrays (never `null`) so frontend guards are trivial. The
function is `SECURITY DEFINER`, `STABLE`, `SET search_path = public`, and its
execution privilege is granted only to `authenticated`.

### 6. Hardening on residual grants

Belt-and-braces `REVOKE ALL … FROM PUBLIC` on `user_profiles`, `roles`,
`permissions`, `role_permissions`, `user_role_assignments`, and
`role_grant_rules`. Combined with the SELECT-only `authenticated` policies from
BE-1.2, the authorization surface is closed to the anonymous role.

## Frontend / repository posture

`SupabaseIdentityAccessRepository` already reads `get_current_access_context()`
via RPC and hydrates the client-safe `CurrentAccessContext` DTO. The BE-1.3
changes are backwards compatible with the DTO; the new
`authorizationModelVersion` and `generatedAt` fields flow through the JSON body
unchanged and can be surfaced in a follow-up UI change without a schema break.

`usePermissionEvaluator` continues to trust `CurrentAccessContext` first, fall
back to legacy mock data second, and default-deny on load/error — no change
needed to preserve BE-1.3 semantics.

## Verification

### Static — must pass in CI

- `npm run db:migration:lint` — SQL header/naming compliance (this migration is
  grandfathered via manifest.json exemption; body-lint rules still apply).
- `npm run db:migration:integrity` — SHA-256 pinned in manifest.json.
- `npm run db:migration:manifest` — checksums stable.
- `npm run architecture:check` + `npm run typecheck` + `npm run test` — Clean
  Architecture, cloud lock-in, and 167+ vitest suite unchanged.

### Runtime — requires a live DB

`supabase/tests/sql/030_authorization_hardening.sql` asserts:

1. `authorization_model_version()` returns 1.
2. `role_grant_rules` has RLS enabled + forced, and seed rows exist.
3. Anti-escalation invariants:
   `DEPARTMENT_MANAGER` cannot grant SYSTEM/TENANT/FACILITY admin,
   `FACILITY_ADMIN` cannot grant tenant/system admin,
   `TENANT_ADMIN` cannot grant `SYSTEM_ADMIN`.
4. All BE-1.3 functions are present with `SECURITY DEFINER` +
   `SET search_path = public`.
5. `anon` has no `EXECUTE` on any trusted RPC.
6. Identity tables (`user_profiles`, `roles`, `permissions`,
   `role_permissions`, `user_role_assignments`, `role_grant_rules`) have no
   grants to `anon`.
7. `get_current_access_context()` always returns `authorizationModelVersion=1`,
   a `generatedAt` timestamp, and array-typed `roleCodes` / `permissionCodes` /
   `scopes` even for the unauthenticated caller.

Not-run in this sandbox: runtime rebuild via `scripts/database/verify-migrations.sh`
(no `psql`/`DATABASE_URL`). Static gates and the platform migration tool both
executed cleanly.

## Ready for BE-1.4

BE-1.1 → BE-1.3 collectively establish tenancy, RBAC data, and hardened runtime.
No frontend regressions expected. Next stage may proceed.
