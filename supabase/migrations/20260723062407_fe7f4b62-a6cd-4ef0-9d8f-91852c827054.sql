
DO $$
DECLARE
  v_user_id uuid := gen_random_uuid();
  v_profile_id uuid := gen_random_uuid();
  v_tenant_id uuid := '11111111-1111-1111-1111-111111111111';
  v_role_id uuid := '2244f4bb-19d7-4b6e-9e96-16c4eecd21d7';
BEGIN
  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data, is_super_admin, confirmation_token, email_change, email_change_token_new, recovery_token
  ) VALUES (
    '00000000-0000-0000-0000-000000000000', v_user_id, 'authenticated', 'authenticated',
    'admin@dktwct.vn', crypt('123456a@', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Quản trị BV ĐKTW Cần Thơ"}'::jsonb,
    false, '', '', '', ''
  );

  INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  VALUES (gen_random_uuid(), v_user_id,
    jsonb_build_object('sub', v_user_id::text, 'email', 'admin@dktwct.vn', 'email_verified', true),
    'email', v_user_id::text, now(), now(), now());

  INSERT INTO public.user_profiles (id, auth_user_id, employee_code, display_name, full_name, email_normalized, status, default_locale, timezone)
  VALUES (v_profile_id, v_user_id, 'ADM-DKTWCTO', 'Quản trị BV ĐKTW Cần Thơ', 'Quản trị BV ĐKTW Cần Thơ', 'admin@dktwct.vn', 'ACTIVE', 'vi', 'Asia/Ho_Chi_Minh');

  INSERT INTO public.organization_memberships (id, tenant_id, user_id, membership_type, is_primary, status, valid_from)
  VALUES (gen_random_uuid(), v_tenant_id, v_profile_id, 'MANAGER', true, 'ACTIVE', now());

  INSERT INTO public.user_role_assignments (id, tenant_id, user_id, role_id, scope_type, status, valid_from, is_primary, grant_reason)
  VALUES (gen_random_uuid(), v_tenant_id, v_profile_id, v_role_id, 'TENANT', 'ACTIVE', now(), true, 'Initial tenant admin bootstrap');
END $$;
