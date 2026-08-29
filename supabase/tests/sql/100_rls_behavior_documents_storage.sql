-- Behavioral RLS regression for the `documents` storage bucket.
-- Verifies that INSERT / UPDATE / DELETE on storage.objects and SELECT gating
-- follow the documented policies:
--   * INSERT / UPDATE / DELETE → has_permission_in_tenant('documents.manage', <tenant>)
--   * SELECT                   → can_view_document(<doc_id>, <tenant>)
-- Object path convention: `<tenant_id>/<document_id>/<filename>`.
--
-- Actors:
--   ALICE — TENANT_ADMIN in T1 (documents.manage + documents.read).
--   BOB   — no assignment; gains SELECT on one doc via document_shares(USER).
--   CAROL — no assignment and no share (baseline unauthorized).
--
-- Skips cleanly when auth.uid() is not steerable (e.g. real Supabase env).

BEGIN;

DO $suite$
DECLARE
  v_t1        uuid := gen_random_uuid();
  v_t2        uuid := gen_random_uuid();
  v_alice     uuid := '33333333-3333-3333-3333-333333333333';
  v_bob       uuid := '44444444-4444-4444-4444-444444444444';
  v_carol     uuid := '55555555-5555-5555-5555-555555555555';
  v_alice_p   uuid;
  v_bob_p     uuid;
  v_carol_p   uuid;
  v_role_id   uuid;
  v_doc_a     uuid;   -- doc in T1 shared with Bob
  v_doc_b     uuid;   -- doc in T1 NOT shared with Bob
  v_path_a    text;
  v_path_b    text;
  v_path_x    text;   -- cross-tenant path
  v_rows      int;
  v_ok        boolean;
  v_probe     uuid;
