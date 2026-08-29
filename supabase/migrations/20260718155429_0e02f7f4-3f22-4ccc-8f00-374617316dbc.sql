-- BE-1.6 Background Jobs, Scheduler & Worker Runtime Foundation
-- Stage: BE-1.6 | Risk: HIGH | Additive migration

CREATE TYPE public.background_job_category AS ENUM (
  'PLATFORM','INTEGRATION','AUDIT','SECURITY','NOTIFICATION','DOCUMENT',
  'REPORTING','TRAINING','REFERRAL','CERTIFICATE','AI','SEARCH',
  'MAINTENANCE','SYNCHRONIZATION'
);
CREATE TYPE public.background_job_status AS ENUM (
  'PENDING','SCHEDULED','BLOCKED','CLAIMED','RUNNING','RETRY','SUCCEEDED',
  'FAILED','CANCEL_REQUESTED','CANCELLED','DEAD_LETTER','EXPIRED'
);
CREATE TYPE public.background_job_priority AS ENUM ('LOW','NORMAL','HIGH','CRITICAL');
CREATE TYPE public.background_job_source_type AS ENUM (
  'APPLICATION','INTEGRATION_EVENT','SCHEDULE','OPERATOR','PARENT_JOB','SYSTEM'
);
CREATE TYPE public.background_job_classification AS ENUM (
  'PUBLIC','INTERNAL','CONFIDENTIAL','RESTRICTED'
);
CREATE TYPE public.background_attempt_status AS ENUM (
  'CLAIMED','RUNNING','SUCCEEDED','FAILED_RETRYABLE','FAILED_PERMANENT',
  'CANCELLED','TIMED_OUT','ABANDONED'
);
CREATE TYPE public.background_schedule_type AS ENUM ('CRON','INTERVAL','ONE_TIME');
CREATE TYPE public.background_schedule_misfire_policy AS ENUM ('SKIP','RUN_ONCE','CATCH_UP_BOUNDED');
CREATE TYPE public.background_schedule_overlap_policy AS ENUM (
  'ALLOW','SKIP_IF_RUNNING','QUEUE_AFTER_CURRENT','REPLACE_PENDING'
);
CREATE TYPE public.background_schedule_firing_status AS ENUM ('CREATED','SKIPPED','FAILED');
CREATE TYPE public.background_worker_status AS ENUM (
  'STARTING','ACTIVE','DRAINING','OFFLINE','STOPPED','UNHEALTHY'
);

CREATE OR REPLACE FUNCTION public.background_job_model_version()
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path=public
AS $$ SELECT 1 $$;

CREATE OR REPLACE FUNCTION public.redact_background_job_json(p jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path=public
AS $$ SELECT public.redact_sensitive_json(COALESCE(p,'{}'::jsonb)) $$;

CREATE OR REPLACE FUNCTION public.canonicalize_background_job_json(p jsonb)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public
AS $$ SELECT public.canonicalize_audit_json(COALESCE(p,'{}'::jsonb)) $$;

CREATE OR REPLACE FUNCTION public.calculate_background_job_payload_hash(p jsonb)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public,extensions
AS $$ SELECT encode(extensions.digest(public.canonicalize_audit_json(public.redact_sensitive_json(COALESCE(p,'{}'::jsonb))), 'sha256'), 'hex') $$;

CREATE OR REPLACE FUNCTION public.validate_background_cron_expression(p_expr text)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path=public
AS $$
DECLARE parts text[]; part text; i int; range_lo int; range_hi int;
  bounds int[][] := ARRAY[ARRAY[0,59],ARRAY[0,23],ARRAY[1,31],ARRAY[1,12],ARRAY[0,6]];
  tok text;
BEGIN
  IF p_expr IS NULL OR length(p_expr) = 0 OR length(p_expr) > 200 THEN RETURN false; END IF;
  IF p_expr !~ '^[0-9\*\-\,/[:space:]]+$' THEN RETURN false; END IF;
  parts := regexp_split_to_array(btrim(p_expr), '\s+');
  IF array_length(parts,1) <> 5 THEN RETURN false; END IF;
  FOR i IN 1..5 LOOP
    part := parts[i]; range_lo := bounds[i][1]; range_hi := bounds[i][2];
    IF part = '*' THEN CONTINUE; END IF;
    IF part ~ '^\*/[0-9]+$' THEN
      IF (split_part(part,'/',2))::int <= 0 THEN RETURN false; END IF;
      CONTINUE;
    END IF;
    FOREACH tok IN ARRAY string_to_array(part, ',') LOOP
      IF tok ~ '^[0-9]+$' THEN
        IF tok::int < range_lo OR tok::int > range_hi THEN RETURN false; END IF;
      ELSIF tok ~ '^[0-9]+-[0-9]+$' THEN
        IF (split_part(tok,'-',1))::int < range_lo OR (split_part(tok,'-',2))::int > range_hi
           OR (split_part(tok,'-',1))::int > (split_part(tok,'-',2))::int THEN RETURN false; END IF;
      ELSE RETURN false;
      END IF;
    END LOOP;
  END LOOP;
  RETURN true;
END $$;

CREATE TABLE public.background_job_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_name text NOT NULL,
  job_version integer NOT NULL CHECK (job_version > 0),
  job_key text NOT NULL,
  category public.background_job_category NOT NULL,
  description text,
  input_schema_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  output_schema_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  input_schema_hash text NOT NULL,
  output_schema_hash text NOT NULL,
  payload_classification public.background_job_classification NOT NULL DEFAULT 'INTERNAL',
  default_priority public.background_job_priority NOT NULL DEFAULT 'NORMAL',
  default_queue text NOT NULL DEFAULT 'default',
  default_timeout_seconds integer NOT NULL DEFAULT 300 CHECK (default_timeout_seconds > 0 AND default_timeout_seconds <= 7200),
  default_max_attempts integer NOT NULL DEFAULT 5 CHECK (default_max_attempts BETWEEN 1 AND 50),
  initial_retry_delay_seconds integer NOT NULL DEFAULT 30 CHECK (initial_retry_delay_seconds > 0),
  max_retry_delay_seconds integer NOT NULL DEFAULT 3600 CHECK (max_retry_delay_seconds > 0),
  lease_seconds integer NOT NULL DEFAULT 300 CHECK (lease_seconds BETWEEN 30 AND 1800),
  heartbeat_interval_seconds integer NOT NULL DEFAULT 30 CHECK (heartbeat_interval_seconds > 0),
  max_concurrency_global integer NOT NULL DEFAULT 10 CHECK (max_concurrency_global > 0),
  max_concurrency_per_tenant integer NOT NULL DEFAULT 5 CHECK (max_concurrency_per_tenant > 0),
  max_concurrency_per_facility integer,
  is_active boolean NOT NULL DEFAULT true,
  is_internal boolean NOT NULL DEFAULT false,
  supports_cancellation boolean NOT NULL DEFAULT true,
  supports_progress boolean NOT NULL DEFAULT false,
  contains_sensitive_data boolean NOT NULL DEFAULT false,
  handler_contract_version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT background_job_types_name_ck CHECK (job_name ~ '^[a-z][a-z0-9\.\-]{1,158}[a-z0-9]$'),
  CONSTRAINT background_job_types_queue_ck CHECK (default_queue ~ '^[a-z0-9][a-z0-9\.\-_]{0,79}$'),
  CONSTRAINT background_job_types_key_ck CHECK (job_key = job_name || '.v' || job_version),
  CONSTRAINT background_job_types_key_len_ck CHECK (length(job_key) <= 160),
  UNIQUE(job_name, job_version),
  UNIQUE(job_key)
);
GRANT SELECT ON public.background_job_types TO authenticated;
GRANT ALL ON public.background_job_types TO service_role;
ALTER TABLE public.background_job_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.background_job_types FORCE ROW LEVEL SECURITY;
CREATE POLICY bg_types_read ON public.background_job_types FOR SELECT TO authenticated
  USING (public.has_permission('background.registry.read'));

