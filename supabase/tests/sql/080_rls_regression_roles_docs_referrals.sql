-- RLS regression tests for roles, documents, and referrals.
-- Pins the security fixes shipped for:
--   * role_grant_rules SELECT (must be permission-gated, not USING (true))
--   * documents / document_shares SELECT (must go through can_view_document)
--   * documents storage bucket read policy (must call can_view_document)
--   * referral_* tables (must be tenant + permission scoped)
-- Runs against a freshly rebuilt database; asserts schema/policy shape only.

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Every table under test has RLS enabled.
-- ---------------------------------------------------------------------------
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'role_grant_rules',
    'documents','document_shares',
    'referral_units','referral_plans','referral_plan_goals',
    'referral_activities','referral_recommendations'
  ]) LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname='public' AND c.relname=t AND c.relrowsecurity
    ) THEN
      RAISE EXCEPTION 'RLS must be enabled on public.%', t;
    END IF;
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 2. No policy under test may use USING (true) / WITH CHECK (true).
--    (Regression guard: role_grant_rules previously had USING (true).)
-- ---------------------------------------------------------------------------
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT tablename, policyname, qual, with_check
      FROM pg_policies
     WHERE schemaname='public'
       AND tablename IN (
         'role_grant_rules',
         'documents','document_shares',
         'referral_units','referral_plans','referral_plan_goals',
         'referral_activities','referral_recommendations'
       )
       AND cmd = 'SELECT'
  LOOP
    IF r.qual IS NULL OR btrim(r.qual) IN ('true','TRUE','(true)') THEN
      RAISE EXCEPTION 'Policy %.% is open (USING true) — forbidden', r.tablename, r.policyname;
    END IF;
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 3. role_grant_rules SELECT must be gated by an identity.* permission check.
-- ---------------------------------------------------------------------------
DO $$
DECLARE v_qual text;
BEGIN
  SELECT qual INTO v_qual FROM pg_policies
   WHERE schemaname='public' AND tablename='role_grant_rules' AND cmd='SELECT'
   LIMIT 1;
  IF v_qual IS NULL THEN
    RAISE EXCEPTION 'role_grant_rules is missing a SELECT policy';
  END IF;
  IF position('has_permission' IN v_qual) = 0
     OR position('identity.' IN v_qual) = 0 THEN
    RAISE EXCEPTION 'role_grant_rules SELECT must call has_permission on identity.*: %', v_qual;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 4. Documents & document_shares SELECT must use can_view_document.
--    (Keeps table policy in sync with sharing logic.)
-- ---------------------------------------------------------------------------
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT tablename, qual FROM pg_policies
     WHERE schemaname='public'
       AND tablename IN ('documents','document_shares')
       AND cmd='SELECT'
  LOOP
    IF r.qual IS NULL OR position('can_view_document' IN r.qual) = 0 THEN
      RAISE EXCEPTION 'Policy on public.% SELECT must delegate to can_view_document (got: %)', r.tablename, r.qual;
    END IF;
  END LOOP;
END $$;

-- can_view_document itself must exist and be SECURITY DEFINER with safe search_path.
DO $$
DECLARE v_secdef boolean; v_cfg text;
BEGIN
  SELECT p.prosecdef, array_to_string(p.proconfig,',')
    INTO v_secdef, v_cfg
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
   WHERE n.nspname='public' AND p.proname='can_view_document'
   LIMIT 1;
  IF v_secdef IS NULL THEN
    RAISE EXCEPTION 'public.can_view_document is missing';
  END IF;
  IF NOT v_secdef THEN
    RAISE EXCEPTION 'public.can_view_document must be SECURITY DEFINER';
  END IF;
  IF v_cfg IS NULL OR position('search_path=public' IN replace(v_cfg,' ','')) = 0 THEN
    RAISE EXCEPTION 'public.can_view_document must SET search_path = public (got: %)', v_cfg;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 5. Storage bucket "documents" read policy must delegate to can_view_document.
-- ---------------------------------------------------------------------------
DO $$
DECLARE v_qual text;
BEGIN
  SELECT qual INTO v_qual FROM pg_policies
   WHERE schemaname='storage' AND tablename='objects'
     AND policyname='documents_bucket_read'
   LIMIT 1;
  IF v_qual IS NULL THEN
    RAISE EXCEPTION 'storage.objects policy documents_bucket_read is missing';
  END IF;
  IF position('can_view_document' IN v_qual) = 0 THEN
    RAISE EXCEPTION 'documents_bucket_read must call can_view_document (got: %)', v_qual;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 6. Every referral_* SELECT policy must be tenant-scoped through has_permission_in_tenant.
-- ---------------------------------------------------------------------------
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT tablename, policyname, qual FROM pg_policies
     WHERE schemaname='public'
       AND tablename IN (
         'referral_units','referral_plans','referral_plan_goals',
         'referral_activities','referral_recommendations'
       )
       AND cmd='SELECT'
  LOOP
    IF r.qual IS NULL OR position('has_permission_in_tenant' IN r.qual) = 0 THEN
      RAISE EXCEPTION 'Policy %.% must call has_permission_in_tenant (got: %)',
        r.tablename, r.policyname, r.qual;
    END IF;
    IF position('tenant_id' IN r.qual) = 0 THEN
      RAISE EXCEPTION 'Policy %.% must reference tenant_id (got: %)',
        r.tablename, r.policyname, r.qual;
    END IF;
  END LOOP;
END $$;

-- Every referral_* write policy (INSERT/UPDATE/DELETE) must use referral.*.manage.
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT tablename, policyname, cmd, qual, with_check FROM pg_policies
     WHERE schemaname='public'
       AND tablename IN (
         'referral_units','referral_plans','referral_plan_goals',
         'referral_activities','referral_recommendations'
       )
       AND cmd IN ('INSERT','UPDATE','DELETE')
  LOOP
    IF coalesce(r.qual,'') || coalesce(r.with_check,'') !~ 'referral\.[a-z_]+\.manage' THEN
      RAISE EXCEPTION 'Write policy %.% (%) must gate on referral.*.manage (using=%, check=%)',
        r.tablename, r.policyname, r.cmd, r.qual, r.with_check;
    END IF;
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 7. anon must not hold any grants on the tables under test.
-- ---------------------------------------------------------------------------
DO $$
DECLARE t text;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'role_grant_rules',
    'documents','document_shares',
    'referral_units','referral_plans','referral_plan_goals',
    'referral_activities','referral_recommendations'
  ]) LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.role_table_grants
       WHERE table_schema='public' AND table_name=t AND grantee='anon'
    ) THEN
      RAISE EXCEPTION 'anon must not have grants on public.%', t;
    END IF;
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 8. Unauthenticated caller sees zero rows through the policies.
--    (auth.uid() is NULL under psql; has_permission_in_tenant returns false.)
-- ---------------------------------------------------------------------------
DO $$
DECLARE v_count int; t text;
BEGIN
  SET LOCAL role TO authenticated;
  FOR t IN SELECT unnest(ARRAY[
    'documents','document_shares',
    'referral_units','referral_plans','referral_plan_goals',
    'referral_activities','referral_recommendations',
    'role_grant_rules'
  ]) LOOP
    EXECUTE format('SELECT count(*) FROM public.%I', t) INTO v_count;
    IF v_count <> 0 THEN
      RAISE EXCEPTION 'Anonymous authenticated caller must see 0 rows in %, saw %', t, v_count;
    END IF;
  END LOOP;
  RESET role;
END $$;

ROLLBACK;
