-- Membership helpers and SELECT policy must recognize user_profiles.id.

BEGIN;

DO $suite$
DECLARE
  def text;
  pol text;
BEGIN
  SELECT pg_get_functiondef('public.has_tenant_membership(uuid)'::regprocedure) INTO def;
  IF def IS NULL OR def NOT LIKE '%current_application_user_id%' THEN
    RAISE EXCEPTION 'has_tenant_membership must use current_application_user_id';
  END IF;

  SELECT pg_get_functiondef('public.current_tenant_ids()'::regprocedure) INTO def;
  IF def IS NULL OR def NOT LIKE '%current_application_user_id%' THEN
    RAISE EXCEPTION 'current_tenant_ids must use current_application_user_id';
  END IF;

  SELECT pg_get_expr(qual, polrelid) INTO pol
  FROM pg_policy
  WHERE polrelid = 'public.organization_memberships'::regclass
    AND polname = 'memberships_select_self';

  IF pol IS NULL OR pol NOT LIKE '%current_application_user_id%' THEN
    RAISE EXCEPTION 'memberships_select_self must allow current_application_user_id, got %', pol;
  END IF;
END;
$suite$;

COMMIT;
