# Tenant Isolation — Threat Model & Defenses (BE-1.1)

## What "tenant isolation" means

A user authenticated into tenant A must not be able to read, infer, or modify data belonging to tenant B — through any Data API path, function call, or RLS-bypass attempt from the client bundle.

## Threats considered

| #   | Threat                                                                     | Defense in BE-1.1                                                                                                                                                                                                            |
| --- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Client forges a `tenant_id` in a request payload.                          | RLS `USING` clause resolves membership from `auth.uid()`, never trusting the payload. Any INSERT that supplies the wrong `tenant_id` fails the composite FK / `WITH CHECK` (introduced with write policies in later stages). |
| 2   | Application reuses a stale `tenant_id` from `localStorage`.                | The frontend never treats a stored tenant id as authoritative. `organization.service.ts.loadOrganizationContext(userId)` derives the visible tenant list from active memberships each session.                               |
| 3   | A department in tenant A points at a facility in tenant B.                 | Composite FK `(tenant_id, facility_id)` prevents this at the storage layer. The tree trigger refuses parent references in a different facility.                                                                              |
| 4   | A membership row points at a facility or department in a different tenant. | Composite FKs on `organization_memberships` enforce cross-tenant integrity.                                                                                                                                                  |
| 5   | A user is silently made "primary" in two tenants.                          | Partial unique index `memberships_one_primary_per_tenant` blocks it.                                                                                                                                                         |
| 6   | Cycles in the department tree cause queries to loop.                       | `departments_enforce_tree` rejects cycles and bounds recursion via a 32-step guard. Depth is capped at 10 by a CHECK.                                                                                                        |
| 7   | Service-role client is used from the browser.                              | ADR-006 forbids `SUPABASE_SERVICE_ROLE_KEY` in `VITE_*` env; guardrails in `scripts/architecture/check-frontend-secrets.mjs`.                                                                                                |
| 8   | Anonymous read of any organization table.                                  | No `anon` grants; no `TO anon` policy on any organization table.                                                                                                                                                             |
| 9   | SECURITY DEFINER helper escalates a caller.                                | Every helper `SET search_path = public`, `REVOKE ALL FROM PUBLIC`, `GRANT EXECUTE TO authenticated`. Helpers only read; they never write.                                                                                    |
| 10  | Backup exports contain rows from another tenant.                           | Backup strategy stays tenant-agnostic (per-database), but restore procedures per `docs/operations/database-rebuild-and-recovery.md` never restore into a live tenant without a scoped review.                                |

## What's out of scope for BE-1.1

- Encryption at rest (handled by the hosted database).
- Row-level auditing of who read what — added by BE-1.4 (Audit).
- Tenant-scoped write paths — deferred to BE-1.2+ once role-permission mappings for organization writers exist.

## Verification

- `supabase/tests/sql/010_organization.sql` asserts the RLS-forced + composite-FK invariants and refuses to complete if any are missing.
- `scripts/database/verify-migrations.sh` composes lint / integrity / drift / governance checks and runs the SQL suite when `DATABASE_URL` is available.
