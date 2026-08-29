# Multi-Tenant Context (BE-1.1)

The application never trusts client-supplied tenant / facility / department IDs. All authorization decisions derive from the authenticated session via SECURITY DEFINER helpers created in BE-1.1.

## Session-derived helpers

All helpers set `search_path = public` and are executable only by `authenticated` (never `anon`, never `PUBLIC`).

| Function                                            | Return       | Notes                                                                                                                |
| --------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------- |
| `current_application_user_id()`                     | `uuid`       | Aliases `auth.uid()` today. A future profile layer may indirect through `profiles.user_id` without breaking callers. |
| `current_tenant_ids()`                              | `SETOF uuid` | Distinct tenants where the caller has a **valid** membership.                                                        |
| `current_primary_tenant_id()`                       | `uuid`       | The caller's primary tenant, if any.                                                                                 |
| `has_tenant_membership(uuid)`                       | `boolean`    | `true` iff caller has a valid membership in that tenant.                                                             |
| `has_facility_membership(uuid)`                     | `boolean`    | Same, resolved through the facility's tenant.                                                                        |
| `has_department_membership(uuid)`                   | `boolean`    | Same, resolved through the department's tenant.                                                                      |
| `membership_is_valid(status, valid_from, valid_to)` | `boolean`    | Immutable predicate reused by every helper.                                                                          |

"Valid" means `status = 'ACTIVE'` AND `valid_from IS NULL OR valid_from <= now()` AND `valid_to IS NULL OR valid_to >= now()`.

## Why SECURITY DEFINER

Downstream tables must ask "is the caller in this tenant?" from an RLS policy. The membership row that answers is itself gated by `memberships_select_self`, so an INVOKER function would only see the caller's own rows — which is enough for the caller's tenant membership but is intentionally strict. `SECURITY DEFINER` scopes the read to the helper only, keeps the function body small, and lets policies remain declarative.

The Supabase linter reports these helpers as WARN-level `SECURITY DEFINER callable by authenticated/PUBLIC`. This is intentional and documented in ADR-006. Callers are already authenticated to reach the API; `PUBLIC` execute is revoked in the migration.

## Client contract

Frontend code MUST NOT read `tenants.id` from a route parameter, form input, or `localStorage` and pass it back as authorization proof. The client asks for **data**; RLS and helpers decide what the caller sees. The `OrganizationContext` loaded by `organization.service.ts` is a **view of the current session** — never a mutable client-side selection.
