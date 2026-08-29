-- Behavioral RLS regression for documents & referrals.
-- Simulates two authenticated users:
--   * ALICE — TENANT_ADMIN in tenant T1 (holds documents.manage, referral.*.manage).
--   * BOB   — no role assignment (unauthorized).
-- Verifies INSERT / UPDATE / DELETE outcomes for authorized, unauthorized,
-- and cross-tenant scenarios. Runs against a freshly rebuilt database.
--
-- Requires auth.uid() to read `request.jwt.claim.sub`. The CI workflow
-- provides this stub. When running against an environment where auth.uid()
-- cannot be steered this way, the test skips cleanly.

BEGIN;

DO $suite$
DECLARE
  v_tenant1  uuid := gen_random_uuid();
  v_tenant2  uuid := gen_random_uuid();
  v_alice    uuid := '11111111-1111-1111-1111-111111111111';
  v_bob      uuid := '22222222-2222-2222-2222-222222222222';
  v_alice_p  uuid;
  v_bob_p    uuid;
  v_role_id  uuid;
  v_doc_id   uuid;
  v_unit_id  uuid;
  v_plan_id  uuid;
  v_act_id   uuid;
  v_rows     int;
  v_ok       boolean;
  v_probe    uuid;
BEGIN
  -- Probe: is auth.uid() steerable via request.jwt.claim.sub?
  PERFORM set_config('request.jwt.claim.sub', v_alice::text, true);
  BEGIN
    v_probe := auth.uid();
  EXCEPTION WHEN OTHERS THEN
    v_probe := NULL;
  END;
  IF v_probe IS DISTINCT FROM v_alice THEN
    RAISE NOTICE 'RLS behavior test SKIPPED — auth.uid() not steerable in this environment';
    RETURN;
  END IF;

  -- ------------------------------------------------------------------
  -- Fixture (superuser context; RLS not enforced for table owner).
  -- ------------------------------------------------------------------
  INSERT INTO auth.users(id, email) VALUES
    (v_alice, 'alice@t1.test'),
    (v_bob,   'bob@t1.test');

  INSERT INTO public.tenants(id, code, name, status) VALUES
    (v_tenant1, 'T1', 'Tenant One', 'ACTIVE'),
    (v_tenant2, 'T2', 'Tenant Two', 'ACTIVE');

  INSERT INTO public.user_profiles(auth_user_id, display_name, status)
    VALUES (v_alice, 'Alice', 'ACTIVE') RETURNING id INTO v_alice_p;
  INSERT INTO public.user_profiles(auth_user_id, display_name, status)
    VALUES (v_bob, 'Bob', 'ACTIVE') RETURNING id INTO v_bob_p;

  INSERT INTO public.organization_memberships(tenant_id, user_id, membership_type, status) VALUES
    (v_tenant1, v_alice_p, 'MANAGER', 'ACTIVE'),
    (v_tenant1, v_bob_p,   'STAFF',   'ACTIVE');

  SELECT id INTO v_role_id FROM public.roles WHERE code='TENANT_ADMIN' AND is_system LIMIT 1;
  IF v_role_id IS NULL THEN
    RAISE EXCEPTION 'TENANT_ADMIN system role missing — cannot run behavioral test';
  END IF;
  INSERT INTO public.user_role_assignments(tenant_id, user_id, role_id, scope_type, status, is_primary)
    VALUES (v_tenant1, v_alice_p, v_role_id, 'TENANT', 'ACTIVE', true);

  -- ------------------------------------------------------------------
  -- 1. ALICE (authorized) — writes must succeed.
  -- ------------------------------------------------------------------
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_alice::text, true);

  IF NOT public.has_permission_in_tenant('documents.manage', v_tenant1) THEN
    RAISE EXCEPTION 'setup broken: Alice lacks documents.manage in tenant1';
  END IF;
  IF NOT public.has_permission_in_tenant('referral.plan.manage', v_tenant1) THEN
    RAISE EXCEPTION 'setup broken: Alice lacks referral.plan.manage in tenant1';
  END IF;

  INSERT INTO public.documents(tenant_id, name, file_type)
    VALUES (v_tenant1, 'Alice doc', 'pdf') RETURNING id INTO v_doc_id;
  INSERT INTO public.referral_units(tenant_id, code, name)
    VALUES (v_tenant1, 'U-A', 'Unit A') RETURNING id INTO v_unit_id;
  INSERT INTO public.referral_plans(tenant_id, unit_id, code, title)
    VALUES (v_tenant1, v_unit_id, 'P-A', 'Plan A') RETURNING id INTO v_plan_id;
  INSERT INTO public.referral_activities(tenant_id, plan_id, unit_id, title)
    VALUES (v_tenant1, v_plan_id, v_unit_id, 'Activity A') RETURNING id INTO v_act_id;

  UPDATE public.documents SET name='Alice doc updated' WHERE id=v_doc_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'Alice UPDATE documents rows=% expected 1', v_rows; END IF;

  UPDATE public.referral_plans SET title='Plan A updated' WHERE id=v_plan_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'Alice UPDATE referral_plans rows=% expected 1', v_rows; END IF;

  DELETE FROM public.referral_activities WHERE id=v_act_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'Alice DELETE referral_activities rows=% expected 1', v_rows; END IF;

  RESET ROLE;

  -- ------------------------------------------------------------------
  -- 2. BOB (unauthorized) — INSERT rejected; UPDATE/DELETE affect 0.
  -- ------------------------------------------------------------------
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_bob::text, true);

  IF public.has_permission_in_tenant('documents.manage', v_tenant1) THEN
    RAISE EXCEPTION 'setup broken: Bob unexpectedly has documents.manage';
  END IF;

  v_ok := false;
  BEGIN
    INSERT INTO public.documents(tenant_id, name, file_type)
      VALUES (v_tenant1, 'Bob doc', 'pdf');
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'Bob INSERT documents must be rejected'; END IF;

  v_ok := false;
  BEGIN
    INSERT INTO public.referral_plans(tenant_id, code, title)
      VALUES (v_tenant1, 'P-B', 'Plan B');
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'Bob INSERT referral_plans must be rejected'; END IF;

  v_ok := false;
  BEGIN
    INSERT INTO public.referral_units(tenant_id, code, name)
      VALUES (v_tenant1, 'U-B', 'Unit B');
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'Bob INSERT referral_units must be rejected'; END IF;

  UPDATE public.documents SET name='hijack' WHERE id=v_doc_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Bob UPDATE documents rows=% expected 0', v_rows; END IF;

  UPDATE public.referral_plans SET title='hijack' WHERE id=v_plan_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Bob UPDATE referral_plans rows=% expected 0', v_rows; END IF;

  DELETE FROM public.documents WHERE id=v_doc_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Bob DELETE documents rows=% expected 0', v_rows; END IF;

  DELETE FROM public.referral_plans WHERE id=v_plan_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Bob DELETE referral_plans rows=% expected 0', v_rows; END IF;

  DELETE FROM public.referral_units WHERE id=v_unit_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Bob DELETE referral_units rows=% expected 0', v_rows; END IF;

  RESET ROLE;

  -- ------------------------------------------------------------------
  -- 3. ALICE cross-tenant — writes into tenant2 must fail WITH CHECK.
  -- ------------------------------------------------------------------
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_alice::text, true);

  v_ok := false;
  BEGIN
    INSERT INTO public.documents(tenant_id, name, file_type)
      VALUES (v_tenant2, 'cross-tenant doc', 'pdf');
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'Alice INSERT documents cross-tenant must be rejected'; END IF;

  v_ok := false;
  BEGIN
    INSERT INTO public.referral_plans(tenant_id, code, title)
      VALUES (v_tenant2, 'P-X', 'cross-tenant plan');
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'Alice INSERT referral_plans cross-tenant must be rejected'; END IF;

  v_ok := false;
  BEGIN
    INSERT INTO public.referral_units(tenant_id, code, name)
      VALUES (v_tenant2, 'U-X', 'cross-tenant unit');
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'Alice INSERT referral_units cross-tenant must be rejected'; END IF;

  RESET ROLE;

  RAISE NOTICE 'RLS behavior test PASS';
END
$suite$;

ROLLBACK;