BEGIN
  -- Probe steerability of auth.uid()
  PERFORM set_config('request.jwt.claim.sub', v_alice::text, true);
  BEGIN
    v_probe := auth.uid();
  EXCEPTION WHEN OTHERS THEN
    v_probe := NULL;
  END;
  IF v_probe IS DISTINCT FROM v_alice THEN
    RAISE NOTICE 'documents-bucket behavior test SKIPPED — auth.uid() not steerable';
    RETURN;
  END IF;

  -- Guard: skip if storage schema isn't present (e.g. unrelated local env).
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'objects'
  ) THEN
    RAISE NOTICE 'documents-bucket behavior test SKIPPED — storage.objects missing';
    RETURN;
  END IF;

  -- ------------------------------------------------------------------
  -- Fixture (superuser context; RLS bypassed for table owner).
  -- ------------------------------------------------------------------
  INSERT INTO auth.users(id, email) VALUES
    (v_alice, 'alice-storage@t1.test'),
    (v_bob,   'bob-storage@t1.test'),
    (v_carol, 'carol-storage@t1.test');

  INSERT INTO public.tenants(id, code, name, status) VALUES
    (v_t1, 'ST1', 'Storage Tenant 1', 'ACTIVE'),
    (v_t2, 'ST2', 'Storage Tenant 2', 'ACTIVE');

  INSERT INTO public.user_profiles(auth_user_id, display_name, status)
    VALUES (v_alice, 'Alice', 'ACTIVE') RETURNING id INTO v_alice_p;
  INSERT INTO public.user_profiles(auth_user_id, display_name, status)
    VALUES (v_bob, 'Bob', 'ACTIVE') RETURNING id INTO v_bob_p;
  INSERT INTO public.user_profiles(auth_user_id, display_name, status)
    VALUES (v_carol, 'Carol', 'ACTIVE') RETURNING id INTO v_carol_p;

  INSERT INTO public.organization_memberships(tenant_id, user_id, membership_type, status) VALUES
    (v_t1, v_alice_p, 'MANAGER', 'ACTIVE'),
    (v_t1, v_bob_p,   'STAFF',   'ACTIVE'),
    (v_t1, v_carol_p, 'STAFF',   'ACTIVE');

  SELECT id INTO v_role_id FROM public.roles WHERE code='TENANT_ADMIN' AND is_system LIMIT 1;
  IF v_role_id IS NULL THEN
    RAISE EXCEPTION 'TENANT_ADMIN system role missing';
  END IF;
  INSERT INTO public.user_role_assignments(tenant_id, user_id, role_id, scope_type, status, is_primary)
    VALUES (v_t1, v_alice_p, v_role_id, 'TENANT', 'ACTIVE', true);

  INSERT INTO public.documents(tenant_id, name, file_type)
    VALUES (v_t1, 'Storage doc A', 'pdf') RETURNING id INTO v_doc_a;
  INSERT INTO public.documents(tenant_id, name, file_type)
    VALUES (v_t1, 'Storage doc B', 'pdf') RETURNING id INTO v_doc_b;

  -- Share doc A with Bob (USER subject: subject_id is auth.uid()).
  INSERT INTO public.document_shares(tenant_id, document_id, subject_type, subject_id, permission)
    VALUES (v_t1, v_doc_a, 'USER', v_bob, 'VIEW');

  v_path_a := v_t1::text || '/' || v_doc_a::text || '/a.pdf';
  v_path_b := v_t1::text || '/' || v_doc_b::text || '/b.pdf';
  v_path_x := v_t2::text || '/' || gen_random_uuid()::text || '/x.pdf';

  -- ------------------------------------------------------------------
  -- 1. ALICE — documents.manage in T1 → all writes succeed, SELECT works.
  -- ------------------------------------------------------------------
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_alice::text, true);

  INSERT INTO storage.objects(bucket_id, name) VALUES ('documents', v_path_a);
  INSERT INTO storage.objects(bucket_id, name) VALUES ('documents', v_path_b);

  UPDATE storage.objects SET updated_at = now() WHERE bucket_id='documents' AND name=v_path_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'Alice UPDATE storage.objects rows=% expected 1', v_rows; END IF;

  SELECT count(*) INTO v_rows FROM storage.objects
    WHERE bucket_id='documents' AND name IN (v_path_a, v_path_b);
  IF v_rows <> 2 THEN RAISE EXCEPTION 'Alice SELECT storage.objects rows=% expected 2', v_rows; END IF;

  -- Cross-tenant INSERT (Alice has no perm in T2) must be rejected.
  v_ok := false;
  BEGIN
    INSERT INTO storage.objects(bucket_id, name) VALUES ('documents', v_path_x);
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'Alice cross-tenant storage.objects INSERT must be rejected'; END IF;

  RESET ROLE;

  -- ------------------------------------------------------------------
  -- 2. BOB — no documents.manage; SELECT only via share on doc A.
  -- ------------------------------------------------------------------
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_bob::text, true);

  IF public.has_permission_in_tenant('documents.manage', v_t1) THEN
    RAISE EXCEPTION 'setup broken: Bob unexpectedly has documents.manage';
  END IF;

  -- SELECT: doc A is shared → visible; doc B is not → hidden.
  SELECT count(*) INTO v_rows FROM storage.objects
    WHERE bucket_id='documents' AND name=v_path_a;
  IF v_rows <> 1 THEN RAISE EXCEPTION 'Bob must SEE shared object (doc A), got %', v_rows; END IF;
  SELECT count(*) INTO v_rows FROM storage.objects
    WHERE bucket_id='documents' AND name=v_path_b;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Bob must NOT see unshared object (doc B), got %', v_rows; END IF;

  -- INSERT into either doc folder must be rejected (WITH CHECK on documents.manage).
  v_ok := false;
  BEGIN
    INSERT INTO storage.objects(bucket_id, name)
      VALUES ('documents', v_t1::text || '/' || v_doc_a::text || '/bob.pdf');
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'Bob INSERT into shared doc folder must be rejected (VIEW share ≠ write)'; END IF;

  v_ok := false;
  BEGIN
    INSERT INTO storage.objects(bucket_id, name)
      VALUES ('documents', v_t1::text || '/' || v_doc_b::text || '/bob.pdf');
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'Bob INSERT into unshared doc folder must be rejected'; END IF;

  -- UPDATE / DELETE gated by documents.manage: affect 0 rows even for shared object.
  UPDATE storage.objects SET updated_at = now()
    WHERE bucket_id='documents' AND name=v_path_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Bob UPDATE on shared object rows=% expected 0', v_rows; END IF;

  DELETE FROM storage.objects WHERE bucket_id='documents' AND name=v_path_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Bob DELETE on shared object rows=% expected 0', v_rows; END IF;

  DELETE FROM storage.objects WHERE bucket_id='documents' AND name=v_path_b;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Bob DELETE on unshared object rows=% expected 0', v_rows; END IF;

  RESET ROLE;

  -- ------------------------------------------------------------------
  -- 3. CAROL — no perms, no shares → baseline unauthorized.
  -- ------------------------------------------------------------------
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_carol::text, true);

  SELECT count(*) INTO v_rows FROM storage.objects WHERE bucket_id='documents';
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Carol must see 0 documents-bucket objects, got %', v_rows; END IF;

  v_ok := false;
  BEGIN
    INSERT INTO storage.objects(bucket_id, name) VALUES ('documents', v_path_a || '.carol');
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_ok := true;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'Carol INSERT must be rejected'; END IF;

  UPDATE storage.objects SET updated_at = now() WHERE bucket_id='documents' AND name=v_path_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Carol UPDATE rows=% expected 0', v_rows; END IF;

  DELETE FROM storage.objects WHERE bucket_id='documents' AND name=v_path_a;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows <> 0 THEN RAISE EXCEPTION 'Carol DELETE rows=% expected 0', v_rows; END IF;

  RESET ROLE;

  RAISE NOTICE 'documents-bucket behavior test PASS';
END
$suite$;

ROLLBACK;
