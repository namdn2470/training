-- BE-1.5 Transactional Outbox invariants
-- Read-only assertions. Run against a database with the BE-1.5 migration applied.
-- Uses DO blocks so failures RAISE with a specific message.

DO $$ BEGIN
  IF (SELECT public.outbox_model_version()) <> 1 THEN
    RAISE EXCEPTION 'outbox_model_version must be 1';
  END IF;
END $$;

-- Tables exist and have RLS forced
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'integration_event_types',
    'integration_outbox_events',
    'integration_delivery_attempts',
    'integration_consumer_inbox',
    'integration_aggregate_sequences'
  ] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
                    WHERE n.nspname='public' AND c.relname=t AND c.relrowsecurity AND c.relforcerowsecurity) THEN
      RAISE EXCEPTION 'RLS must be enabled AND forced on %', t;
    END IF;
  END LOOP;
END $$;

-- No INSERT/UPDATE/DELETE grants on outbox for anon/authenticated
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.role_table_grants
     WHERE table_schema='public' AND table_name='integration_outbox_events'
       AND grantee IN ('anon','authenticated')
       AND privilege_type IN ('INSERT','UPDATE','DELETE')
  ) THEN
    RAISE EXCEPTION 'outbox must not be writable by anon/authenticated';
  END IF;
END $$;

-- Immutable envelope trigger is present
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid
     WHERE c.relname='integration_outbox_events' AND t.tgname='trg_outbox_envelope_immutable'
  ) THEN
    RAISE EXCEPTION 'outbox envelope-immutable trigger missing';
  END IF;
END $$;

-- Trusted writer is SECURITY DEFINER with search_path locked
DO $$
DECLARE fn record;
BEGIN
  FOR fn IN
    SELECT p.proname, p.prosecdef, pg_get_functiondef(p.oid) AS def
      FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
     WHERE n.nspname='public' AND p.proname IN (
       'enqueue_integration_event','claim_integration_events',
       'complete_integration_event','fail_integration_event',
       'release_expired_integration_leases','replay_integration_event',
       'get_integration_events','get_integration_event',
       'get_integration_delivery_attempts','get_integration_statistics',
       'get_integration_event_registry'
     )
  LOOP
    IF NOT fn.prosecdef THEN
      RAISE EXCEPTION 'function % must be SECURITY DEFINER', fn.proname;
    END IF;
    IF fn.def NOT LIKE '%SET search_path%' THEN
      RAISE EXCEPTION 'function % must lock search_path', fn.proname;
    END IF;
  END LOOP;
END $$;

-- Registry seed present
DO $$ BEGIN
  IF (SELECT count(*) FROM public.integration_event_types
       WHERE type_code IN ('rbac.role.granted','rbac.role.revoked',
                           'rbac.role.suspended','rbac.role.resumed')
         AND version = 1 AND status='ACTIVE') <> 4 THEN
    RAISE EXCEPTION 'expected 4 seeded RBAC event contracts';
  END IF;
END $$;

-- Permissions present
DO $$ BEGIN
  IF (SELECT count(*) FROM public.permissions
       WHERE code IN ('integration.outbox.view','integration.outbox.view.tenant',
                      'integration.deadletter.view','integration.deadletter.replay',
                      'integration.registry.view')) <> 5 THEN
    RAISE EXCEPTION 'expected 5 integration permissions seeded';
  END IF;
END $$;

-- SYSTEM_ADMIN can replay
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.role_permissions rp
      JOIN public.roles r ON r.id=rp.role_id
      JOIN public.permissions p ON p.id=rp.permission_id
     WHERE r.code='SYSTEM_ADMIN' AND p.code='integration.deadletter.replay'
  ) THEN
    RAISE EXCEPTION 'SYSTEM_ADMIN must have integration.deadletter.replay';
  END IF;
END $$;

RAISE NOTICE 'BE-1.5 SQL invariants PASS';