CREATE TABLE public.background_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid,
  facility_id uuid,
  department_id uuid,
  job_type_id uuid NOT NULL REFERENCES public.background_job_types(id),
  job_name text NOT NULL,
  job_version integer NOT NULL,
  job_key text NOT NULL,
  job_category public.background_job_category NOT NULL,
  queue_name text NOT NULL DEFAULT 'default',
  priority public.background_job_priority NOT NULL DEFAULT 'NORMAL',
  status public.background_job_status NOT NULL DEFAULT 'PENDING',
  aggregate_type text,
  aggregate_id uuid,
  aggregate_version bigint,
  subject_type text,
  subject_id uuid,
  parent_job_id uuid,
  root_job_id uuid,
  dependency_mode text,
  correlation_id uuid,
  causation_id uuid,
  request_id text,
  trace_id text,
  source_type public.background_job_source_type NOT NULL DEFAULT 'APPLICATION',
  source_id text,
  source_event_id uuid,
  source_schedule_id uuid,
  replayed_from_job_id uuid,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  headers jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  payload_hash text NOT NULL,
  job_hash text NOT NULL,
  idempotency_key text,
  deduplication_key text,
  scheduled_for timestamptz,
  available_at timestamptz NOT NULL DEFAULT now(),
  deadline_at timestamptz,
  claimed_at timestamptz,
  lease_expires_at timestamptz,
  lease_version bigint NOT NULL DEFAULT 0,
  claimed_by_worker_id uuid,
  started_at timestamptz,
  completed_at timestamptz,
  failed_at timestamptz,
  cancelled_at timestamptz,
  dead_lettered_at timestamptz,
  attempt_count integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 5,
  progress_percent integer,
  progress_message text,
  last_error_code text,
  last_error_summary text,
  result_summary jsonb,
  result_hash text,
  authorization_model_version integer NOT NULL DEFAULT 1,
  audit_model_version integer NOT NULL DEFAULT 1,
  outbox_model_version integer NOT NULL DEFAULT 1,
  job_model_version integer NOT NULL DEFAULT 1,
  created_by_user_id uuid,
  created_by_auth_user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT bg_jobs_idem_len_ck CHECK (idempotency_key IS NULL OR length(idempotency_key) <= 200),
  CONSTRAINT bg_jobs_dedup_len_ck CHECK (deduplication_key IS NULL OR length(deduplication_key) <= 200),
  CONSTRAINT bg_jobs_progress_ck CHECK (progress_percent IS NULL OR (progress_percent BETWEEN 0 AND 100)),
  CONSTRAINT bg_jobs_payload_size_ck CHECK (pg_column_size(payload) <= 65536),
  CONSTRAINT bg_jobs_headers_size_ck CHECK (pg_column_size(headers) <= 8192),
  CONSTRAINT bg_jobs_metadata_size_ck CHECK (pg_column_size(metadata) <= 16384),
  CONSTRAINT bg_jobs_result_size_ck CHECK (result_summary IS NULL OR pg_column_size(result_summary) <= 16384),
  CONSTRAINT bg_jobs_progress_msg_ck CHECK (progress_message IS NULL OR length(progress_message) <= 500),
  CONSTRAINT bg_jobs_error_summary_ck CHECK (last_error_summary IS NULL OR length(last_error_summary) <= 500)
);
CREATE UNIQUE INDEX bg_jobs_idempotency_uidx ON public.background_jobs (tenant_id, job_key, idempotency_key)
  WHERE idempotency_key IS NOT NULL;
CREATE UNIQUE INDEX bg_jobs_source_event_binding_uidx ON public.background_jobs (source_event_id, job_key)
  WHERE source_event_id IS NOT NULL;
CREATE INDEX bg_jobs_claim_idx ON public.background_jobs (status, available_at, priority, created_at)
  WHERE status IN ('PENDING','RETRY');
CREATE INDEX bg_jobs_queue_idx ON public.background_jobs (queue_name, status, available_at);
CREATE INDEX bg_jobs_tenant_idx ON public.background_jobs (tenant_id, status, created_at DESC);
CREATE INDEX bg_jobs_tenant_key_idx ON public.background_jobs (tenant_id, job_key, created_at DESC);
CREATE INDEX bg_jobs_aggregate_idx ON public.background_jobs (tenant_id, aggregate_type, aggregate_id, created_at);
CREATE INDEX bg_jobs_corr_idx ON public.background_jobs (correlation_id);
CREATE INDEX bg_jobs_source_event_idx ON public.background_jobs (source_event_id);
CREATE INDEX bg_jobs_source_sched_idx ON public.background_jobs (source_schedule_id);
CREATE INDEX bg_jobs_worker_idx ON public.background_jobs (claimed_by_worker_id);
CREATE INDEX bg_jobs_lease_idx ON public.background_jobs (lease_expires_at)
  WHERE status IN ('CLAIMED','RUNNING','CANCEL_REQUESTED');

GRANT SELECT ON public.background_jobs TO authenticated;
GRANT ALL ON public.background_jobs TO service_role;
ALTER TABLE public.background_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.background_jobs FORCE ROW LEVEL SECURITY;
CREATE POLICY bg_jobs_read ON public.background_jobs FOR SELECT TO authenticated
  USING (
    public.has_permission('background.job.read')
    OR (tenant_id IS NOT NULL AND public.has_permission_in_tenant('background.job.read', tenant_id))
  );

CREATE OR REPLACE FUNCTION public.background_jobs_enforce_immutable()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'background_jobs_no_delete' USING ERRCODE='42501';
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.id <> OLD.id
       OR NEW.job_type_id <> OLD.job_type_id
       OR NEW.job_key <> OLD.job_key
       OR NEW.job_category <> OLD.job_category
       OR NEW.job_hash <> OLD.job_hash
       OR NEW.payload_hash <> OLD.payload_hash
       OR NEW.payload::text <> OLD.payload::text
       OR COALESCE(NEW.tenant_id::text,'') <> COALESCE(OLD.tenant_id::text,'')
       OR COALESCE(NEW.aggregate_type,'') <> COALESCE(OLD.aggregate_type,'')
       OR COALESCE(NEW.aggregate_id::text,'') <> COALESCE(OLD.aggregate_id::text,'')
       OR COALESCE(NEW.idempotency_key,'') <> COALESCE(OLD.idempotency_key,'')
       OR NEW.job_model_version <> OLD.job_model_version
       OR NEW.created_at <> OLD.created_at
    THEN
      RAISE EXCEPTION 'background_jobs_envelope_is_immutable' USING ERRCODE='42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER bg_jobs_immutable_trg
  BEFORE UPDATE OR DELETE ON public.background_jobs
  FOR EACH ROW EXECUTE FUNCTION public.background_jobs_enforce_immutable();

CREATE TABLE public.background_job_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.background_jobs(id) ON DELETE RESTRICT,
  tenant_id uuid,
  attempt_number integer NOT NULL,
  worker_id uuid,
  worker_instance_id text,
  lease_version bigint NOT NULL DEFAULT 0,
  status public.background_attempt_status NOT NULL DEFAULT 'CLAIMED',
  started_at timestamptz,
  heartbeat_at timestamptz,
  finished_at timestamptz,
  duration_ms integer,
  timeout_seconds integer,
  result_code text,
  result_summary jsonb,
  result_hash text,
  error_code text,
  error_summary text,
  retry_after timestamptz,
  exit_signal text,
  runtime_name text,
  runtime_version text,
  host_fingerprint text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(job_id, attempt_number),
  CONSTRAINT bg_attempts_result_size_ck CHECK (result_summary IS NULL OR pg_column_size(result_summary) <= 16384),
  CONSTRAINT bg_attempts_err_len_ck CHECK (error_summary IS NULL OR length(error_summary) <= 500)
);
CREATE INDEX bg_attempts_job_idx ON public.background_job_attempts (job_id, attempt_number);
CREATE INDEX bg_attempts_tenant_idx ON public.background_job_attempts (tenant_id, created_at DESC);
GRANT SELECT ON public.background_job_attempts TO authenticated;
GRANT ALL ON public.background_job_attempts TO service_role;
ALTER TABLE public.background_job_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.background_job_attempts FORCE ROW LEVEL SECURITY;
CREATE POLICY bg_attempts_read ON public.background_job_attempts FOR SELECT TO authenticated
  USING (
    public.has_permission('background.job.attempt.read')
    OR (tenant_id IS NOT NULL AND public.has_permission_in_tenant('background.job.attempt.read', tenant_id))
  );

CREATE OR REPLACE FUNCTION public.background_attempts_append_only()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'background_attempts_no_delete' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER bg_attempts_no_delete_trg
  BEFORE DELETE ON public.background_job_attempts
  FOR EACH ROW EXECUTE FUNCTION public.background_attempts_append_only();

