# RBAC Bootstrap (Operator Runbook)

BE-1.2 seeds the permission catalog and system role definitions but **no user role assignments**. The first tenant admin is provisioned manually by an operator with `service_role` access.

## Prerequisites

- Tenant row exists (`public.tenants`).
- The target user has signed in at least once (their `auth.users` row exists).
- Operator has `service_role` DB access — SSH bastion, migration console, or Supabase SQL editor.

## Steps

### 1. Create the user profile

```sql
INSERT INTO public.user_profiles (auth_user_id, display_name, email_normalized, status)
VALUES (
  '<auth.users.id>',
  'Operator Bootstrap',
  lower('<email>'),
  'ACTIVE'
)
RETURNING id;
```

### 2. Grant tenant membership

```sql
INSERT INTO public.organization_memberships (tenant_id, user_id, is_primary, status, membership_type)
VALUES ('<tenant_id>', '<auth.users.id>', true, 'ACTIVE', 'STAFF');
```

Note: `organization_memberships.user_id` references `auth.users.id`, not `user_profiles.id`.

### 3. Grant the `TENANT_ADMIN` role

```sql
INSERT INTO public.user_role_assignments (
  tenant_id, user_id, role_id, scope_type, status, is_primary
)
SELECT
  '<tenant_id>',
  (SELECT id FROM public.user_profiles WHERE auth_user_id = '<auth.users.id>'),
  (SELECT id FROM public.roles WHERE code = 'TENANT_ADMIN' AND is_system = true),
  'TENANT',
  'ACTIVE',
  true;
```

### 4. Verify

```sql
SELECT public.has_permission('organization.tenant.read');
-- Run in a session impersonating the target user (Supabase Studio > SQL Editor > Impersonate).
```

## Do NOT

- Do not use `SYSTEM_ADMIN` for tenant operators — it grants cross-tenant access.
- Do not distribute the `service_role` key. Use it only from the operator console.
- Do not seed assignments through a page-load or a client bootstrap; production seeds are migration-controlled only.

## Emergency revocation

```sql
UPDATE public.user_role_assignments
   SET status = 'REVOKED', updated_at = now()
 WHERE user_id = (SELECT id FROM public.user_profiles WHERE auth_user_id = '<auth.users.id>');
```

`SECURITY DEFINER` helpers reject any assignment where `status <> 'ACTIVE'` or the `valid_from`/`valid_to` window is outside `now()`.
