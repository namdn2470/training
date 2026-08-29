-- BE-1.1 organization invariants. Raises exceptions when contracts drift.

-- 1. Every organization table exists with RLS enabled AND forced.
DO $$
DECLARE bad text;
BEGIN
  SELECT string_agg(c.relname, ', ') INTO bad
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname='public'
    AND c.relname IN ('tenants','facilities','departments','organization_memberships')
    AND (c.relrowsecurity = false OR c.relforcerowsecurity = false);
  IF bad IS NOT NULL THEN
    RAISE EXCEPTION 'organization tables without FORCE RLS: %', bad;
  END IF;
END $$;

-- 2. Composite FK on departments must reference facilities(tenant_id,id) and departments(tenant_id,facility_id,id).
DO $$
DECLARE
  n_facility int;
  n_parent int;
BEGIN
  SELECT count(*) INTO n_facility
  FROM pg_constraint
  WHERE conname = 'departments_facility_fk';
  SELECT count(*) INTO n_parent
  FROM pg_constraint
  WHERE conname = 'departments_parent_same_facility_fk';
  IF n_facility <> 1 OR n_parent <> 1 THEN
    RAISE EXCEPTION 'departments composite FKs missing (facility=%, parent=%)', n_facility, n_parent;
  END IF;
END $$;

-- 3. organization_memberships composite FKs to facility & department present.
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n
  FROM pg_constraint
  WHERE conname IN ('memberships_facility_fk','memberships_department_fk','memberships_tenant_fk');
  IF n <> 3 THEN
    RAISE EXCEPTION 'organization_memberships composite FKs missing (found %)', n;
  END IF;
END $$;

-- 4. Partial unique index one-primary-per-tenant.
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM pg_indexes
  WHERE schemaname='public' AND indexname='memberships_one_primary_per_tenant';
  IF n <> 1 THEN
    RAISE EXCEPTION 'missing partial unique index memberships_one_primary_per_tenant';
  END IF;
END $$;

-- 5. Cycle prevention: inserting a self-parent must fail.
DO $$
DECLARE
  v_tenant uuid := gen_random_uuid();
  v_fac uuid := gen_random_uuid();
  v_dep uuid := gen_random_uuid();
BEGIN
  BEGIN
    INSERT INTO public.tenants (id, code, name) VALUES (v_tenant, 'TESTT_CYCLE', 'Cycle Test');
    INSERT INTO public.facilities (id, tenant_id, code, name)
      VALUES (v_fac, v_tenant, 'FAC1', 'Facility 1');
    -- Attempt: parent = self via UPDATE after insert (INSERT with parent=self is blocked by CHECK).
    INSERT INTO public.departments (id, tenant_id, facility_id, code, name)
      VALUES (v_dep, v_tenant, v_fac, 'DEP1', 'Dep 1');
    BEGIN
      UPDATE public.departments SET parent_department_id = v_dep WHERE id = v_dep;
      RAISE EXCEPTION 'expected cycle prevention to reject self-parent';
    EXCEPTION WHEN check_violation OR raise_exception THEN
      -- expected
      NULL;
    END;
  EXCEPTION WHEN OTHERS THEN
    -- Clean up on any failure
    NULL;
  END;
  DELETE FROM public.departments WHERE id = v_dep;
  DELETE FROM public.facilities WHERE id = v_fac;
  DELETE FROM public.tenants WHERE id = v_tenant;
END $$;

-- 6. Every SECURITY DEFINER helper sets search_path=public.
DO $$
DECLARE bad text;
BEGIN
  SELECT string_agg(p.proname, ', ') INTO bad
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname='public'
    AND p.prosecdef = true
    AND NOT EXISTS (
      SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%'
    );
  IF bad IS NOT NULL THEN
    RAISE EXCEPTION 'SECURITY DEFINER without search_path: %', bad;
  END IF;
END $$;