CREATE TABLE public.background_job_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid,
  facility_id uuid,
  department_id uuid,
  schedule_name text NOT NULL,
  schedule_key text NOT NULL UNIQUE,
  job_type_id uuid NOT NULL REFERENCES public.background_job_types(id),
  job_key text NOT NULL,
  schedule_type public.background_schedule_type NOT NULL,
  cron_expression text,
  interval_seconds integer,
  run_at timestamptz,
  timezone_name text NOT NULL DEFAULT 'UTC',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  headers jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  priority public.background_job_priority NOT NULL DEFAULT 'NORMAL',
  queue_name text NOT NULL DEFAULT 'default',
  misfire_policy public.background_schedule_misfire_policy NOT NULL DEFAULT 'RUN_ONCE',
  overlap_policy public.background_schedule_overlap_policy NOT NULL DEFAULT 'SKIP_IF_RUNNING',
  max_catch_up_runs integer NOT NULL DEFAULT 5,
  start_at timestamptz,
  end_at timestamptz,
  next_run_at timestamptz,
  last_run_at timestamptz,
  last_success_at timestamptz,
  last_failure_at timestamptz,
  max_runs integer,
  run_count integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT false,
  paused_at timestamptz,
  paused_by_user_id uuid,
  idempotency_template text,
  deduplication_template text,
  created_by_user_id uuid,
  created_by_auth_user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT bg_sched_type_shape_ck CHECK (
    (schedule_type='CRON' AND cron_expression IS NOT NULL) OR
    (schedule_type='INTERVAL' AND interval_seconds IS NOT NULL AND interval_seconds >= 60) OR
    (schedule_type='ONE_TIME' AND run_at IS NOT NULL)
  ),
  CONSTRAINT bg_sched_payload_size_ck CHECK (pg_column_size(payload) <= 65536),
  CONSTRAINT bg_sched_cron_valid_ck CHECK (cron_expression IS NULL OR public.validate_background_cron_expression(cron_expression))
);
CREATE INDEX bg_sched_due_idx ON public.background_job_schedules (is_active, next_run_at);
GRANT SELECT ON public.background_job_schedules TO authenticated;
GRANT ALL ON public.background_job_schedules TO service_role;
ALTER TABLE public.background_job_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.background_job_schedules FORCE ROW LEVEL SECURITY;
CREATE POLICY bg_sched_read ON public.background_job_schedules FOR SELECT TO authenticated
  USING (
    public.has_permission('background.schedule.read')
    OR (tenant_id IS NOT NULL AND public.has_permission_in_tenant('background.schedule.read', tenant_id))
  );

CREATE TABLE public.background_schedule_firings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id uuid NOT NULL REFERENCES public.background_job_schedules(id) ON DELETE RESTRICT,
  tenant_id uuid,
  scheduled_occurrence_at timestamptz NOT NULL,
  materialized_at timestamptz NOT NULL DEFAULT now(),
  job_id uuid,
  status public.background_schedule_firing_status NOT NULL DEFAULT 'CREATED',
  misfire_detected boolean NOT NULL DEFAULT false,
  misfire_delay_seconds integer,
  skip_reason text,
  error_code text,
  error_summary text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(schedule_id, scheduled_occurrence_at),
  CONSTRAINT bg_firing_err_len_ck CHECK (error_summary IS NULL OR length(error_summary) <= 500)
);
CREATE INDEX bg_firing_idx ON public.background_schedule_firings (schedule_id, scheduled_occurrence_at);
GRANT SELECT ON public.background_schedule_firings TO authenticated;
GRANT ALL ON public.background_schedule_firings TO service_role;
ALTER TABLE public.background_schedule_firings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.background_schedule_firings FORCE ROW LEVEL SECURITY;
CREATE POLICY bg_firing_read ON public.background_schedule_firings FOR SELECT TO authenticated
  USING (
    public.has_permission('background.schedule.read')
    OR (tenant_id IS NOT NULL AND public.has_permission_in_tenant('background.schedule.read', tenant_id))
  );
CREATE OR REPLACE FUNCTION public.background_firings_append_only()
RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'background_firings_no_delete' USING ERRCODE='42501';
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.schedule_id <> OLD.schedule_id
       OR NEW.scheduled_occurrence_at <> OLD.scheduled_occurrence_at
       OR NEW.materialized_at <> OLD.materialized_at
    THEN
      RAISE EXCEPTION 'background_firings_immutable' USING ERRCODE='42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER bg_firing_immutable_trg
  BEFORE UPDATE OR DELETE ON public.background_schedule_firings
  FOR EACH ROW EXECUTE FUNCTION public.background_firings_append_only();

CREATE TABLE public.background_workers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_name text NOT NULL,
  worker_instance_id text NOT NULL UNIQUE,
  deployment_id text,
  environment_name text,
  runtime_name text,
  runtime_version text,
  application_version text,
  host_fingerprint text,
  status public.background_worker_status NOT NULL DEFAULT 'STARTING',
  started_at timestamptz NOT NULL DEFAULT now(),
  last_heartbeat_at timestamptz,
  draining_at timestamptz,
  stopped_at timestamptz,
  max_concurrency integer NOT NULL DEFAULT 4 CHECK (max_concurrency > 0),
  current_claimed_count integer NOT NULL DEFAULT 0,
  supported_job_keys text[] NOT NULL DEFAULT ARRAY[]::text[],
  supported_queues text[] NOT NULL DEFAULT ARRAY['default']::text[],
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT bg_worker_name_len_ck CHECK (length(worker_name) BETWEEN 1 AND 120)
);
CREATE INDEX bg_workers_status_idx ON public.background_workers (status, last_heartbeat_at);
GRANT SELECT ON public.background_workers TO authenticated;
GRANT ALL ON public.background_workers TO service_role;
ALTER TABLE public.background_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.background_workers FORCE ROW LEVEL SECURITY;
CREATE POLICY bg_workers_read ON public.background_workers FOR SELECT TO authenticated
  USING (public.has_permission('background.worker.read'));

CREATE TABLE public.background_worker_heartbeats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id uuid NOT NULL REFERENCES public.background_workers(id) ON DELETE CASCADE,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  status public.background_worker_status NOT NULL,
  claimed_count integer NOT NULL DEFAULT 0,
  running_count integer NOT NULL DEFAULT 0,
  available_slots integer NOT NULL DEFAULT 0,
  memory_summary text,
  cpu_summary text,
  event_loop_lag_ms integer,
  last_error_code text,
  last_error_summary text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX bg_hb_worker_idx ON public.background_worker_heartbeats (worker_id, recorded_at DESC);
GRANT SELECT ON public.background_worker_heartbeats TO authenticated;
GRANT ALL ON public.background_worker_heartbeats TO service_role;
ALTER TABLE public.background_worker_heartbeats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.background_worker_heartbeats FORCE ROW LEVEL SECURITY;
CREATE POLICY bg_hb_read ON public.background_worker_heartbeats FOR SELECT TO authenticated
  USING (public.has_permission('background.worker.read'));

INSERT INTO public.permissions (code, module, resource, action, description, status)
VALUES
  ('background.job.read','background','job','read','Read background job metadata','ACTIVE'),
  ('background.job.payload.read','background','job','payload.read','Read background job payload','ACTIVE'),
  ('background.job.enqueue','background','job','enqueue','Enqueue background jobs','ACTIVE'),
  ('background.job.cancel','background','job','cancel','Cancel background jobs','ACTIVE'),
  ('background.job.replay','background','job','replay','Replay dead-lettered jobs','ACTIVE'),
  ('background.job.dead-letter.read','background','job','dead-letter.read','Read dead-lettered jobs','ACTIVE'),
  ('background.job.attempt.read','background','attempt','read','Read job attempts','ACTIVE'),
  ('background.schedule.read','background','schedule','read','Read schedules','ACTIVE'),
  ('background.schedule.manage','background','schedule','manage','Manage schedules','ACTIVE'),
  ('background.worker.read','background','worker','read','Read worker registry','ACTIVE'),
  ('background.worker.manage','background','worker','manage','Manage workers','ACTIVE'),
  ('background.registry.read','background','registry','read','Read job type registry','ACTIVE'),
  ('background.registry.manage','background','registry','manage','Manage job type registry','ACTIVE'),
  ('background.operations.execute','background','operations','execute','Execute operator actions','ACTIVE')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r JOIN public.permissions p
  ON p.code LIKE 'background.%'
 WHERE r.code = 'SYSTEM_ADMIN'
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r JOIN public.permissions p
  ON p.code IN (
    'background.job.read','background.job.payload.read','background.job.enqueue',
    'background.job.cancel','background.job.replay','background.job.dead-letter.read',
    'background.job.attempt.read','background.schedule.read','background.worker.read',
    'background.operations.execute','background.registry.read')
 WHERE r.code = 'INTEGRATION_OPERATOR'
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r JOIN public.permissions p
  ON p.code IN ('background.job.read','background.job.attempt.read','background.schedule.read')
 WHERE r.code = 'TENANT_ADMIN'
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r JOIN public.permissions p
  ON p.code IN ('background.job.read','background.job.attempt.read','background.schedule.read','background.worker.read')
 WHERE r.code = 'AUDITOR'
ON CONFLICT DO NOTHING;

INSERT INTO public.background_job_types
  (job_name, job_version, job_key, category, description,
   input_schema_hash, output_schema_hash, payload_classification,
   default_queue, default_timeout_seconds, default_max_attempts,
   initial_retry_delay_seconds, max_retry_delay_seconds, lease_seconds,
   max_concurrency_global, max_concurrency_per_tenant, is_internal, supports_cancellation)
