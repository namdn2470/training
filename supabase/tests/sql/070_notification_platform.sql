-- BE-1.7 assertions — notification platform (Turn A schema + Turn B1 hotfix).
-- Groups:
--   B1.1  Table existence + RLS
--   B1.2  Trusted RPC surface + SECURITY DEFINER + search_path lock
--   B1.3  Immutability / append-only triggers
--   B1.4  PUBLIC/anon revocations (post-hotfix)
--
-- Groups reserved for later turns (documented, NOT executed here — will be
-- added when B2/B3/B4 land):
--   B2   Repository adapter contracts    (Turn B2)
--   B3   Application services + hooks    (Turn B3)
--   B4   Provider runtime + delivery     (Turn B4)
--
-- Static-only (documented in Turn B1 notes, not runnable via SQL harness):
--   - Client-side helpers/DTOs are covered by Vitest suites, not SQL assertions.

do $$
declare v_count int;
begin
  -- ==================== B1.1 Table existence + RLS ====================


  perform 1 from information_schema.tables where table_schema='public' and table_name='notifications';
  if not found then raise exception 'B1.1: notifications table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='notification_recipients';
  if not found then raise exception 'B1.1: notification_recipients table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='notification_deliveries';
  if not found then raise exception 'B1.1: notification_deliveries table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='notification_delivery_attempts';
  if not found then raise exception 'B1.1: notification_delivery_attempts table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='notification_preferences';
  if not found then raise exception 'B1.1: notification_preferences table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='notification_tenant_policies';
  if not found then raise exception 'B1.1: notification_tenant_policies table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='notification_suppressions';
  if not found then raise exception 'B1.1: notification_suppressions table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='notification_types';
  if not found then raise exception 'B1.1: notification_types table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='notification_templates';
  if not found then raise exception 'B1.1: notification_templates table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='notification_template_versions';
  if not found then raise exception 'B1.1: notification_template_versions table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='notification_event_bindings';
  if not found then raise exception 'B1.1: notification_event_bindings table missing'; end if;

  select count(*) into v_count from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public'
      and c.relname in ('notifications','notification_recipients','notification_deliveries',
                        'notification_delivery_attempts','notification_preferences',
                        'notification_tenant_policies','notification_suppressions',
                        'notification_types','notification_templates',
                        'notification_template_versions','notification_event_bindings')
      and c.relrowsecurity=true;
  if v_count < 11 then
    raise exception 'B1.1: expected RLS enabled on all 11 notification tables (found %)', v_count;
  end if;

  -- ==================== B1.2 Trusted RPCs + SECURITY DEFINER ====================
  perform 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='create_notification'
      and p.prosecdef=true
      and exists (select 1 from unnest(p.proconfig) cfg where cfg like 'search_path=public%');
  if not found then raise exception 'B1.2: create_notification must be SECURITY DEFINER with locked search_path'; end if;

  perform 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='mark_notification_read' and p.prosecdef=true;
  if not found then raise exception 'B1.2: mark_notification_read must be SECURITY DEFINER'; end if;

  perform 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='notification_model_version';
  if not found then raise exception 'B1.2: notification_model_version() missing'; end if;

  perform 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='get_notifications' and p.prosecdef=true;
  if not found then raise exception 'B1.2: get_notifications must be SECURITY DEFINER'; end if;

  perform 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='upsert_notification_preference' and p.prosecdef=true;
  if not found then raise exception 'B1.2: upsert_notification_preference must be SECURITY DEFINER'; end if;

  -- ==================== B1.3 Immutability / append-only triggers ====================
  perform 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='notifications'
      and t.tgname like '%immutable%' and t.tgenabled <> 'D';
  if not found then raise exception 'B1.3: notifications envelope-immutable trigger missing'; end if;

  perform 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='notification_delivery_attempts'
      and t.tgname like '%append_only%' and t.tgenabled <> 'D';
  if not found then raise exception 'B1.3: notification_delivery_attempts append-only trigger missing'; end if;

  perform 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='notification_suppressions'
      and t.tgname like '%append_only%' and t.tgenabled <> 'D';
  if not found then raise exception 'B1.3: notification_suppressions append-only trigger missing'; end if;

  perform 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='notification_template_versions'
      and t.tgname like '%immutable%' and t.tgenabled <> 'D';
  if not found then raise exception 'B1.3: notification_template_versions immutable trigger missing'; end if;

  -- ==================== B1.4 PUBLIC/anon revocations (post-hotfix) ====================
  -- No table-level anon/authenticated grants: reads/writes go through SECURITY DEFINER RPCs.
  select count(*) into v_count from information_schema.role_table_grants
    where table_schema='public'
      and table_name in ('notifications','notification_recipients','notification_deliveries',
                         'notification_delivery_attempts','notification_preferences',
                         'notification_tenant_policies','notification_suppressions')
      and grantee in ('anon','authenticated');
  if v_count > 0 then
    raise exception 'B1.4: anon/authenticated must NOT have direct grants on notification tables (found %)', v_count;
  end if;

  -- Trigger functions and internal hash helpers: no default PUBLIC EXECUTE.
  select count(*) into v_count from information_schema.role_routine_grants
    where routine_schema='public'
      and routine_name in ('calculate_notification_payload_hash','calculate_notification_hash',
                           'notifications_enforce_immutable','notification_template_versions_enforce_immutable',
                           'notification_delivery_attempts_append_only',
                           'notification_suppressions_append_only','notification_tenant_policy_bootstrap')
      and grantee='PUBLIC';
  if v_count > 0 then
    raise exception 'B1.4: helper/trigger functions must not have PUBLIC EXECUTE (found %)', v_count;
  end if;

  -- create_notification: service_role only.
  select count(*) into v_count from information_schema.role_routine_grants
    where routine_schema='public' and routine_name='create_notification' and grantee='authenticated';
  if v_count > 0 then
    raise exception 'B1.4: create_notification must NOT be executable by authenticated';
  end if;

  raise notice 'BE-1.7 Turn B1 assertions passed (groups B1.1–B1.4).';
end $$;
