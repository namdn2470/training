# CurrentAccessContext

`CurrentAccessContext` is the client-safe projection of the caller's authorization state. It is the single source of truth for the frontend permission evaluator.

## Shape

```ts
interface CurrentAccessContext {
  user: {
    id: string; // user_profiles.id
    authUserId: string; // auth.users.id
    displayName: string;
    status: "ACTIVE" | "SUSPENDED" | "INACTIVE";
  };
  roleCodes: readonly string[]; // from current_user_role_codes()
  permissionCodes: readonly string[]; // from current_user_permission_codes()
  scopes: readonly AccessScopeGrant[]; // from user_role_assignments (RLS-filtered)
}
```

## What it never contains

- Auth tokens or refresh tokens.
- Provider metadata (Google `sub`, avatar URLs beyond the profile field).
- Raw database rows.
- Another user's assignments (RLS + repository filter).
- Service-role hints or internal audit metadata.

## Loading semantics

- No signed-in user → `EMPTY_ACCESS_CONTEXT` (empty arrays, INACTIVE status).
- Query loading → evaluator returns deny for every permission.
- Query errored → evaluator returns deny; error captured via `error-capture`.
- User has no `user_profiles` row → `EMPTY_ACCESS_CONTEXT`.
- User's profile is not `ACTIVE` → `EMPTY_ACCESS_CONTEXT`.

## Cache invalidation

- Keyed by `auth.uid()` — a different user restarts the cache.
- `SIGNED_OUT` clears the entire React-Query cache (`AuthProvider`).
- BE-1.3 will add write mutations that call `queryClient.invalidateQueries({ queryKey: identityAccessQueryKeys.all })`.