VALUES
  ('platform.schedule.materialize',1,'platform.schedule.materialize.v1','PLATFORM','Materialize due schedules',
    encode(extensions.digest('{}','sha256'),'hex'), encode(extensions.digest('{}','sha256'),'hex'),
    'INTERNAL','maintenance',120,3,15,300,180,1,1,true,false),
  ('platform.jobs.recover-stale',1,'platform.jobs.recover-stale.v1','MAINTENANCE','Recover stale leases',
    encode(extensions.digest('{}','sha256'),'hex'), encode(extensions.digest('{}','sha256'),'hex'),
    'INTERNAL','maintenance',120,3,30,300,180,1,1,true,false),
  ('platform.outbox.dispatch',1,'platform.outbox.dispatch.v1','INTEGRATION','Dispatch pending outbox events',
    encode(extensions.digest('{}','sha256'),'hex'), encode(extensions.digest('{}','sha256'),'hex'),
    'INTERNAL','integration',120,5,10,600,300,2,2,true,true),
  ('platform.audit.verify',1,'platform.audit.verify.v1','AUDIT','Verify audit chain integrity',
    encode(extensions.digest('{}','sha256'),'hex'), encode(extensions.digest('{}','sha256'),'hex'),
    'INTERNAL','maintenance',300,3,60,900,600,1,1,true,false)
ON CONFLICT (job_key) DO NOTHING;

INSERT INTO public.background_job_schedules
  (schedule_name, schedule_key, job_type_id, job_key, schedule_type,
   interval_seconds, timezone_name, priority, queue_name, misfire_policy, overlap_policy, is_active)
SELECT
  s.name, s.key, t.id, t.job_key, 'INTERVAL',
  s.interval_s, 'UTC', 'NORMAL', t.default_queue, 'RUN_ONCE', 'SKIP_IF_RUNNING', false
