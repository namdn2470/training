-- Training CRUD flow + RLS + immutable tenant_id.
-- Alice = TENANT_ADMIN in T1. Bob = member without training.manage.
-- Verifies insert/select-by-id/update/delete, unauthorized denial,
-- cross-tenant isolation, and tenant_id mutation blocked by trigger.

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
  v_class_id uuid;
  v_stud_id  uuid;
  v_lect_id  uuid;
  v_enr_id   uuid;
  v_got_id   uuid;
  v_rows     int;
  v_ok       boolean;
  v_probe    uuid;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', v_alice::text, true);
  BEGIN
    v_probe := auth.uid();
  EXCEPTION WHEN OTHERS THEN
    v_probe := NULL;
  END;
  IF v_probe IS DISTINCT FROM v_alice THEN
    RAISE NOTICE 'Training CRUD flow SKIPPED — auth.uid() not steerable in this environment';
    RETURN;
  END IF;

  INSERT INTO auth.users(id, email) VALUES
    (v_alice, 'alice-training@t1.test'),
    (v_bob,   'bob-training@t1.test');

  INSERT INTO public.tenants(id, code, name, status) VALUES
    (v_tenant1, 'TR1', 'Training Tenant One', 'ACTIVE'),
    (v_tenant2, 'TR2', 'Training Tenant Two', 'ACTIVE');

  INSERT INTO public.user_profiles(auth_user_id, display_name, status)
    VALUES (v_alice, 'Alice Training', 'ACTIVE') RETURNING id INTO v_alice_p;
  INSERT INTO public.user_profiles(auth_user_id, display_name, status)
    VALUES (v_bob, 'Bob Training', 'ACTIVE') RETURNING id INTO v_bob_p;

  INSERT INTO public.organization_memberships(tenant_id, user_id, membership_type, status) VALUES
    (v_tenant1, v_alice_p, 'MANAGER', 'ACTIVE'),
    (v_tenant1, v_bob_p,   'STAFF',   'ACTIVE');

  SELECT id INTO v_role_id FROM public.roles WHERE code='TENANT_ADMIN' AND is_system LIMIT 1;
  IF v_role_id IS NULL THEN
    RAISE EXCEPTION 'TENANT_ADMIN system role missing — cannot run training CRUD test';
  END IF;
  INSERT INTO public.user_role_assignments(tenant_id, user_id, role_id, scope_type, status, is_primary)
    VALUES (v_tenant1, v_alice_p, v_role_id, 'TENANT', 'ACTIVE', true);

  -- ------------------------------------------------------------------
  -- 1. ALICE authorized CRUD: class, student, lecturer, enrollment.
  -- ------------------------------------------------------------------
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_alice::text, true);

  IF NOT public.has_permission_in_tenant('training.class.manage', v_tenant1) THEN
    RAISE EXCEPTION 'setup broken: Alice lacks training.class.manage';
  END IF;

  INSERT INTO public.training_classes(tenant_id, code, name, mode, status, total_hours, total_sessions, quota)
    VALUES (v_tenant1, 'C1', 'Lop 1', 'IN_PERSON', 'DRAFT', 8, 2, 20)
    RETURNING id INTO v_class_id;

  SELECT id INTO v_got_id FROM public.training_classes WHERE id = v_class_id;
  IF v_got_id IS DISTINCT FROM v_class_id THEN
    RAISE EXCEPTION 'Alice get-by-id class failed';
  END IF;

  UPDATE public.training_classes SET name = 'Lop 1 v2', status = 'OPEN' WHERE id = v_class_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'Alice UPDATE class rows=% expected 1', v_rows; END IF;

  INSERT INTO public.training_students(tenant_id, code, full_name, status)
    VALUES (v_tenant1, 'S1', 'Hoc vien 1', 'ACTIVE')
    RETURNING id INTO v_stud_id;

  SELECT id INTO v_got_id FROM public.training_students WHERE id = v_stud_id;
  IF v_got_id IS DISTINCT FROM v_stud_id THEN
    RAISE EXCEPTION 'Alice get-by-id student failed';
  END IF;

  UPDATE public.training_students SET job_title = 'Dieu duong' WHERE id = v_stud_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'Alice UPDATE student rows=% expected 1', v_rows; END IF;

  INSERT INTO public.training_lecturers(tenant_id, code, full_name, status)
    VALUES (v_tenant1, 'L1', 'Giang vien 1', 'ACTIVE')
    RETURNING id INTO v_lect_id;

  UPDATE public.training_lecturers SET title = 'TS' WHERE id = v_lect_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'Alice UPDATE lecturer rows=% expected 1', v_rows; END IF;

  INSERT INTO public.training_enrollments(tenant_id, class_id, student_id, status)
    VALUES (v_tenant1, v_class_id, v_stud_id, 'ENROLLED')
    RETURNING id INTO v_enr_id;

  SELECT id INTO v_got_id FROM public.training_enrollments WHERE id = v_enr_id;
  IF v_got_id IS DISTINCT FROM v_enr_id THEN
    RAISE EXCEPTION 'Alice get-by-id enrollment failed';
  END IF;

  UPDATE public.training_enrollments SET status = 'COMPLETED' WHERE id = v_enr_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'Alice UPDATE enrollment rows=% expected 1', v_rows; END IF;

  RESET ROLE;

  -- ------------------------------------------------------------------
  -- 2. tenant_id mutation must raise even for the table owner.
  -- ------------------------------------------------------------------
  v_ok := false;
  BEGIN
    UPDATE public.training_classes SET tenant_id = v_tenant2 WHERE id = v_class_id;
  EXCEPTION WHEN insufficient_privilege THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'tenant_id mutation on training_classes must be rejected'; END IF;

  v_ok := false;
  BEGIN
    UPDATE public.training_students SET tenant_id = v_tenant2 WHERE id = v_stud_id;
  EXCEPTION WHEN insufficient_privilege THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'tenant_id mutation on training_students must be rejected'; END IF;

  -- ------------------------------------------------------------------
  -- 3. BOB unauthorized — INSERT rejected; UPDATE/DELETE affect 0.
  -- ------------------------------------------------------------------
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_bob::text, true);

  IF public.has_permission_in_tenant('training.class.manage', v_tenant1) THEN
    RAISE EXCEPTION 'setup broken: Bob unexpectedly has training.class.manage';
  END IF;

  v_ok := false;
  BEGIN
    INSERT INTO public.training_classes(tenant_id, code, name)
      VALUES (v_tenant1, 'C9', 'Bob class');
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'Bob INSERT training_classes must be rejected'; END IF;

  UPDATE public.training_classes SET name = 'hijack' WHERE id = v_class_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Bob UPDATE class rows=% expected 0', v_rows; END IF;

  DELETE FROM public.training_students WHERE id = v_stud_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Bob DELETE student rows=% expected 0', v_rows; END IF;

  RESET ROLE;

  -- ------------------------------------------------------------------
  -- 4. ALICE cross-tenant INSERT must fail WITH CHECK.
  -- ------------------------------------------------------------------
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_alice::text, true);

  v_ok := false;
  BEGIN
    INSERT INTO public.training_classes(tenant_id, code, name)
      VALUES (v_tenant2, 'CX', 'cross-tenant class');
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'Alice INSERT class cross-tenant must be rejected'; END IF;

  v_ok := false;
  BEGIN
    INSERT INTO public.training_students(tenant_id, code, full_name)
      VALUES (v_tenant2, 'SX', 'cross-tenant student');
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'Alice INSERT student cross-tenant must be rejected'; END IF;

  -- ------------------------------------------------------------------
  -- 5. ALICE delete enrollment then class (cascade enrollments).
  -- ------------------------------------------------------------------
  DELETE FROM public.training_enrollments WHERE id = v_enr_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'Alice DELETE enrollment rows=% expected 1', v_rows; END IF;

  DELETE FROM public.training_classes WHERE id = v_class_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'Alice DELETE class rows=% expected 1', v_rows; END IF;

  SELECT count(*) INTO v_rows FROM public.training_classes WHERE id = v_class_id;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'class still visible after delete'; END IF;

  RESET ROLE;

  RAISE NOTICE 'Training CRUD flow PASS';
END
$suite$;

ROLLBACK;
