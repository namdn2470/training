-- BE-1.6 assertions — background jobs, schedules, workers.
-- Runs against a rebuilt database with seeds applied. Uses raise_exception on failure.

do $$
declare v_count int;
begin
  -- 1) Core tables exist
  perform 1 from information_schema.tables where table_schema='public' and table_name='background_jobs';
  if not found then raise exception 'background_jobs table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='background_job_attempts';
  if not found then raise exception 'background_job_attempts table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='background_job_types';
  if not found then raise exception 'background_job_types table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='background_schedules';
  if not found then raise exception 'background_schedules table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='background_schedule_firings';
  if not found then raise exception 'background_schedule_firings table missing'; end if;
  perform 1 from information_schema.tables where table_schema='public' and table_name='background_workers';
  if not found then raise exception 'background_workers table missing'; end if;

  -- 2) RLS enabled on background_jobs
  select count(*) into v_count from pg_class c
    join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and c.relname='background_jobs' and c.relrowsecurity=true;
  if v_count <> 1 then raise exception 'background_jobs must have RLS enabled'; end if;

  -- 3) Trusted writers are SECURITY DEFINER with locked search_path
  perform 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='enqueue_background_job'
      and p.prosecdef=true and 'search_path=public' = ANY(p.proconfig);
  if not found then raise exception 'enqueue_background_job must be SECURITY DEFINER with search_path=public'; end if;

  -- 4) Read RPCs exist
  perform 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='get_background_jobs';
  if not found then raise exception 'get_background_jobs RPC missing'; end if;
  perform 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='get_background_job_registry';
  if not found then raise exception 'get_background_job_registry RPC missing'; end if;

  -- 5) Core platform job types seeded
  select count(*) into v_count from public.background_job_types
    where job_key in ('platform.schedule.materialize.v1','platform.jobs.recover-stale.v1',
                      'platform.outbox.dispatch.v1','platform.audit.verify.v1');
  if v_count < 4 then raise exception 'core platform job types must be seeded (found %)', v_count; end if;

  -- 6) Immutable envelope trigger installed
  perform 1 from pg_trigger t
    join pg_class c on c.oid=t.tgrelid
    join pg_namespace n on n.oid=c.relnamespace
   where n.nspname='public' and c.relname='background_jobs'
     and t.tgname like '%immutable%' and t.tgenabled <> 'D';
  if not found then raise exception 'background_jobs envelope-immutable trigger missing'; end if;

  -- 7) outbox_model_version-style constant for background jobs
  perform 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='background_job_model_version';
  if not found then raise exception 'background_job_model_version() missing'; end if;

  -- 8) PUBLIC has no INSERT/UPDATE/DELETE on background_jobs
  select count(*) into v_count from information_schema.role_table_grants
   where table_schema='public' and table_name='background_jobs'
     and grantee='PUBLIC' and privilege_type in ('INSERT','UPDATE','DELETE');
  if v_count > 0 then raise exception 'PUBLIC must not have write on background_jobs'; end if;

  raise notice 'BE-1.6 background job assertions PASSED';
end $$;
