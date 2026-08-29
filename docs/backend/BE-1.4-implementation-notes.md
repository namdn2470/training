# BE-1.4 — Audit & Security Event Foundation

**Stage:** BE-1.4 · **Status:** Applied · **Migration:** `20260718112024_8eb15a84-274c-4ad6-8502-5f3d9bc2665b.sql`

## Summary

Append-only audit log with per-tenant hash chaining, deterministic redaction, and a trusted writer wired into the RBAC RPCs.

## Database surface

- **Tables:** `audit_events` (append-only, FORCE RLS), `audit_chain_heads`, `audit_retention_policies`, `audit_export_requests`.
- **Enums:** `audit_event_category`, `audit_outcome`, `audit_severity`, `audit_actor_type`, `audit_retention_status`, `audit_export_status`.
- **Constants:** `audit_model_version()` → `1`.
- **Helpers:** `redact_sensitive_json(jsonb)`, `canonicalize_audit_json(jsonb)`, `audit_genesis_hash()`.
- **Trusted writer:** `append_audit_event(...)` — `SECURITY DEFINER`, locked `search_path=public`, derives actor from `auth.uid()`, redacts payloads, computes SHA-256 hash, and advances the per-tenant chain head.
- **Read RPCs:** `get_audit_events`, `get_audit_event`, `get_audit_statistics`, `verify_audit_chain`.
- **RBAC integration:** `grant_user_role_assignment`, `revoke_user_role_assignment`, `suspend_user_role_assignment`, `resume_user_role_assignment` emit RBAC success events and SECURITY denial events on `PERMISSION_DENIED`.
- **Permissions:** `audit.event.read`, `audit.event.read.tenant`, `audit.security.read`, `audit.retention.manage`, `audit.export.manage` mapped to `SYSTEM_ADMIN`, `AUDITOR`, `TENANT_ADMIN`.

## Frontend surface

- **Domain:** `src/domain/entities/audit-event.ts` — `AuditEvent`, category/severity/outcome enums, `redactSensitiveClient`, `canonicalizeAuditJson`.
- **DTO:** `src/application/dto/audit.ts` — `AuditQuery`, `normalizeAuditQuery` (default limit 50, max 200).
- **Contract:** `src/data/contracts/audit-repository.ts` — read-only interface. No client-side write path.
- **Adapters:** `mock-audit.repository.ts`, `supabase-audit.repository.ts` (RPC-only).
- **Service:** `AuditService` at `src/application/services/audit.service.ts`.
- **Hooks:** `useAuditEvents`, `useAuditEvent`, `useAuditStatistics`, `useAuditIntegrity` — permission-gated on `AUDIT_LOGS_VIEW`, default-deny while unauthenticated or the permission is absent.

## Invariants (asserted by `supabase/tests/sql/040_audit_security.sql`)

1. `audit_events` has RLS enabled AND forced.
2. `append_audit_event` is `SECURITY DEFINER` with `search_path=public` locked.
3. Append-only trigger blocks `UPDATE`/`DELETE`/`TRUNCATE`.
4. `PUBLIC` has no `INSERT/UPDATE/DELETE` on `audit_events`.
5. `redact_sensitive_json` redacts documented sensitive keys and preserves the rest.
6. `canonicalize_audit_json` is key-order-independent so hashes are deterministic.
7. `verify_audit_chain` returns a 64-hex `headHash`.
8. `audit_model_version()` is pinned to `1` for schema-drift detection.

## Non-goals for BE-1.4

- No UI for browsing/searching audit events (BE-1.5+).
- No SIEM export pipeline (BE-7.x) — `audit_export_requests` is the queue table only.
- No cross-tenant chain — chains are per-tenant with `__global__` for GLOBAL-scope events.

## Explicit denials

- Frontend cannot insert audit rows. Every write goes through `append_audit_event` from another `SECURITY DEFINER` RPC or a future edge function using the service role.
- `AuditRepository` intentionally omits any create/update/delete methods.
- Client-side `redactSensitiveClient` is a defensive helper for logging payloads _before_ they leave the browser; it does not replace the DB-side redaction.
