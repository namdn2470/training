# Organization Onboarding Runbook (BE-1.1)

Onboarding a new tenant is an **operator** action. It is deliberately not a user-facing flow in BE-1.1 — writes are restricted to the service role until BE-1.2 introduces tenant-writer roles.

## Prerequisites

- Operator has a maintenance session with `SUPABASE_SERVICE_ROLE_KEY` (or an equivalent break-glass Postgres role on-premise).
- The schema is at BE-1.1 or later: `npm run db:verify` PASS on the target environment.

## Steps

1. **Create the tenant.**

   ```sql
   INSERT INTO public.tenants (code, name, short_name, default_locale, timezone)
   VALUES ('BV_TINH_01', 'Bệnh viện Đa khoa tỉnh 01', 'BV Tỉnh 01', 'vi', 'Asia/Ho_Chi_Minh')
   RETURNING id;
   ```

2. **Create the primary facility.**

   ```sql
   INSERT INTO public.facilities (tenant_id, code, name, facility_type)
   VALUES ('<tenant_id>', 'MAIN', 'Cơ sở chính', 'HOSPITAL')
   RETURNING id;
   ```

3. **Seed initial departments** (adjust per hospital chart). Order matters — parents before children so `departments_enforce_tree` can set `path` and `depth` correctly.

   ```sql
   INSERT INTO public.departments (tenant_id, facility_id, code, name, department_type)
   VALUES
     ('<tenant_id>', '<facility_id>', 'TRAINING', 'Phòng Đào tạo', 'TRAINING'),
     ('<tenant_id>', '<facility_id>', 'REFERRAL', 'Phòng Chỉ đạo tuyến', 'REFERRAL_SUPPORT');
   ```

4. **Attach the first admin user.**

   The user must already exist in `auth.users` (self sign-up or invited).

   ```sql
   INSERT INTO public.organization_memberships
     (tenant_id, user_id, facility_id, membership_type, is_primary)
   VALUES ('<tenant_id>', '<user_id>', '<facility_id>', 'MANAGER', true);
   ```

5. **Verify from an authenticated client.**

   Signed in as the new user, the following should all return exactly one row:

   ```sql
   SELECT * FROM public.tenants;
   SELECT * FROM public.facilities;
   SELECT * FROM public.organization_memberships;
   ```

## Rollback

Because organization tables use `ON DELETE RESTRICT` FKs, delete in the exact reverse order: memberships → departments → facilities → tenants. Prefer soft-status changes (`status = 'INACTIVE'` / `'SUSPENDED'`) over hard deletes for production tenants.

## Never do

- Do **not** insert or seed organization data from a client-side page load.
- Do **not** create memberships with `is_primary = true` for the same user in multiple tenants — the partial unique index will reject it, but reviewers should catch it earlier.
- Do **not** attempt to bypass RLS by reading through the service role for ordinary application queries. Service role bypass is for maintenance only.
