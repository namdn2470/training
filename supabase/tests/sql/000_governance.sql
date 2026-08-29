-- Governance assertions runnable against any BE-0.4+ database.
-- Each block raises an exception if the invariant fails.

-- 1. No GRANT ALL to anon or authenticated on public tables.
DO $$
DECLARE bad text;
BEGIN
  SELECT string_agg(grantee || ':' || table_name, ', ') INTO bad
  FROM information_schema.role_table_grants
  WHERE table_schema = 'public'
    AND grantee IN ('anon','authenticated')
    AND privilege_type = 'ALL';
  IF bad IS NOT NULL THEN
    RAISE EXCEPTION 'GRANT ALL to anon/authenticated on: %', bad;
  END IF;
END $$;

-- 2. Every non-system public table must have RLS enabled.
DO $$
DECLARE bad text;
BEGIN
  SELECT string_agg(c.relname, ', ') INTO bad
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r'
    AND c.relrowsecurity = false;
  IF bad IS NOT NULL THEN
    RAISE EXCEPTION 'Public tables without RLS: %', bad;
  END IF;
END $$;

-- 3. No SECURITY DEFINER function executable by PUBLIC.
DO $$
DECLARE bad text;
BEGIN
  SELECT string_agg(p.proname, ', ') INTO bad
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.prosecdef = true
    AND has_function_privilege('public', p.oid, 'EXECUTE');
  IF bad IS NOT NULL THEN
    RAISE EXCEPTION 'SECURITY DEFINER functions executable by PUBLIC: %', bad;
  END IF;
END $$;
