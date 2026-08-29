
-- 1) role_grant_rules: restrict SELECT to identity role/permission viewers
DROP POLICY IF EXISTS role_grant_rules_select_authenticated ON public.role_grant_rules;
CREATE POLICY role_grant_rules_select_permissioned
  ON public.role_grant_rules
  FOR SELECT
  TO authenticated
  USING (
    public.has_permission('identity.role.read')
    OR public.has_permission('identity.role.manage')
    OR public.has_permission('identity.assignment.manage')
  );

-- 2) storage.objects documents_bucket_read: align with can_view_document
DROP POLICY IF EXISTS documents_bucket_read ON storage.objects;
CREATE POLICY documents_bucket_read
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND public.can_view_document(
      NULLIF((storage.foldername(name))[2], '')::uuid,
      NULLIF((storage.foldername(name))[1], '')::uuid
    )
  );

-- 3) SECURITY DEFINER function exposure: revoke EXECUTE from anon on all
--    public SD functions, and from authenticated on trigger + internal helpers.
DO $$
DECLARE
  r RECORD;
  sig TEXT;
BEGIN
  FOR r IN
    SELECT p.oid, p.proname, pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prosecdef = true
  LOOP
    sig := format('public.%I(%s)', r.proname, r.args);
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC', sig);
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM anon', sig);

    -- Trigger functions and internal helpers: not meant for direct RPC by users
    IF r.proname IN (
      'handle_new_user',
      'log_referral_activity_changes',
      'log_referral_activity_goal_link',
      'log_training_certificate_history'
    ) OR r.proname LIKE '\_%' ESCAPE '\' THEN
      EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM authenticated', sig);
    END IF;

    -- Always keep service_role able to execute
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', sig);
  END LOOP;
END $$;
