-- BE-1.2 identity / RBAC schema invariants
-- Runs under psql via scripts/database/verify-migrations.sh.

DO $$
BEGIN
  -- Tables exist
  PERFORM 'public.user_profiles'::regclass;
  PERFORM 'public.roles'::regclass;
  PERFORM 'public.permissions'::regclass;
  PERFORM 'public.role_permissions'::regclass;
  PERFORM 'public.user_role_assignments'::regclass;

  -- RLS is forced on every RBAC table
  IF EXISTS (
    SELECT 1 FROM pg_class
    WHERE oid IN (
      'public.user_profiles'::regclass,
      'public.roles'::regclass,
      'public.permissions'::regclass,
      'public.role_permissions'::regclass,
      'public.user_role_assignments'::regclass
    )
    AND NOT (relrowsecurity AND relforcerowsecurity)
  ) THEN
    RAISE EXCEPTION 'RLS must be enabled AND forced on all identity/RBAC tables';
  END IF;

  -- No anon grants on any RBAC table
  IF EXISTS (
    SELECT 1 FROM information_schema.role_table_grants
    WHERE grantee = 'anon'
      AND table_schema = 'public'
      AND table_name IN ('user_profiles','roles','permissions','role_permissions','user_role_assignments')
  ) THEN
    RAISE EXCEPTION 'anon must not have any grants on identity/RBAC tables';
  END IF;

  -- Every SECURITY DEFINER helper sets a safe search_path
  IF EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'current_application_user_id','current_user_role_codes','current_user_permission_codes',
        'has_permission','has_permission_in_tenant','has_permission_in_facility',
        'has_permission_in_department','has_any_permission','has_all_permissions'
      )
      AND p.prosecdef = true
      AND (p.proconfig IS NULL OR NOT EXISTS (
        SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%'
      ))
  ) THEN
    RAISE EXCEPTION 'SECURITY DEFINER helpers must SET search_path';
  END IF;

  -- Seed catalog non-empty
  IF (SELECT count(*) FROM public.permissions) < 29 THEN
    RAISE EXCEPTION 'Permission catalog seed is incomplete';
  END IF;
  IF (SELECT count(*) FROM public.roles WHERE is_system) < 11 THEN
    RAISE EXCEPTION 'System roles seed is incomplete';
  END IF;

  -- No default admin assignment
  IF (SELECT count(*) FROM public.user_role_assignments) > 0 THEN
    RAISE EXCEPTION 'Production migration must not create user role assignments';
  END IF;

  -- System roles cannot have a tenant
  IF EXISTS (SELECT 1 FROM public.roles WHERE is_system = true AND tenant_id IS NOT NULL) THEN
    RAISE EXCEPTION 'System roles must have tenant_id NULL';
  END IF;

  -- Permission codes unique and not wildcards
  IF EXISTS (SELECT 1 FROM public.permissions WHERE code = '*' OR position('*' in code) > 0) THEN
    RAISE EXCEPTION 'Wildcard permission codes are forbidden';
  END IF;
END $$;
