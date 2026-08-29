# Trust Boundaries & Threat Model

**Status:** Accepted · **Stage:** BE-0.1

## Boundaries

1. **Browser boundary** — untrusted client. Only publishable/anon key permitted.
2. **Auth boundary** — GoTrue / Supabase Auth. Issues JWT; asserts identity, not authorization.
3. **API / PostgREST boundary** — validates JWT, enforces RLS, exposes safe RPCs.
4. **Database boundary** — system of record. RLS is the last line of defense.
5. **Storage boundary** — signed URLs only; no persistent public URLs.
6. **Admin boundary** — service-role limited to server-only code paths and ops tooling.
7. **Internal network boundary** — On-Prem: app tier isolated from DB subnet.
8. **Backup boundary** — encrypted at rest, restricted read.
9. **External integration boundary** — HIS/EMR, SMTP, LDAP; every integration verifies signatures/mutual TLS where possible.

## Risks & Mitigations

| Risk                            | Mitigation                                                                                                             |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Cross-tenant access             | Tenant-first RLS on every table; unique constraints tenant-aware; FK checks tenant equality.                           |
| Privilege escalation            | Roles in `user_roles` (never on profile); `has_role()` SECURITY DEFINER; server verifies role before admin ops.        |
| Service-role leakage            | Service-role key only in `*.server.ts` files; import protection blocks client bundle; `check-frontend-secrets` script. |
| Object storage URL leakage      | Store only `bucket` + `object_key`; issue short-lived signed URLs on demand.                                           |
| Open redirect                   | `safeRedirect` allowlists; no external URL from query string without validation.                                       |
| Client-supplied tenant spoofing | `tenant_id` derived from session, never from request body.                                                             |
| Client-supplied actor spoofing  | `actor_user_id` set from `auth.uid()` server-side.                                                                     |
| Unversioned schema drift        | All DDL in `supabase/migrations/`; CI blocks schema drift.                                                             |
| Production mock authorization   | Fail-closed in prod; mock adapter guarded by env check.                                                                |
| Weak backup protection          | Encrypted volumes, restricted IAM, restore drills.                                                                     |
| Sensitive data in logs          | Log allowlist; redact secrets; audit content review.                                                                   |
