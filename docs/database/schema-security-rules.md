# Schema Security Rules

Complements ADR-006 (RLS as security boundary) and ADR-010 (business logic placement). BE-0.4 does not create business tables; these rules apply from BE-1.1 onward.

## RLS

- Every business table `ENABLE ROW LEVEL SECURITY`.
- Security-sensitive tables (roles, audit) also `FORCE ROW LEVEL SECURITY`.
- Every policy must include a tenant-aware predicate. `USING (true)` and `WITH CHECK (true)` are forbidden.
- Client-provided `tenant_id` is never authoritative; policies derive tenant from the session via a `SECURITY DEFINER` helper (`current_tenant_id()`).
- Policy names: `<table>_<operation>_<role>_<scope>`.

## GRANTs

- `GRANT ALL` to `anon` or `authenticated` is forbidden.
- Every `CREATE TABLE public.*` migration includes explicit `GRANT` statements.
- Include `service_role` grants for tables touched by server functions.
- No grants directly to individual users.

### Privilege matrix (example)

| Role            | public schema | user tables                         | audit tables    |
| --------------- | ------------- | ----------------------------------- | --------------- |
| `anon`          | USAGE         | SELECT (public only)                | none            |
| `authenticated` | USAGE         | SELECT/INSERT/UPDATE/DELETE per RLS | SELECT own rows |
| `service_role`  | USAGE         | ALL (RLS bypass)                    | ALL             |
| DB owner        | ALL           | ALL                                 | ALL             |

## SECURITY DEFINER

Every function declares `SECURITY INVOKER` or `SECURITY DEFINER`. A `SECURITY DEFINER` function must:

- `SET search_path = public` (or another explicit minimal path).
- Document the reason in the function comment.
- Never trust client-provided actor or tenant values.
- Have explicit `GRANT EXECUTE` to `authenticated` / `service_role`; never `PUBLIC`.

## Secrets & data hygiene

- No service-role keys, tokens, or cloud URLs in SQL.
- No plaintext passwords or user UUIDs in migrations.
- No `timestamp without time zone`.
