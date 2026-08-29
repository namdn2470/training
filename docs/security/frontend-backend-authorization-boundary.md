# Frontend / Backend Authorization Boundary

RLS + `has_permission*` helpers are the authorization boundary. The frontend permission evaluator is UX only.

## What the frontend does

- Reads `CurrentAccessContext` from `useCurrentAccessContext()` (backend-backed).
- Hides / disables menus, buttons, and route content the user cannot exercise.
- Route guards call `usePermission(...)`; missing permission renders `PermissionDenied`.
- Loading and error states default to deny — no privileged UI flashes before the context resolves.
- Logout clears the React-Query cache (`AuthProvider` calls `queryClient.clear()` on `SIGNED_OUT`).

## What the frontend does NOT do

- It never trusts an email → role mapping in production. `mock-authorization-adapter` is fail-closed in production and only fires under `VITE_USE_MOCK_AUTHORIZATION` in dev.
- It never sends `user_id`, `role_code`, `tenant_id` as authorization proof. The database reads only `auth.uid()`.
- It never bypasses RLS. Every Data API read is filtered server-side; hiding a menu is not a security control.

## What the backend does

- Every RBAC table has `FORCE ROW LEVEL SECURITY`.
- Every `SECURITY DEFINER` helper `SET search_path = public` and revokes `PUBLIC` execute.
- The permission catalog and system-role definitions are seeded exclusively by migration.
- No default `SYSTEM_ADMIN` assignment exists — the first tenant admin is bootstrapped by an operator (see `docs/operations/rbac-bootstrap.md`).

## Failure semantics

| Frontend state                                | Effect                                                     |
| --------------------------------------------- | ---------------------------------------------------------- |
| Not signed in                                 | Empty roles/permissions; route guards redirect to `/auth`. |
| Access-context query loading                  | Empty evaluator — privileged UI hidden.                    |
| Access-context query errored                  | Empty evaluator — privileged UI hidden; error captured.    |
| Signed in, no profile                         | Empty evaluator — user sees only public surfaces.          |
| Deep link to a gated route while unauthorized | RLS returns no rows; UI shows `PermissionDenied` state.    |