FROM (VALUES
  ('Materialize due schedules','platform.schedule.materialize.default','platform.schedule.materialize.v1',60),
  ('Recover stale jobs','platform.jobs.recover-stale.default','platform.jobs.recover-stale.v1',180),
  ('Release outbox leases','platform.outbox.dispatch.default','platform.outbox.dispatch.v1',180),
  ('Audit chain verification','platform.audit.verify.default','platform.audit.verify.v1',86400)
) AS s(name,key,jkey,interval_s)
JOIN public.background_job_types t ON t.job_key = s.jkey
ON CONFLICT (schedule_key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.enqueue_background_job(
  p_job_key text,
  p_payload jsonb DEFAULT '{}'::jsonb,
  p_headers jsonb DEFAULT '{}'::jsonb,
  p_metadata jsonb DEFAULT '{}'::jsonb,
  p_tenant_id uuid DEFAULT NULL,
  p_facility_id uuid DEFAULT NULL,
  p_department_id uuid DEFAULT NULL,
  p_aggregate_type text DEFAULT NULL,
  p_aggregate_id uuid DEFAULT NULL,
  p_correlation_id uuid DEFAULT NULL,
  p_causation_id uuid DEFAULT NULL,
  p_source_type public.background_job_source_type DEFAULT 'APPLICATION',
  p_source_event_id uuid DEFAULT NULL,
  p_source_schedule_id uuid DEFAULT NULL,
  p_scheduled_for timestamptz DEFAULT NULL,
  p_deadline_at timestamptz DEFAULT NULL,
  p_priority public.background_job_priority DEFAULT NULL,
  p_queue_name text DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL,
  p_deduplication_key text DEFAULT NULL,
  p_max_attempts integer DEFAULT NULL,
  p_actor_user_id uuid DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions AS $$
DECLARE
  v_type public.background_job_types%ROWTYPE;
  v_id uuid := gen_random_uuid();
  v_now timestamptz := now();
  v_payload jsonb; v_headers jsonb; v_metadata jsonb;
  v_payload_hash text; v_job_hash text;
  v_available_at timestamptz;
  v_status public.background_job_status;
  v_existing_id uuid;
  v_priority public.background_job_priority;
  v_queue text;
  v_max_att integer;
  v_actor uuid;
  v_auth_user uuid;
BEGIN
  IF p_job_key IS NULL OR length(p_job_key)=0 THEN
    RAISE EXCEPTION 'BACKGROUND_JOB_TYPE_UNKNOWN' USING ERRCODE='22000';
  END IF;
  SELECT * INTO v_type FROM public.background_job_types WHERE job_key = p_job_key;
  IF NOT FOUND THEN RAISE EXCEPTION 'BACKGROUND_JOB_TYPE_UNKNOWN' USING ERRCODE='P0002'; END IF;
  IF NOT v_type.is_active THEN RAISE EXCEPTION 'BACKGROUND_JOB_TYPE_INACTIVE' USING ERRCODE='42501'; END IF;

  v_payload := public.redact_background_job_json(COALESCE(p_payload,'{}'::jsonb));
  v_headers := public.redact_background_job_json(COALESCE(p_headers,'{}'::jsonb));
  v_metadata := public.redact_background_job_json(COALESCE(p_metadata,'{}'::jsonb));

  IF pg_column_size(v_payload) > 65536 THEN RAISE EXCEPTION 'BACKGROUND_PAYLOAD_TOO_LARGE' USING ERRCODE='22000'; END IF;
  IF pg_column_size(v_headers) > 8192 THEN RAISE EXCEPTION 'BACKGROUND_PAYLOAD_TOO_LARGE' USING ERRCODE='22000'; END IF;
  IF pg_column_size(v_metadata) > 16384 THEN RAISE EXCEPTION 'BACKGROUND_PAYLOAD_TOO_LARGE' USING ERRCODE='22000'; END IF;

  v_payload_hash := public.calculate_background_job_payload_hash(v_payload);
  v_priority := COALESCE(p_priority, v_type.default_priority);
  v_queue := COALESCE(p_queue_name, v_type.default_queue);
  v_max_att := COALESCE(p_max_attempts, v_type.default_max_attempts);
  v_available_at := COALESCE(p_scheduled_for, v_now);
  v_status := CASE WHEN v_available_at > v_now THEN 'SCHEDULED'::public.background_job_status ELSE 'PENDING'::public.background_job_status END;
  v_auth_user := auth.uid();
  v_actor := p_actor_user_id;
  IF v_actor IS NULL AND v_auth_user IS NOT NULL THEN
    SELECT id INTO v_actor FROM public.user_profiles WHERE auth_user_id = v_auth_user LIMIT 1;
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT id INTO v_existing_id FROM public.background_jobs
     WHERE COALESCE(tenant_id::text,'') = COALESCE(p_tenant_id::text,'')
       AND job_key = p_job_key
       AND idempotency_key = p_idempotency_key
     LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
      RETURN jsonb_build_object('jobId', v_existing_id, 'deduplicated', true, 'status', 'EXISTING');
    END IF;
  END IF;

  v_job_hash := encode(extensions.digest(public.canonicalize_audit_json(jsonb_build_object(
    'id', v_id, 'tenantId', p_tenant_id, 'jobKey', p_job_key,
    'aggregateType', p_aggregate_type, 'aggregateId', p_aggregate_id,
    'payloadHash', v_payload_hash, 'idempotencyKey', p_idempotency_key,
    'scheduledFor', p_scheduled_for, 'deadlineAt', p_deadline_at,
    'sourceType', p_source_type::text, 'sourceEventId', p_source_event_id,
    'sourceScheduleId', p_source_schedule_id, 'createdAt', v_now,
    'jobModelVersion', public.background_job_model_version()
  )), 'sha256'), 'hex');

  INSERT INTO public.background_jobs (
    id, tenant_id, facility_id, department_id, job_type_id,
    job_name, job_version, job_key, job_category, queue_name, priority, status,
    aggregate_type, aggregate_id,
    correlation_id, causation_id,
    source_type, source_event_id, source_schedule_id,
    payload, headers, metadata,
    payload_hash, job_hash,
    idempotency_key, deduplication_key,
    scheduled_for, available_at, deadline_at,
    max_attempts,
    created_by_user_id, created_by_auth_user_id,
    created_at, updated_at
  ) VALUES (
    v_id, p_tenant_id, p_facility_id, p_department_id, v_type.id,
    v_type.job_name, v_type.job_version, v_type.job_key, v_type.category, v_queue, v_priority, v_status,
    p_aggregate_type, p_aggregate_id,
    p_correlation_id, p_causation_id,
    p_source_type, p_source_event_id, p_source_schedule_id,
    v_payload, v_headers, v_metadata,
    v_payload_hash, v_job_hash,
    p_idempotency_key, p_deduplication_key,
    p_scheduled_for, v_available_at, p_deadline_at,
    v_max_att,
    v_actor, v_auth_user,
    v_now, v_now
  );

  RETURN jsonb_build_object(
    'jobId', v_id, 'jobKey', p_job_key, 'status', v_status::text,
    'scheduledFor', p_scheduled_for, 'availableAt', v_available_at,
    'correlationId', p_correlation_id, 'payloadHash', v_payload_hash, 'createdAt', v_now
  );
END $$;
REVOKE EXECUTE ON FUNCTION public.enqueue_background_job(text,jsonb,jsonb,jsonb,uuid,uuid,uuid,text,uuid,uuid,uuid,public.background_job_source_type,uuid,uuid,timestamptz,timestamptz,public.background_job_priority,text,text,text,integer,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.enqueue_background_job(text,jsonb,jsonb,jsonb,uuid,uuid,uuid,text,uuid,uuid,uuid,public.background_job_source_type,uuid,uuid,timestamptz,timestamptz,public.background_job_priority,text,text,text,integer,uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.register_background_worker(
  p_worker_name text,
  p_worker_instance_id text,
  p_supported_job_keys text[],
  p_supported_queues text[],
  p_max_concurrency integer DEFAULT 4,
  p_deployment_id text DEFAULT NULL,
  p_environment_name text DEFAULT NULL,
  p_runtime_name text DEFAULT NULL,
  p_runtime_version text DEFAULT NULL,
  p_application_version text DEFAULT NULL,
  p_host_fingerprint text DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_id uuid;
BEGIN
  INSERT INTO public.background_workers (
    worker_name, worker_instance_id, supported_job_keys, supported_queues,
    max_concurrency, deployment_id, environment_name, runtime_name, runtime_version,
    application_version, host_fingerprint, status, metadata
  ) VALUES (
    p_worker_name, p_worker_instance_id, COALESCE(p_supported_job_keys, ARRAY[]::text[]),
    COALESCE(p_supported_queues, ARRAY['default']::text[]),
    p_max_concurrency, p_deployment_id, p_environment_name, p_runtime_name, p_runtime_version,
    p_application_version, p_host_fingerprint, 'ACTIVE', public.redact_background_job_json(COALESCE(p_metadata,'{}'::jsonb))
  )
  ON CONFLICT (worker_instance_id) DO UPDATE
    SET worker_name = EXCLUDED.worker_name,
        supported_job_keys = EXCLUDED.supported_job_keys,
        supported_queues = EXCLUDED.supported_queues,
        max_concurrency = EXCLUDED.max_concurrency,
        status = 'ACTIVE',
        started_at = now(),
        stopped_at = NULL,
        draining_at = NULL,
        updated_at = now(),
        row_version = public.background_workers.row_version + 1
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.register_background_worker(text,text,text[],text[],integer,text,text,text,text,text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_background_worker(text,text,text[],text[],integer,text,text,text,text,text,text,jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.heartbeat_background_worker(
  p_worker_id uuid,
  p_claimed_count integer DEFAULT 0,
  p_running_count integer DEFAULT 0,
  p_available_slots integer DEFAULT 0,
  p_memory_summary text DEFAULT NULL,
  p_cpu_summary text DEFAULT NULL,
  p_event_loop_lag_ms integer DEFAULT NULL,
  p_last_error_code text DEFAULT NULL,
  p_last_error_summary text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_status public.background_worker_status;
BEGIN
  UPDATE public.background_workers
     SET last_heartbeat_at = now(),
         current_claimed_count = p_claimed_count,
         updated_at = now(),
         row_version = row_version + 1
   WHERE id = p_worker_id
   RETURNING status INTO v_status;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'BACKGROUND_WORKER_UNKNOWN' USING ERRCODE='P0002';
  END IF;
  INSERT INTO public.background_worker_heartbeats (
    worker_id, status, claimed_count, running_count, available_slots,
    memory_summary, cpu_summary, event_loop_lag_ms, last_error_code, last_error_summary
  ) VALUES (
    p_worker_id, v_status, p_claimed_count, p_running_count, p_available_slots,
    p_memory_summary, p_cpu_summary, p_event_loop_lag_ms,
    p_last_error_code, LEFT(COALESCE(p_last_error_summary,''), 500)
  );
  RETURN jsonb_build_object('workerId', p_worker_id, 'status', v_status::text, 'recordedAt', now());
END $$;
REVOKE EXECUTE ON FUNCTION public.heartbeat_background_worker(uuid,integer,integer,integer,text,text,integer,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.heartbeat_background_worker(uuid,integer,integer,integer,text,text,integer,text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.begin_background_worker_drain(p_worker_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  UPDATE public.background_workers
     SET status='DRAINING', draining_at=now(), updated_at=now(), row_version=row_version+1
   WHERE id=p_worker_id AND status IN ('ACTIVE','STARTING');
END $$;
REVOKE EXECUTE ON FUNCTION public.begin_background_worker_drain(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.begin_background_worker_drain(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.stop_background_worker(p_worker_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  UPDATE public.background_workers
     SET status='STOPPED', stopped_at=now(), updated_at=now(), row_version=row_version+1
   WHERE id=p_worker_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.stop_background_worker(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.stop_background_worker(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.claim_background_jobs(
  p_worker_id uuid,
  p_batch_size integer DEFAULT 5,
  p_lease_seconds integer DEFAULT NULL
) RETURNS SETOF public.background_jobs LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  v_worker public.background_workers%ROWTYPE;
  v_lease_s integer;
  v_now timestamptz := now();
  v_capacity integer;
BEGIN
  SELECT * INTO v_worker FROM public.background_workers WHERE id=p_worker_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'BACKGROUND_WORKER_UNKNOWN' USING ERRCODE='P0002'; END IF;
  IF v_worker.status NOT IN ('ACTIVE','STARTING') THEN
    RAISE EXCEPTION 'BACKGROUND_WORKER_INACTIVE' USING ERRCODE='42501';
  END IF;
  v_capacity := GREATEST(0, v_worker.max_concurrency - COALESCE(v_worker.current_claimed_count,0));
  IF v_capacity <= 0 THEN RETURN; END IF;
  p_batch_size := LEAST(GREATEST(COALESCE(p_batch_size,5),1), v_capacity);
  v_lease_s := LEAST(GREATEST(COALESCE(p_lease_seconds, 300), 30), 1800);

  RETURN QUERY
  WITH candidate AS (
    SELECT j.id
      FROM public.background_jobs j
      JOIN public.background_job_types t ON t.id = j.job_type_id
     WHERE j.status IN ('PENDING','RETRY')
       AND j.available_at <= v_now
       AND (j.deadline_at IS NULL OR j.deadline_at > v_now)
       AND (j.scheduled_for IS NULL OR j.scheduled_for <= v_now)
       AND t.is_active = true
       AND j.job_key = ANY(v_worker.supported_job_keys)
       AND j.queue_name = ANY(v_worker.supported_queues)
       AND (
         (SELECT count(*) FROM public.background_jobs c
           WHERE c.job_key = j.job_key AND c.status IN ('CLAIMED','RUNNING')) < t.max_concurrency_global
       )
       AND (
         j.tenant_id IS NULL OR
         (SELECT count(*) FROM public.background_jobs c
           WHERE c.job_key = j.job_key AND c.tenant_id = j.tenant_id
             AND c.status IN ('CLAIMED','RUNNING')) < t.max_concurrency_per_tenant
       )
     ORDER BY
       CASE j.priority WHEN 'CRITICAL' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'NORMAL' THEN 2 ELSE 3 END,
       j.available_at, COALESCE(j.scheduled_for, j.created_at), j.created_at, j.id
     LIMIT p_batch_size
     FOR UPDATE SKIP LOCKED
  ),
  claimed AS (
    UPDATE public.background_jobs j
       SET status = 'CLAIMED',
           claimed_at = v_now,
           lease_expires_at = v_now + make_interval(secs => v_lease_s),
           lease_version = j.lease_version + 1,
           claimed_by_worker_id = p_worker_id,
           attempt_count = j.attempt_count + 1,
           updated_at = v_now,
           row_version = j.row_version + 1
      FROM candidate c
     WHERE j.id = c.id
     RETURNING j.*
  )
  SELECT * FROM claimed;

  INSERT INTO public.background_job_attempts (
    job_id, tenant_id, attempt_number, worker_id, worker_instance_id,
    lease_version, status, started_at, timeout_seconds
  )
  SELECT j.id, j.tenant_id, j.attempt_count, p_worker_id, v_worker.worker_instance_id,
         j.lease_version, 'CLAIMED', v_now, v_lease_s
    FROM public.background_jobs j
   WHERE j.claimed_by_worker_id = p_worker_id
     AND j.claimed_at = v_now
  ON CONFLICT DO NOTHING;

  UPDATE public.background_workers
     SET current_claimed_count = (SELECT count(*) FROM public.background_jobs
                                    WHERE claimed_by_worker_id = p_worker_id
                                      AND status IN ('CLAIMED','RUNNING')),
         updated_at = v_now
   WHERE id = p_worker_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.claim_background_jobs(uuid,integer,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_background_jobs(uuid,integer,integer) TO service_role;

CREATE OR REPLACE FUNCTION public.start_background_job(
  p_job_id uuid, p_worker_id uuid, p_lease_version bigint
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  UPDATE public.background_jobs
     SET status = 'RUNNING', started_at = COALESCE(started_at, now()), updated_at = now(), row_version = row_version + 1
   WHERE id = p_job_id AND claimed_by_worker_id = p_worker_id AND lease_version = p_lease_version
     AND status IN ('CLAIMED','RUNNING');
  IF NOT FOUND THEN RAISE EXCEPTION 'BACKGROUND_LEASE_CONFLICT' USING ERRCODE='40001'; END IF;
  UPDATE public.background_job_attempts
     SET status='RUNNING', started_at=COALESCE(started_at, now())
   WHERE job_id=p_job_id AND lease_version=p_lease_version;
END $$;
REVOKE EXECUTE ON FUNCTION public.start_background_job(uuid,uuid,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_background_job(uuid,uuid,bigint) TO service_role;

CREATE OR REPLACE FUNCTION public.renew_background_job_lease(
  p_job_id uuid, p_worker_id uuid, p_lease_version bigint, p_extend_seconds integer DEFAULT 300
) RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_new_exp timestamptz;
BEGIN
  p_extend_seconds := LEAST(GREATEST(p_extend_seconds, 30), 1800);
  UPDATE public.background_jobs
     SET lease_expires_at = now() + make_interval(secs => p_extend_seconds),
         updated_at = now(), row_version = row_version + 1
   WHERE id = p_job_id AND claimed_by_worker_id = p_worker_id AND lease_version = p_lease_version
     AND status IN ('CLAIMED','RUNNING','CANCEL_REQUESTED')
     AND lease_expires_at > now()
     AND (deadline_at IS NULL OR deadline_at > now())
   RETURNING lease_expires_at INTO v_new_exp;
  IF NOT FOUND THEN RAISE EXCEPTION 'BACKGROUND_LEASE_EXPIRED' USING ERRCODE='40001'; END IF;
  UPDATE public.background_job_attempts SET heartbeat_at = now()
   WHERE job_id=p_job_id AND lease_version=p_lease_version;
  RETURN v_new_exp;
END $$;
REVOKE EXECUTE ON FUNCTION public.renew_background_job_lease(uuid,uuid,bigint,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.renew_background_job_lease(uuid,uuid,bigint,integer) TO service_role;

CREATE OR REPLACE FUNCTION public.complete_background_job(
  p_job_id uuid, p_worker_id uuid, p_lease_version bigint,
  p_result_code text DEFAULT NULL, p_result_summary jsonb DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions AS $$
DECLARE v_result jsonb; v_hash text;
BEGIN
  v_result := public.redact_background_job_json(COALESCE(p_result_summary,'{}'::jsonb));
  IF pg_column_size(v_result) > 16384 THEN RAISE EXCEPTION 'BACKGROUND_RESULT_TOO_LARGE' USING ERRCODE='22000'; END IF;
  v_hash := encode(extensions.digest(public.canonicalize_audit_json(v_result),'sha256'),'hex');
  UPDATE public.background_jobs
     SET status='SUCCEEDED', completed_at=now(),
         result_summary=v_result, result_hash=v_hash,
         lease_expires_at=NULL,
         updated_at=now(), row_version=row_version+1
   WHERE id=p_job_id AND claimed_by_worker_id=p_worker_id AND lease_version=p_lease_version
     AND status IN ('RUNNING','CLAIMED','CANCEL_REQUESTED');
  IF NOT FOUND THEN RAISE EXCEPTION 'BACKGROUND_LEASE_CONFLICT' USING ERRCODE='40001'; END IF;
  UPDATE public.background_job_attempts
     SET status='SUCCEEDED', finished_at=now(),
         duration_ms = COALESCE(EXTRACT(EPOCH FROM (now()-started_at))*1000,0)::int,
         result_code=p_result_code, result_summary=v_result, result_hash=v_hash
   WHERE job_id=p_job_id AND lease_version=p_lease_version;
  UPDATE public.background_workers
     SET current_claimed_count = GREATEST(0, current_claimed_count - 1), updated_at=now()
   WHERE id=p_worker_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.complete_background_job(uuid,uuid,bigint,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_background_job(uuid,uuid,bigint,text,jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.fail_background_job(
  p_job_id uuid, p_worker_id uuid, p_lease_version bigint,
  p_retryable boolean, p_error_code text, p_error_summary text,
  p_retry_after_seconds integer DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  v_job public.background_jobs%ROWTYPE;
  v_type public.background_job_types%ROWTYPE;
  v_next_status public.background_job_status;
  v_attempt_status public.background_attempt_status;
  v_delay integer;
  v_jitter integer;
  v_available timestamptz;
BEGIN
  SELECT * INTO v_job FROM public.background_jobs
   WHERE id=p_job_id AND claimed_by_worker_id=p_worker_id AND lease_version=p_lease_version
     AND status IN ('RUNNING','CLAIMED','CANCEL_REQUESTED')
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'BACKGROUND_LEASE_CONFLICT' USING ERRCODE='40001'; END IF;
  SELECT * INTO v_type FROM public.background_job_types WHERE id=v_job.job_type_id;

  IF p_retryable AND v_job.attempt_count < v_job.max_attempts THEN
    v_delay := LEAST(v_type.max_retry_delay_seconds,
                     v_type.initial_retry_delay_seconds * (2 ^ GREATEST(v_job.attempt_count-1,0)))::int;
    IF p_retry_after_seconds IS NOT NULL THEN v_delay := LEAST(p_retry_after_seconds, v_type.max_retry_delay_seconds); END IF;
    v_jitter := (('x'||substr(md5(v_job.id::text||v_job.attempt_count::text),1,4))::bit(16)::int % 15);
    v_available := now() + make_interval(secs => v_delay + v_jitter);
    v_next_status := 'RETRY'; v_attempt_status := 'FAILED_RETRYABLE';
  ELSE
    v_available := now();
    IF p_retryable = false THEN
      v_next_status := 'FAILED'; v_attempt_status := 'FAILED_PERMANENT';
    ELSE
      v_next_status := 'DEAD_LETTER'; v_attempt_status := 'FAILED_PERMANENT';
    END IF;
  END IF;

  UPDATE public.background_jobs
     SET status=v_next_status,
         failed_at=CASE WHEN v_next_status='FAILED' THEN now() ELSE failed_at END,
         dead_lettered_at=CASE WHEN v_next_status='DEAD_LETTER' THEN now() ELSE dead_lettered_at END,
         available_at=v_available,
         lease_expires_at=NULL,
         claimed_by_worker_id=CASE WHEN v_next_status IN ('RETRY') THEN NULL ELSE claimed_by_worker_id END,
         last_error_code=p_error_code,
         last_error_summary=LEFT(COALESCE(p_error_summary,''),500),
         updated_at=now(), row_version=row_version+1
   WHERE id=p_job_id;
  UPDATE public.background_job_attempts
     SET status=v_attempt_status, finished_at=now(),
         duration_ms=COALESCE(EXTRACT(EPOCH FROM (now()-started_at))*1000,0)::int,
         error_code=p_error_code, error_summary=LEFT(COALESCE(p_error_summary,''),500),
         retry_after=CASE WHEN v_next_status='RETRY' THEN v_available ELSE NULL END
   WHERE job_id=p_job_id AND lease_version=p_lease_version;
  UPDATE public.background_workers
     SET current_claimed_count = GREATEST(0, current_claimed_count - 1), updated_at=now()
   WHERE id=p_worker_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.fail_background_job(uuid,uuid,bigint,boolean,text,text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fail_background_job(uuid,uuid,bigint,boolean,text,text,integer) TO service_role;

CREATE OR REPLACE FUNCTION public.request_background_job_cancellation(
  p_job_id uuid, p_reason text DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_status public.background_job_status;
BEGIN
  IF NOT public.has_permission('background.job.cancel') THEN
    RAISE EXCEPTION 'BACKGROUND_PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;
  SELECT status INTO v_status FROM public.background_jobs WHERE id=p_job_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'BACKGROUND_JOB_NOT_FOUND' USING ERRCODE='P0002'; END IF;
  IF v_status IN ('SUCCEEDED','FAILED','CANCELLED','DEAD_LETTER','EXPIRED') THEN
    RAISE EXCEPTION 'BACKGROUND_JOB_ALREADY_TERMINAL' USING ERRCODE='55000';
  END IF;
  IF v_status IN ('CLAIMED','RUNNING') THEN
    UPDATE public.background_jobs SET status='CANCEL_REQUESTED', updated_at=now(), row_version=row_version+1
     WHERE id=p_job_id;
  ELSE
    UPDATE public.background_jobs
       SET status='CANCELLED', cancelled_at=now(), updated_at=now(), row_version=row_version+1
     WHERE id=p_job_id;
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.request_background_job_cancellation(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_background_job_cancellation(uuid,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.acknowledge_background_job_cancellation(
  p_job_id uuid, p_worker_id uuid, p_lease_version bigint
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  UPDATE public.background_jobs
     SET status='CANCELLED', cancelled_at=now(),
         lease_expires_at=NULL, updated_at=now(), row_version=row_version+1
   WHERE id=p_job_id AND claimed_by_worker_id=p_worker_id AND lease_version=p_lease_version
     AND status='CANCEL_REQUESTED';
  IF NOT FOUND THEN RAISE EXCEPTION 'BACKGROUND_LEASE_CONFLICT' USING ERRCODE='40001'; END IF;
  UPDATE public.background_job_attempts
     SET status='CANCELLED', finished_at=now()
   WHERE job_id=p_job_id AND lease_version=p_lease_version;
  UPDATE public.background_workers
     SET current_claimed_count = GREATEST(0, current_claimed_count - 1), updated_at=now()
   WHERE id=p_worker_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.acknowledge_background_job_cancellation(uuid,uuid,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.acknowledge_background_job_cancellation(uuid,uuid,bigint) TO service_role;

CREATE OR REPLACE FUNCTION public.replay_background_job(p_job_id uuid, p_reason text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,extensions AS $$
DECLARE v_job public.background_jobs%ROWTYPE; v_new uuid;
BEGIN
  IF NOT public.has_permission('background.job.replay') THEN
    RAISE EXCEPTION 'BACKGROUND_PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_job FROM public.background_jobs WHERE id=p_job_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'BACKGROUND_JOB_NOT_FOUND' USING ERRCODE='P0002'; END IF;
  IF v_job.status NOT IN ('DEAD_LETTER','FAILED','CANCELLED') THEN
    RAISE EXCEPTION 'BACKGROUND_REPLAY_NOT_ALLOWED' USING ERRCODE='55000';
  END IF;
  v_new := gen_random_uuid();
  INSERT INTO public.background_jobs (
    id, tenant_id, facility_id, department_id, job_type_id, job_name, job_version, job_key, job_category,
    queue_name, priority, status,
    aggregate_type, aggregate_id,
    correlation_id, causation_id,
    source_type, replayed_from_job_id,
    payload, headers, metadata, payload_hash,
    job_hash, max_attempts, available_at,
    created_at, updated_at
  ) VALUES (
    v_new, v_job.tenant_id, v_job.facility_id, v_job.department_id, v_job.job_type_id,
    v_job.job_name, v_job.job_version, v_job.job_key, v_job.job_category,
    v_job.queue_name, v_job.priority, 'PENDING',
    v_job.aggregate_type, v_job.aggregate_id,
    v_job.correlation_id, v_job.id,
    'OPERATOR', v_job.id,
    v_job.payload, v_job.headers, v_job.metadata, v_job.payload_hash,
    encode(extensions.digest(v_new::text || now()::text,'sha256'),'hex'),
    v_job.max_attempts, now(), now(), now()
  );
  RETURN v_new;
END $$;
REVOKE EXECUTE ON FUNCTION public.replay_background_job(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.replay_background_job(uuid,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.recover_stale_background_jobs(p_batch integer DEFAULT 50)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_count integer;
BEGIN
  p_batch := LEAST(GREATEST(p_batch,1),500);
  WITH stale AS (
    SELECT id FROM public.background_jobs
     WHERE status IN ('CLAIMED','RUNNING','CANCEL_REQUESTED')
       AND lease_expires_at IS NOT NULL AND lease_expires_at < now()
     ORDER BY lease_expires_at
     LIMIT p_batch
     FOR UPDATE SKIP LOCKED
  ),
  upd_att AS (
    UPDATE public.background_job_attempts a
       SET status='ABANDONED', finished_at=now()
      FROM stale s
     WHERE a.job_id = s.id AND a.status IN ('CLAIMED','RUNNING')
     RETURNING a.job_id
  ),
  upd AS (
    UPDATE public.background_jobs j
       SET status = CASE
             WHEN j.attempt_count >= j.max_attempts THEN 'DEAD_LETTER'::public.background_job_status
             ELSE 'RETRY'::public.background_job_status END,
           dead_lettered_at = CASE WHEN j.attempt_count >= j.max_attempts THEN now() ELSE dead_lettered_at END,
           available_at = CASE WHEN j.attempt_count < j.max_attempts THEN now() ELSE available_at END,
           claimed_by_worker_id = NULL,
           lease_expires_at = NULL,
           last_error_code = 'BACKGROUND_TIMEOUT',
           last_error_summary = 'Lease expired; recovered by maintenance',
           updated_at=now(), row_version = row_version+1
      FROM stale s WHERE j.id = s.id
     RETURNING 1
  ) SELECT count(*)::int INTO v_count FROM upd;
  RETURN COALESCE(v_count,0);
END $$;
REVOKE EXECUTE ON FUNCTION public.recover_stale_background_jobs(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recover_stale_background_jobs(integer) TO service_role;

CREATE OR REPLACE FUNCTION public.materialize_due_background_schedules(p_batch integer DEFAULT 20)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_row record; v_created integer := 0; v_job uuid; v_existing uuid; v_next timestamptz;
BEGIN
  p_batch := LEAST(GREATEST(p_batch,1),200);
  FOR v_row IN
    SELECT s.* FROM public.background_job_schedules s
     WHERE s.is_active = true AND s.paused_at IS NULL
       AND (s.end_at IS NULL OR s.end_at > now())
       AND s.next_run_at IS NOT NULL AND s.next_run_at <= now()
       AND (s.max_runs IS NULL OR s.run_count < s.max_runs)
     ORDER BY s.next_run_at
     LIMIT p_batch
     FOR UPDATE SKIP LOCKED
  LOOP
    v_existing := NULL;
    IF v_row.overlap_policy = 'SKIP_IF_RUNNING' THEN
      SELECT id INTO v_existing FROM public.background_jobs
       WHERE source_schedule_id = v_row.id
         AND status NOT IN ('SUCCEEDED','FAILED','CANCELLED','DEAD_LETTER','EXPIRED')
       LIMIT 1;
      IF v_existing IS NOT NULL THEN
        INSERT INTO public.background_schedule_firings
          (schedule_id, tenant_id, scheduled_occurrence_at, job_id, status, skip_reason)
        VALUES (v_row.id, v_row.tenant_id, v_row.next_run_at, NULL, 'SKIPPED', 'overlap_skip')
        ON CONFLICT DO NOTHING;
      END IF;
    END IF;

    IF v_existing IS NULL THEN
      BEGIN
        v_job := (public.enqueue_background_job(
          v_row.job_key, v_row.payload, v_row.headers, v_row.metadata,
          v_row.tenant_id, v_row.facility_id, v_row.department_id,
          NULL, NULL, NULL, NULL,
          'SCHEDULE'::public.background_job_source_type, NULL, v_row.id,
          NULL, NULL, v_row.priority, v_row.queue_name, NULL, NULL, NULL, NULL
        ) ->> 'jobId')::uuid;
        INSERT INTO public.background_schedule_firings
          (schedule_id, tenant_id, scheduled_occurrence_at, job_id, status)
        VALUES (v_row.id, v_row.tenant_id, v_row.next_run_at, v_job, 'CREATED')
        ON CONFLICT DO NOTHING;
        v_created := v_created + 1;
      EXCEPTION WHEN OTHERS THEN
        INSERT INTO public.background_schedule_firings
          (schedule_id, tenant_id, scheduled_occurrence_at, status, error_code, error_summary)
        VALUES (v_row.id, v_row.tenant_id, v_row.next_run_at, 'FAILED', SQLSTATE, LEFT(SQLERRM,500))
        ON CONFLICT DO NOTHING;
      END;
    END IF;

    IF v_row.schedule_type = 'ONE_TIME' THEN
      UPDATE public.background_job_schedules
         SET last_run_at=now(), run_count=run_count+1, next_run_at=NULL,
             is_active=false, updated_at=now(), row_version=row_version+1
       WHERE id=v_row.id;
    ELSIF v_row.schedule_type = 'INTERVAL' THEN
      v_next := now() + make_interval(secs => v_row.interval_seconds);
      UPDATE public.background_job_schedules
         SET last_run_at=now(), run_count=run_count+1, next_run_at=v_next,
             updated_at=now(), row_version=row_version+1
       WHERE id=v_row.id;
    ELSE
      v_next := now() + interval '1 minute';
      UPDATE public.background_job_schedules
         SET last_run_at=now(), run_count=run_count+1, next_run_at=v_next,
             updated_at=now(), row_version=row_version+1
       WHERE id=v_row.id;
    END IF;
  END LOOP;
  RETURN v_created;
END $$;
REVOKE EXECUTE ON FUNCTION public.materialize_due_background_schedules(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.materialize_due_background_schedules(integer) TO service_role;

CREATE OR REPLACE FUNCTION public.pause_background_schedule(p_schedule_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_actor uuid;
BEGIN
  IF NOT public.has_permission('background.schedule.manage') THEN
    RAISE EXCEPTION 'BACKGROUND_PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;
  SELECT public.current_application_user_id() INTO v_actor;
  UPDATE public.background_job_schedules
     SET paused_at=now(), paused_by_user_id=v_actor, updated_at=now(), row_version=row_version+1
   WHERE id=p_schedule_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.pause_background_schedule(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.pause_background_schedule(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.resume_background_schedule(p_schedule_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT public.has_permission('background.schedule.manage') THEN
    RAISE EXCEPTION 'BACKGROUND_PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;
  UPDATE public.background_job_schedules
     SET paused_at=NULL, paused_by_user_id=NULL, updated_at=now(), row_version=row_version+1
   WHERE id=p_schedule_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.resume_background_schedule(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resume_background_schedule(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_background_job_registry()
RETURNS SETOF public.background_job_types LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT public.has_permission('background.registry.read') THEN
    RAISE EXCEPTION 'BACKGROUND_PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;
  RETURN QUERY SELECT * FROM public.background_job_types ORDER BY category, job_name, job_version;
END $$;

CREATE OR REPLACE FUNCTION public.get_background_jobs(
  p_tenant_id uuid DEFAULT NULL,
  p_status public.background_job_status DEFAULT NULL,
  p_job_key text DEFAULT NULL,
  p_queue_name text DEFAULT NULL,
  p_from timestamptz DEFAULT NULL,
  p_to timestamptz DEFAULT NULL,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
) RETURNS SETOF public.background_jobs LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT (
    public.has_permission('background.job.read')
    OR (p_tenant_id IS NOT NULL AND public.has_permission_in_tenant('background.job.read', p_tenant_id))
  ) THEN
    RAISE EXCEPTION 'BACKGROUND_PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;
  RETURN QUERY SELECT * FROM public.background_jobs
    WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id)
      AND (p_status IS NULL OR status = p_status)
      AND (p_job_key IS NULL OR job_key = p_job_key)
      AND (p_queue_name IS NULL OR queue_name = p_queue_name)
      AND (p_from IS NULL OR created_at >= p_from)
      AND (p_to IS NULL OR created_at <= p_to)
    ORDER BY created_at DESC, id DESC
    LIMIT LEAST(GREATEST(COALESCE(p_limit,50),1),200)
    OFFSET GREATEST(COALESCE(p_offset,0),0);
END $$;

CREATE OR REPLACE FUNCTION public.get_background_job_by_id(p_job_id uuid)
RETURNS public.background_jobs LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_row public.background_jobs%ROWTYPE;
BEGIN
  SELECT * INTO v_row FROM public.background_jobs WHERE id=p_job_id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF NOT (
    public.has_permission('background.job.read')
    OR (v_row.tenant_id IS NOT NULL AND public.has_permission_in_tenant('background.job.read', v_row.tenant_id))
  ) THEN
    RAISE EXCEPTION 'BACKGROUND_PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;
  IF NOT public.has_permission('background.job.payload.read') THEN
    v_row.payload := '{}'::jsonb;
  END IF;
  RETURN v_row;
END $$;

CREATE OR REPLACE FUNCTION public.get_background_job_attempts(p_job_id uuid)
RETURNS SETOF public.background_job_attempts LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE v_tenant uuid;
BEGIN
  SELECT tenant_id INTO v_tenant FROM public.background_jobs WHERE id=p_job_id;
  IF NOT (
    public.has_permission('background.job.attempt.read')
    OR (v_tenant IS NOT NULL AND public.has_permission_in_tenant('background.job.attempt.read', v_tenant))
  ) THEN
    RAISE EXCEPTION 'BACKGROUND_PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;
  RETURN QUERY SELECT * FROM public.background_job_attempts WHERE job_id=p_job_id ORDER BY attempt_number;
END $$;

CREATE OR REPLACE FUNCTION public.get_background_schedules(p_tenant_id uuid DEFAULT NULL)
RETURNS SETOF public.background_job_schedules LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT (
    public.has_permission('background.schedule.read')
    OR (p_tenant_id IS NOT NULL AND public.has_permission_in_tenant('background.schedule.read', p_tenant_id))
  ) THEN
    RAISE EXCEPTION 'BACKGROUND_PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;
  RETURN QUERY SELECT * FROM public.background_job_schedules
    WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id OR tenant_id IS NULL)
    ORDER BY schedule_name;
END $$;

CREATE OR REPLACE FUNCTION public.get_background_schedule_firings(p_schedule_id uuid, p_limit integer DEFAULT 50)
RETURNS SETOF public.background_schedule_firings LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT public.has_permission('background.schedule.read') THEN
    RAISE EXCEPTION 'BACKGROUND_PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;
  RETURN QUERY SELECT * FROM public.background_schedule_firings
    WHERE schedule_id=p_schedule_id ORDER BY scheduled_occurrence_at DESC
    LIMIT LEAST(GREATEST(COALESCE(p_limit,50),1),200);
END $$;

CREATE OR REPLACE FUNCTION public.get_background_workers()
RETURNS SETOF public.background_workers LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT public.has_permission('background.worker.read') THEN
    RAISE EXCEPTION 'BACKGROUND_PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;
  RETURN QUERY SELECT * FROM public.background_workers ORDER BY started_at DESC;
END $$;

CREATE OR REPLACE FUNCTION public.get_background_worker_health()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT jsonb_build_object(
    'active', (SELECT count(*) FROM public.background_workers WHERE status='ACTIVE'),
    'draining', (SELECT count(*) FROM public.background_workers WHERE status='DRAINING'),
    'offline', (SELECT count(*) FROM public.background_workers WHERE status IN ('OFFLINE','STOPPED')),
    'unhealthy', (SELECT count(*) FROM public.background_workers WHERE status='UNHEALTHY'),
    'oldestHeartbeatAgeSeconds', COALESCE((SELECT EXTRACT(EPOCH FROM (now()-MIN(last_heartbeat_at)))::int
                                             FROM public.background_workers WHERE status IN ('ACTIVE','DRAINING')), 0),
    'staleLeaseCount', (SELECT count(*) FROM public.background_jobs
                         WHERE status IN ('CLAIMED','RUNNING','CANCEL_REQUESTED')
                           AND lease_expires_at IS NOT NULL AND lease_expires_at < now())
  );
$$;

CREATE OR REPLACE FUNCTION public.get_background_runtime_health()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT jsonb_build_object(
    'pending', (SELECT count(*) FROM public.background_jobs WHERE status='PENDING'),
    'scheduled', (SELECT count(*) FROM public.background_jobs WHERE status='SCHEDULED'),
    'running', (SELECT count(*) FROM public.background_jobs WHERE status='RUNNING'),
    'retry', (SELECT count(*) FROM public.background_jobs WHERE status='RETRY'),
    'succeededLast24h', (SELECT count(*) FROM public.background_jobs WHERE status='SUCCEEDED' AND completed_at > now() - interval '24 hours'),
    'failedLast24h', (SELECT count(*) FROM public.background_jobs WHERE status='FAILED' AND failed_at > now() - interval '24 hours'),
    'deadLetter', (SELECT count(*) FROM public.background_jobs WHERE status='DEAD_LETTER'),
    'staleLeases', (SELECT count(*) FROM public.background_jobs
                     WHERE status IN ('CLAIMED','RUNNING','CANCEL_REQUESTED')
                       AND lease_expires_at IS NOT NULL AND lease_expires_at < now()),
    'oldestPendingAgeSeconds', COALESCE((SELECT EXTRACT(EPOCH FROM (now()-MIN(created_at)))::int
                                          FROM public.background_jobs WHERE status='PENDING'), 0),
    'nextDueScheduleAt', (SELECT MIN(next_run_at) FROM public.background_job_schedules WHERE is_active=true AND paused_at IS NULL)
  );
$$;

CREATE OR REPLACE FUNCTION public.get_background_job_statistics(p_tenant_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT jsonb_build_object(
    'total', count(*),
    'byStatus', COALESCE((
      SELECT jsonb_object_agg(status::text, cnt)
        FROM (SELECT status, count(*) cnt FROM public.background_jobs
               WHERE (p_tenant_id IS NULL OR tenant_id=p_tenant_id)
               GROUP BY status) s
    ), '{}'::jsonb)
  ) FROM public.background_jobs WHERE (p_tenant_id IS NULL OR tenant_id=p_tenant_id);
$$;

CREATE OR REPLACE FUNCTION public.get_background_dead_letters(p_limit integer DEFAULT 50)
RETURNS SETOF public.background_jobs LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT public.has_permission('background.job.dead-letter.read') THEN
    RAISE EXCEPTION 'BACKGROUND_PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;
  RETURN QUERY SELECT * FROM public.background_jobs WHERE status='DEAD_LETTER'
    ORDER BY dead_lettered_at DESC LIMIT LEAST(GREATEST(COALESCE(p_limit,50),1),200);
END $$;

GRANT EXECUTE ON FUNCTION public.get_background_job_registry() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_background_jobs(uuid,public.background_job_status,text,text,timestamptz,timestamptz,integer,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_background_job_by_id(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_background_job_attempts(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_background_schedules(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_background_schedule_firings(uuid,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_background_workers() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_background_worker_health() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_background_runtime_health() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_background_job_statistics(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_background_dead_letters(integer) TO authenticated;

CREATE TRIGGER bg_types_touch BEFORE UPDATE ON public.background_job_types
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER bg_sched_touch BEFORE UPDATE ON public.background_job_schedules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER bg_workers_touch BEFORE UPDATE ON public.background_workers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
