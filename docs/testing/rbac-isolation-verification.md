# RBAC Isolation — Verification Matrix

Static + runtime tests that pin the BE-1.2 invariants.

## Static (always runs)

| Layer      | File                                                             | Rule                                                   |
| ---------- | ---------------------------------------------------------------- | ------------------------------------------------------ |
| TypeScript | `src/domain/policies/permission-codes.test.ts`                   | Registry matches DB catalog.                           |
| TypeScript | `src/data/mappers/identity.mapper.test.ts`                       | Invalid enum / row shape returns `null`.               |
| TypeScript | `src/data/adapters/mock/mock-identity-access.repository.test.ts` | Default-deny fixture returns empty.                    |
| TypeScript | `src/features/authorization/use-permission.test.tsx`             | Loading / error / unknown user → deny.                 |
| SQL lint   | `supabase/migrations/*.sql`                                      | No `USING (true)`, no `GRANT ALL`, safe `search_path`. |

## Runtime (only when `psql` + `DATABASE_URL` are available)

`supabase/tests/sql/020_identity_rbac.sql` asserts:

1. All five RBAC tables exist.
2. RLS is both enabled and forced on every table.
3. `anon` holds no grants on any RBAC table.
4. Every `SECURITY DEFINER` helper carries `SET search_path`.
5. Permission catalog seed has ≥ 29 rows.
6. System-role seed has ≥ 11 rows.
7. `user_role_assignments` is empty at bootstrap (no default admin).
8. Every system role has `tenant_id IS NULL`.
9. No wildcard permission code exists.

## Deferred to runtime (BE-1.3 harness will exercise as a signed-in user)

- Unknown auth user has no permission.
- Suspended profile has no permission.
- Active role + assignment + permission returns true.
- Expired assignment returns false.
- Revoked assignment returns false.
- Tenant role does not apply to another tenant.
- Facility role does not apply to another facility.
- Department scope does not widen to facility or tenant.
- Cross-tenant assignment is blocked by composite FK + trigger.
- User cannot read another user's assignments.
- User cannot self-insert into `user_role_assignments`.
