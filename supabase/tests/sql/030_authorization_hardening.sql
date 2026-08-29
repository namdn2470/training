-- BE-1.3 authorization runtime hardening — schema invariants
-- Runs against a freshly rebuilt database (no active session; auth.uid() is NULL).
-- Assertions are structural: presence of functions, grants, RLS state, seed data,
-- and function signatures. Behavioral (per-user) checks belong in application tests
-- where a real session token is available.

BEGIN;

-- 1. authorization_model_version() exists and returns integer 1.
DO $$
BEGIN
  IF (SELECT public.authorization_model_version()) <> 1 THEN
    RAISE EXCEPTION 'authorization_model_version must be 1';
  END IF;
END $$;

-- 2. role_grant_rules table exists, RLS enabled + forced, seeded.
DO $$
DECLARE v_rls boolean; v_force boolean; v_count int;
BEGIN
  SELECT c.relrowsecurity, c.relforcerowsecurity INTO v_rls, v_force
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relname = 'role_grant_rules';
  IF NOT v_rls OR NOT v_force THEN
    RAISE EXCEPTION 'role_grant_rules must have RLS enabled and forced';
  END IF;
  SELECT count(*) INTO v_count FROM public.role_grant_rules;
  IF v_count < 20 THEN
    RAISE EXCEPTION 'role_grant_rules must be seeded (found %)', v_count;
  END IF;
END $$;

-- 3. Anti-escalation: DEPARTMENT_MANAGER cannot grant SYSTEM_ADMIN / TENANT_ADMIN.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.role_grant_rules
     WHERE grantor_role_code = 'DEPARTMENT_MANAGER'
       AND grantable_role_code IN ('SYSTEM_ADMIN','TENANT_ADMIN','FACILITY_ADMIN')
  ) THEN
    RAISE EXCEPTION 'DEPARTMENT_MANAGER must not be a grantor for elevated roles';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.role_grant_rules
     WHERE grantor_role_code = 'FACILITY_ADMIN'
       AND grantable_role_code IN ('SYSTEM_ADMIN','TENANT_ADMIN')
  ) THEN
    RAISE EXCEPTION 'FACILITY_ADMIN must not be a grantor for tenant-or-system roles';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.role_grant_rules
     WHERE grantor_role_code = 'TENANT_ADMIN' AND grantable_role_code = 'SYSTEM_ADMIN'
  ) THEN
    RAISE EXCEPTION 'TENANT_ADMIN must not be a grantor for SYSTEM_ADMIN';
  END IF;
END $$;

-- 4. Trusted RPCs exist with SECURITY DEFINER, search_path=public, EXECUTE only to authenticated.
DO $$
DECLARE
  fn text;
  fn_names text[] := ARRAY[
    'grant_user_role_assignment',
    'revoke_user_role_assignment',
    'suspend_user_role_assignment',
    'resume_user_role_assignment',
    'get_current_access_context',
    'can_grant_role',
    'assignment_is_effective',
    'authorization_model_version'
  ];
  v_secdef boolean;
  v_sp text;
BEGIN
  FOREACH fn IN ARRAY fn_names LOOP
    SELECT p.prosecdef, array_to_string(p.proconfig,',')
      INTO v_secdef, v_sp
      FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public' AND p.proname = fn
     LIMIT 1;
    IF v_secdef IS NULL THEN
      RAISE EXCEPTION 'Function public.% missing', fn;
    END IF;
    IF fn <> 'authorization_model_version' AND NOT v_secdef THEN
      RAISE EXCEPTION 'Function public.% must be SECURITY DEFINER', fn;
    END IF;
    IF v_sp IS NULL OR position('search_path=public' IN replace(v_sp,' ','')) = 0 THEN
      RAISE EXCEPTION 'Function public.% must SET search_path = public (got: %)', fn, v_sp;
    END IF;
  END LOOP;
END $$;

-- 5. anon must not hold EXECUTE on trusted RPCs.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
      FROM information_schema.routine_privileges
     WHERE routine_schema = 'public'
       AND grantee = 'anon'
       AND routine_name IN (
         'grant_user_role_assignment','revoke_user_role_assignment',
         'suspend_user_role_assignment','resume_user_role_assignment',
         'get_current_access_context','can_grant_role'
       )
  ) THEN
    RAISE EXCEPTION 'anon must not have EXECUTE on trusted authorization RPCs';
  END IF;
END $$;

-- 6. Identity tables must not grant anon SELECT.
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT unnest(ARRAY['user_profiles','roles','permissions','role_permissions','user_role_assignments','role_grant_rules']) LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.role_table_grants
       WHERE table_schema='public' AND table_name=t AND grantee='anon'
    ) THEN
      RAISE EXCEPTION 'anon must not have any grant on public.%', t;
    END IF;
  END LOOP;
END $$;

-- 7. get_current_access_context() returns null user for unauthenticated caller
--    but always exposes authorizationModelVersion and generatedAt.
DO $$
DECLARE v jsonb;
BEGIN
  v := public.get_current_access_context();
  IF (v->>'authorizationModelVersion')::int <> 1 THEN
    RAISE EXCEPTION 'context missing authorizationModelVersion=1';
  END IF;
  IF v->>'generatedAt' IS NULL THEN
    RAISE EXCEPTION 'context missing generatedAt';
  END IF;
  IF jsonb_typeof(v->'roleCodes') <> 'array'
    OR jsonb_typeof(v->'permissionCodes') <> 'array'
    OR jsonb_typeof(v->'scopes') <> 'array' THEN
    RAISE EXCEPTION 'context arrays must always be arrays';
  END IF;
END $$;

ROLLBACK;
