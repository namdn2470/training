-- BE-1.5 Transactional Outbox & Integration Event Foundation
-- Migration: be-1.5_integration_create_outbox_foundation
-- Purpose: Transactional outbox with event registry, per-aggregate ordering,
--          leased claim, delivery attempts, consumer inbox, hash-chained envelope,
--          and RBAC-wired enqueue of role assignment events.
-- Scope: integration
-- Risk: HIGH
-- Backward compatible: YES (additive)
-- Data migration: YES (seed integration permissions, role_permissions, registry)
-- Requires downtime: NO
-- Author: BE-1.5
-- Related stage: BE-1.5
-- Verification: SELECT public.outbox_model_version(); SELECT count(*) FROM public.integration_event_types;
-- Rollback strategy: Forward-fix only per BE-0.4 governance.

DO $$ BEGIN
  CREATE TYPE public.integration_event_status AS ENUM
    ('PENDING','CLAIMED','SUCCEEDED','FAILED','DEAD_LETTERED','SKIPPED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.integration_event_priority AS ENUM
    ('LOW','NORMAL','HIGH','CRITICAL');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.integration_event_category AS ENUM
    ('AUTH','RBAC','ORGANIZATION','TRAINING','REFERRAL','DOCUMENT',
     'NOTIFICATION','INTEGRATION','SYSTEM','SECURITY');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.integration_event_classification AS ENUM
    ('PUBLIC','INTERNAL','CONFIDENTIAL','RESTRICTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.integration_delivery_status AS ENUM
    ('STARTED','SUCCEEDED','FAILED','TIMEOUT','SKIPPED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.integration_inbox_status AS ENUM
    ('RECEIVED','PROCESSING','PROCESSED','FAILED','SKIPPED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE OR REPLACE FUNCTION public.outbox_model_version()
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public
AS $$ SELECT 1 $$;
REVOKE ALL ON FUNCTION public.outbox_model_version() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.outbox_model_version() TO authenticated;

-- integration_event_types
CREATE TABLE IF NOT EXISTS public.integration_event_types (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type_code           text NOT NULL,
  version             integer NOT NULL,
  category            public.integration_event_category NOT NULL,
  classification      public.integration_event_classification NOT NULL DEFAULT 'INTERNAL',
  aggregate_type      text NOT NULL,
  description         text,
  payload_schema      jsonb NOT NULL DEFAULT '{}'::jsonb,
  status              text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','DEPRECATED','RETIRED')),
  is_system           boolean NOT NULL DEFAULT true,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (type_code, version)
);
GRANT SELECT ON public.integration_event_types TO authenticated;
GRANT ALL ON public.integration_event_types TO service_role;
ALTER TABLE public.integration_event_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_event_types FORCE ROW LEVEL SECURITY;
CREATE POLICY integration_event_types_read_all
  ON public.integration_event_types FOR SELECT TO authenticated
  USING (status IN ('ACTIVE','DEPRECATED'));
CREATE TRIGGER trg_integration_event_types_updated_at
  BEFORE UPDATE ON public.integration_event_types
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- integration_aggregate_sequences
CREATE TABLE IF NOT EXISTS public.integration_aggregate_sequences (
  aggregate_type   text NOT NULL,
  aggregate_id     uuid NOT NULL,
  next_version     bigint NOT NULL DEFAULT 1,
  updated_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (aggregate_type, aggregate_id)
);
GRANT ALL ON public.integration_aggregate_sequences TO service_role;
ALTER TABLE public.integration_aggregate_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_aggregate_sequences FORCE ROW LEVEL SECURITY;

-- integration_outbox_events
CREATE TABLE IF NOT EXISTS public.integration_outbox_events (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type             text NOT NULL,
  event_version          integer NOT NULL,
  event_category         public.integration_event_category NOT NULL,
  classification         public.integration_event_classification NOT NULL DEFAULT 'INTERNAL',
  aggregate_type         text NOT NULL,
  aggregate_id           uuid NOT NULL,
  aggregate_version      bigint NOT NULL,
  tenant_id              uuid,
  facility_id            uuid,
  department_id          uuid,
  actor_user_id          uuid,
  actor_auth_user_id     uuid,
  correlation_id         uuid,
  causation_id           uuid,
  request_id             text,
  payload                jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata               jsonb NOT NULL DEFAULT '{}'::jsonb,
  payload_hash           text NOT NULL,
  event_hash             text NOT NULL,
  status                 public.integration_event_status NOT NULL DEFAULT 'PENDING',
  priority               public.integration_event_priority NOT NULL DEFAULT 'NORMAL',
  attempts               integer NOT NULL DEFAULT 0,
  max_attempts           integer NOT NULL DEFAULT 10,
  available_at           timestamptz NOT NULL DEFAULT now(),
  claimed_by             text,
  claimed_at             timestamptz,
  lease_expires_at       timestamptz,
  last_error_code        text,
  last_error_message     text,
  succeeded_at           timestamptz,
  failed_at              timestamptz,
  dead_lettered_at       timestamptz,
  next_retry_at          timestamptz,
  outbox_model_version   integer NOT NULL DEFAULT public.outbox_model_version(),
  occurred_at            timestamptz NOT NULL DEFAULT now(),
  recorded_at            timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now(),
  row_version            bigint NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_outbox_aggregate_sequence
  ON public.integration_outbox_events (aggregate_type, aggregate_id, aggregate_version);
CREATE INDEX IF NOT EXISTS ix_outbox_status_available
  ON public.integration_outbox_events (status, priority DESC, available_at)
  WHERE status IN ('PENDING','CLAIMED');
CREATE INDEX IF NOT EXISTS ix_outbox_tenant_recorded
  ON public.integration_outbox_events (tenant_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS ix_outbox_event_type
  ON public.integration_outbox_events (event_type, recorded_at DESC);
CREATE INDEX IF NOT EXISTS ix_outbox_correlation
  ON public.integration_outbox_events (correlation_id)
  WHERE correlation_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS ix_outbox_dead_letter
  ON public.integration_outbox_events (dead_lettered_at DESC)
  WHERE status = 'DEAD_LETTERED';
GRANT ALL ON public.integration_outbox_events TO service_role;
ALTER TABLE public.integration_outbox_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_outbox_events FORCE ROW LEVEL SECURITY;
CREATE POLICY outbox_service_role_all
  ON public.integration_outbox_events FOR ALL TO service_role
  USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.integration_outbox_events_enforce_immutable()
RETURNS trigger LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.id <> OLD.id
       OR NEW.event_type <> OLD.event_type
       OR NEW.event_version <> OLD.event_version
       OR NEW.event_category <> OLD.event_category
       OR NEW.classification <> OLD.classification
       OR NEW.aggregate_type <> OLD.aggregate_type
       OR NEW.aggregate_id <> OLD.aggregate_id
       OR NEW.aggregate_version <> OLD.aggregate_version
       OR NEW.payload::text <> OLD.payload::text
       OR NEW.payload_hash <> OLD.payload_hash
       OR NEW.event_hash <> OLD.event_hash
       OR NEW.recorded_at <> OLD.recorded_at
       OR NEW.occurred_at <> OLD.occurred_at
       OR NEW.outbox_model_version <> OLD.outbox_model_version
       OR COALESCE(NEW.correlation_id::text,'') <> COALESCE(OLD.correlation_id::text,'')
       OR COALESCE(NEW.causation_id::text,'') <> COALESCE(OLD.causation_id::text,'')
    THEN
      RAISE EXCEPTION 'outbox_envelope_is_immutable' USING ERRCODE = '42501';
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'outbox_events_no_delete' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_outbox_envelope_immutable
  BEFORE UPDATE OR DELETE ON public.integration_outbox_events
  FOR EACH ROW EXECUTE FUNCTION public.integration_outbox_events_enforce_immutable();

CREATE TABLE IF NOT EXISTS public.integration_delivery_attempts (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id            uuid NOT NULL REFERENCES public.integration_outbox_events(id) ON DELETE CASCADE,
  attempt_number      integer NOT NULL,
  status              public.integration_delivery_status NOT NULL,
  worker_id           text,
  started_at          timestamptz NOT NULL DEFAULT now(),
  finished_at         timestamptz,
  duration_ms         integer,
  error_code          text,
  error_message       text,
  metadata            jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, attempt_number)
);
CREATE INDEX IF NOT EXISTS ix_delivery_attempts_event ON public.integration_delivery_attempts(event_id);
CREATE INDEX IF NOT EXISTS ix_delivery_attempts_started ON public.integration_delivery_attempts(started_at DESC);
GRANT ALL ON public.integration_delivery_attempts TO service_role;
ALTER TABLE public.integration_delivery_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_delivery_attempts FORCE ROW LEVEL SECURITY;
CREATE POLICY delivery_attempts_service_role_all
  ON public.integration_delivery_attempts FOR ALL TO service_role
  USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.integration_consumer_inbox (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consumer_code       text NOT NULL,
  event_id            uuid NOT NULL REFERENCES public.integration_outbox_events(id) ON DELETE CASCADE,
  status              public.integration_inbox_status NOT NULL DEFAULT 'RECEIVED',
  first_seen_at       timestamptz NOT NULL DEFAULT now(),
  processed_at        timestamptz,
  error_code          text,
  error_message       text,
  metadata            jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (consumer_code, event_id)
);
CREATE INDEX IF NOT EXISTS ix_consumer_inbox_status ON public.integration_consumer_inbox(consumer_code, status);
GRANT ALL ON public.integration_consumer_inbox TO service_role;
ALTER TABLE public.integration_consumer_inbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_consumer_inbox FORCE ROW LEVEL SECURITY;
CREATE POLICY consumer_inbox_service_role_all
  ON public.integration_consumer_inbox FOR ALL TO service_role
  USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.redact_integration_payload(p_input jsonb)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = public
AS $$
DECLARE
  v_result jsonb; v_key text; v_val jsonb;
  v_sensitive text[] := ARRAY[
    'password','password_hash','access_token','refresh_token','authorization',
    'cookie','set-cookie','api_key','apikey','private_key','secret',
    'service_role','service_role_key','jwt','otp','mfa','totp',
    'medical_record','diagnosis','patient_name','patient_address',
    'insurance_number','identity_card','identity_card_number','passport','ssn'
  ];
BEGIN
  IF p_input IS NULL OR jsonb_typeof(p_input) IS DISTINCT FROM 'object' THEN
    RETURN COALESCE(p_input, '{}'::jsonb);
  END IF;
  v_result := '{}'::jsonb;
  FOR v_key, v_val IN SELECT * FROM jsonb_each(p_input) LOOP
    IF lower(v_key) = ANY(v_sensitive) THEN
      v_result := v_result || jsonb_build_object(v_key, '[REDACTED]');
    ELSIF jsonb_typeof(v_val) = 'object' THEN
      v_result := v_result || jsonb_build_object(v_key, public.redact_integration_payload(v_val));
    ELSE
      v_result := v_result || jsonb_build_object(v_key, v_val);
    END IF;
  END LOOP;
  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.enqueue_integration_event(
  p_event_type text, p_event_version integer,
  p_aggregate_type text, p_aggregate_id uuid,
  p_tenant_id uuid DEFAULT NULL, p_facility_id uuid DEFAULT NULL, p_department_id uuid DEFAULT NULL,
  p_payload jsonb DEFAULT '{}'::jsonb, p_metadata jsonb DEFAULT '{}'::jsonb,
  p_correlation_id uuid DEFAULT NULL, p_causation_id uuid DEFAULT NULL, p_request_id text DEFAULT NULL,
  p_priority public.integration_event_priority DEFAULT 'NORMAL',
  p_max_attempts integer DEFAULT 10, p_actor_user_id uuid DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_type_row public.integration_event_types%ROWTYPE;
  v_id uuid := gen_random_uuid();
  v_now timestamptz := now();
  v_payload jsonb; v_metadata jsonb;
  v_payload_hash text; v_event_hash text;
  v_aggregate_version bigint;
  v_actor_profile uuid; v_auth_user uuid;
  v_canonical text;
BEGIN
  IF p_event_type IS NULL OR char_length(p_event_type)=0 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: event_type_required' USING ERRCODE='22000';
  END IF;
  IF p_aggregate_type IS NULL OR p_aggregate_id IS NULL THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: aggregate_required' USING ERRCODE='22000';
  END IF;
  SELECT * INTO v_type_row FROM public.integration_event_types
   WHERE type_code = p_event_type AND version = p_event_version AND status='ACTIVE';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: unknown_event_type % v%', p_event_type, p_event_version USING ERRCODE='22000';
  END IF;
  IF v_type_row.aggregate_type <> p_aggregate_type THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: aggregate_type_mismatch' USING ERRCODE='22000';
  END IF;

  v_payload := public.redact_integration_payload(COALESCE(p_payload,'{}'::jsonb));
  v_metadata := public.redact_integration_payload(COALESCE(p_metadata,'{}'::jsonb));
  IF pg_column_size(v_payload) > 65536 THEN RAISE EXCEPTION 'VALIDATION_ERROR: payload_too_large' USING ERRCODE='22000'; END IF;
  IF pg_column_size(v_metadata) > 32768 THEN RAISE EXCEPTION 'VALIDATION_ERROR: metadata_too_large' USING ERRCODE='22000'; END IF;

  v_auth_user := auth.uid();
  v_actor_profile := p_actor_user_id;
  IF v_actor_profile IS NULL AND v_auth_user IS NOT NULL THEN
    SELECT id INTO v_actor_profile FROM public.user_profiles WHERE auth_user_id=v_auth_user LIMIT 1;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('outbox_agg_' || p_aggregate_type || ':' || p_aggregate_id::text));

  INSERT INTO public.integration_aggregate_sequences (aggregate_type, aggregate_id, next_version)
    VALUES (p_aggregate_type, p_aggregate_id, 2)
    ON CONFLICT (aggregate_type, aggregate_id) DO UPDATE
      SET next_version = public.integration_aggregate_sequences.next_version + 1,
          updated_at = v_now
    RETURNING next_version - 1 INTO v_aggregate_version;

  v_canonical := public.canonicalize_audit_json(v_payload);
  v_payload_hash := encode(digest(v_canonical, 'sha256'), 'hex');
  v_event_hash := encode(digest(public.canonicalize_audit_json(jsonb_build_object(
    'id', v_id, 'eventType', p_event_type, 'eventVersion', p_event_version,
    'aggregateType', p_aggregate_type, 'aggregateId', p_aggregate_id,
    'aggregateVersion', v_aggregate_version,
    'tenantId', p_tenant_id, 'payloadHash', v_payload_hash,
    'correlationId', p_correlation_id, 'occurredAt', to_jsonb(v_now)
  )), 'sha256'), 'hex');

  INSERT INTO public.integration_outbox_events (
    id, event_type, event_version, event_category, classification,
    aggregate_type, aggregate_id, aggregate_version,
    tenant_id, facility_id, department_id,
    actor_user_id, actor_auth_user_id,
    correlation_id, causation_id, request_id,
    payload, metadata, payload_hash, event_hash,
    priority, max_attempts, available_at, occurred_at, recorded_at
  ) VALUES (
    v_id, p_event_type, p_event_version, v_type_row.category, v_type_row.classification,
    p_aggregate_type, p_aggregate_id, v_aggregate_version,
    p_tenant_id, p_facility_id, p_department_id,
    v_actor_profile, v_auth_user,
    p_correlation_id, p_causation_id, p_request_id,
    v_payload, v_metadata, v_payload_hash, v_event_hash,
    p_priority, GREATEST(1, LEAST(COALESCE(p_max_attempts,10),50)), v_now, v_now, v_now
  );
  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.enqueue_integration_event(text,integer,text,uuid,uuid,uuid,uuid,jsonb,jsonb,uuid,uuid,text,public.integration_event_priority,integer,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.enqueue_integration_event(text,integer,text,uuid,uuid,uuid,uuid,jsonb,jsonb,uuid,uuid,text,public.integration_event_priority,integer,uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.claim_integration_events(
  p_worker_id text, p_batch_size integer DEFAULT 25, p_lease_seconds integer DEFAULT 60
) RETURNS SETOF public.integration_outbox_events
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_lease timestamptz := now() + make_interval(secs => GREATEST(5, LEAST(p_lease_seconds,600)));
BEGIN
  IF p_worker_id IS NULL OR char_length(p_worker_id)=0 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: worker_id_required' USING ERRCODE='22000';
  END IF;
  RETURN QUERY
  WITH candidates AS (
    SELECT id FROM public.integration_outbox_events
     WHERE status IN ('PENDING','CLAIMED')
       AND available_at <= now()
       AND (status='PENDING' OR (status='CLAIMED' AND lease_expires_at IS NOT NULL AND lease_expires_at < now()))
     ORDER BY priority DESC, available_at ASC, id ASC
     LIMIT GREATEST(1, LEAST(p_batch_size,200))
     FOR UPDATE SKIP LOCKED
  )
  UPDATE public.integration_outbox_events e
     SET status='CLAIMED', claimed_by=p_worker_id, claimed_at=now(),
         lease_expires_at=v_lease, attempts=e.attempts+1,
         updated_at=now(), row_version=e.row_version+1
    FROM candidates c WHERE e.id = c.id
   RETURNING e.*;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_integration_events(text,integer,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_integration_events(text,integer,integer) TO service_role;

CREATE OR REPLACE FUNCTION public.complete_integration_event(
  p_event_id uuid, p_worker_id text, p_duration_ms integer DEFAULT NULL, p_metadata jsonb DEFAULT '{}'::jsonb
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_evt public.integration_outbox_events%ROWTYPE; v_attempt integer;
BEGIN
  SELECT * INTO v_evt FROM public.integration_outbox_events WHERE id=p_event_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: event' USING ERRCODE='P0002'; END IF;
  IF v_evt.status <> 'CLAIMED' OR v_evt.claimed_by IS DISTINCT FROM p_worker_id THEN
    RAISE EXCEPTION 'CONFLICT: not_owner_of_lease' USING ERRCODE='55000';
  END IF;
  v_attempt := v_evt.attempts;
  UPDATE public.integration_outbox_events
     SET status='SUCCEEDED', succeeded_at=now(), lease_expires_at=NULL,
         updated_at=now(), row_version=row_version+1
   WHERE id=p_event_id;
  INSERT INTO public.integration_delivery_attempts (event_id, attempt_number, status, worker_id, started_at, finished_at, duration_ms, metadata)
  VALUES (p_event_id, v_attempt, 'SUCCEEDED', p_worker_id, COALESCE(v_evt.claimed_at, now()), now(), p_duration_ms, COALESCE(p_metadata,'{}'::jsonb));
END;
$$;
REVOKE ALL ON FUNCTION public.complete_integration_event(uuid,text,integer,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_integration_event(uuid,text,integer,jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.fail_integration_event(
  p_event_id uuid, p_worker_id text, p_error_code text, p_error_message text,
  p_retry_in_seconds integer DEFAULT 30, p_duration_ms integer DEFAULT NULL, p_metadata jsonb DEFAULT '{}'::jsonb
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_evt public.integration_outbox_events%ROWTYPE;
        v_next_status public.integration_event_status;
        v_next_available timestamptz;
BEGIN
  SELECT * INTO v_evt FROM public.integration_outbox_events WHERE id=p_event_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: event' USING ERRCODE='P0002'; END IF;
  IF v_evt.status <> 'CLAIMED' OR v_evt.claimed_by IS DISTINCT FROM p_worker_id THEN
    RAISE EXCEPTION 'CONFLICT: not_owner_of_lease' USING ERRCODE='55000';
  END IF;
  IF v_evt.attempts >= v_evt.max_attempts THEN
    v_next_status := 'DEAD_LETTERED'; v_next_available := NULL;
  ELSE
    v_next_status := 'PENDING';
    v_next_available := now() + make_interval(secs => GREATEST(5, LEAST(p_retry_in_seconds,3600)));
  END IF;
  UPDATE public.integration_outbox_events
     SET status = v_next_status,
         last_error_code = p_error_code,
         last_error_message = left(COALESCE(p_error_message,''),1000),
         failed_at = CASE WHEN v_next_status='DEAD_LETTERED' THEN now() ELSE failed_at END,
         dead_lettered_at = CASE WHEN v_next_status='DEAD_LETTERED' THEN now() ELSE NULL END,
         available_at = COALESCE(v_next_available, available_at),
         next_retry_at = v_next_available,
         claimed_by=NULL, claimed_at=NULL, lease_expires_at=NULL,
         updated_at=now(), row_version=row_version+1
   WHERE id=p_event_id;
  INSERT INTO public.integration_delivery_attempts (event_id, attempt_number, status, worker_id, started_at, finished_at, duration_ms, error_code, error_message, metadata)
  VALUES (p_event_id, v_evt.attempts, 'FAILED', p_worker_id, COALESCE(v_evt.claimed_at, now()), now(), p_duration_ms, p_error_code, left(COALESCE(p_error_message,''),1000), COALESCE(p_metadata,'{}'::jsonb));
END;
$$;
REVOKE ALL ON FUNCTION public.fail_integration_event(uuid,text,text,text,integer,integer,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.fail_integration_event(uuid,text,text,text,integer,integer,jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.release_expired_integration_leases()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_count integer;
BEGIN
  WITH upd AS (
    UPDATE public.integration_outbox_events
       SET status='PENDING', claimed_by=NULL, claimed_at=NULL, lease_expires_at=NULL,
           updated_at=now(), row_version=row_version+1
     WHERE status='CLAIMED' AND lease_expires_at IS NOT NULL AND lease_expires_at < now()
     RETURNING 1
  ) SELECT count(*)::int INTO v_count FROM upd;
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.release_expired_integration_leases() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.release_expired_integration_leases() TO service_role;

CREATE OR REPLACE FUNCTION public.replay_integration_event(p_event_id uuid, p_reason text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_evt public.integration_outbox_events%ROWTYPE;
BEGIN
  IF NOT public.has_permission('integration.deadletter.replay') THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: integration.deadletter.replay' USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_evt FROM public.integration_outbox_events WHERE id=p_event_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: event' USING ERRCODE='P0002'; END IF;
  IF v_evt.status NOT IN ('DEAD_LETTERED','FAILED') THEN
    RAISE EXCEPTION 'CONFLICT: not_replayable' USING ERRCODE='55000';
  END IF;
  UPDATE public.integration_outbox_events
     SET status='PENDING', attempts=0, available_at=now(),
         last_error_code=NULL, last_error_message = left('replay: '||COALESCE(p_reason,''),1000),
         dead_lettered_at=NULL, next_retry_at=NULL,
         updated_at=now(), row_version=row_version+1
   WHERE id=p_event_id;
END;
$$;
REVOKE ALL ON FUNCTION public.replay_integration_event(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.replay_integration_event(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_integration_events(
  p_tenant_id uuid DEFAULT NULL, p_status public.integration_event_status DEFAULT NULL,
  p_event_type text DEFAULT NULL, p_aggregate_type text DEFAULT NULL, p_aggregate_id uuid DEFAULT NULL,
  p_from timestamptz DEFAULT NULL, p_to timestamptz DEFAULT NULL,
  p_limit int DEFAULT 50, p_offset int DEFAULT 0
) RETURNS SETOF public.integration_outbox_events
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT (
    public.has_permission('integration.outbox.view')
    OR (p_tenant_id IS NOT NULL AND public.has_permission_in_tenant('integration.outbox.view.tenant', p_tenant_id))
  ) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: integration.outbox.view' USING ERRCODE='42501';
  END IF;
  RETURN QUERY
  SELECT * FROM public.integration_outbox_events
   WHERE (p_tenant_id IS NULL OR tenant_id=p_tenant_id)
     AND (p_status IS NULL OR status=p_status)
     AND (p_event_type IS NULL OR event_type=p_event_type)
     AND (p_aggregate_type IS NULL OR aggregate_type=p_aggregate_type)
     AND (p_aggregate_id IS NULL OR aggregate_id=p_aggregate_id)
     AND (p_from IS NULL OR recorded_at>=p_from)
     AND (p_to IS NULL OR recorded_at<=p_to)
   ORDER BY recorded_at DESC, id DESC
   LIMIT LEAST(GREATEST(COALESCE(p_limit,50),1),200)
   OFFSET GREATEST(COALESCE(p_offset,0),0);
END;
$$;
REVOKE ALL ON FUNCTION public.get_integration_events(uuid,public.integration_event_status,text,text,uuid,timestamptz,timestamptz,int,int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_integration_events(uuid,public.integration_event_status,text,text,uuid,timestamptz,timestamptz,int,int) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_integration_event(p_id uuid)
RETURNS public.integration_outbox_events
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_row public.integration_outbox_events%ROWTYPE;
BEGIN
  SELECT * INTO v_row FROM public.integration_outbox_events WHERE id=p_id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF NOT (
    public.has_permission('integration.outbox.view')
    OR (v_row.tenant_id IS NOT NULL AND public.has_permission_in_tenant('integration.outbox.view.tenant', v_row.tenant_id))
  ) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: integration.outbox.view' USING ERRCODE='42501';
  END IF;
  RETURN v_row;
END;
$$;
REVOKE ALL ON FUNCTION public.get_integration_event(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_integration_event(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_integration_delivery_attempts(p_event_id uuid)
RETURNS SETOF public.integration_delivery_attempts
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_row public.integration_outbox_events%ROWTYPE;
BEGIN
  SELECT * INTO v_row FROM public.integration_outbox_events WHERE id=p_event_id;
  IF NOT FOUND THEN RETURN; END IF;
  IF NOT (
    public.has_permission('integration.outbox.view')
    OR (v_row.tenant_id IS NOT NULL AND public.has_permission_in_tenant('integration.outbox.view.tenant', v_row.tenant_id))
  ) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: integration.outbox.view' USING ERRCODE='42501';
  END IF;
  RETURN QUERY SELECT * FROM public.integration_delivery_attempts
    WHERE event_id=p_event_id ORDER BY attempt_number ASC;
END;
$$;
REVOKE ALL ON FUNCTION public.get_integration_delivery_attempts(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_integration_delivery_attempts(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_integration_statistics(
  p_tenant_id uuid DEFAULT NULL, p_from timestamptz DEFAULT NULL, p_to timestamptz DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT (
    public.has_permission('integration.outbox.view')
    OR (p_tenant_id IS NOT NULL AND public.has_permission_in_tenant('integration.outbox.view.tenant', p_tenant_id))
  ) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: integration.outbox.view' USING ERRCODE='42501';
  END IF;
  RETURN jsonb_build_object(
    'total', COALESCE((SELECT count(*) FROM public.integration_outbox_events
      WHERE (p_tenant_id IS NULL OR tenant_id=p_tenant_id)
        AND (p_from IS NULL OR recorded_at>=p_from)
        AND (p_to IS NULL OR recorded_at<=p_to)),0),
    'byStatus', COALESCE((SELECT jsonb_object_agg(status::text, cnt) FROM (
      SELECT status, count(*) cnt FROM public.integration_outbox_events
       WHERE (p_tenant_id IS NULL OR tenant_id=p_tenant_id)
         AND (p_from IS NULL OR recorded_at>=p_from)
         AND (p_to IS NULL OR recorded_at<=p_to) GROUP BY status) x), '{}'::jsonb),
    'byCategory', COALESCE((SELECT jsonb_object_agg(event_category::text, cnt) FROM (
      SELECT event_category, count(*) cnt FROM public.integration_outbox_events
       WHERE (p_tenant_id IS NULL OR tenant_id=p_tenant_id)
         AND (p_from IS NULL OR recorded_at>=p_from)
         AND (p_to IS NULL OR recorded_at<=p_to) GROUP BY event_category) y), '{}'::jsonb)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.get_integration_statistics(uuid,timestamptz,timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_integration_statistics(uuid,timestamptz,timestamptz) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_integration_event_registry()
RETURNS SETOF public.integration_event_types
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.has_permission('integration.registry.view') THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: integration.registry.view' USING ERRCODE='42501';
  END IF;
  RETURN QUERY SELECT * FROM public.integration_event_types ORDER BY category, type_code, version;
END;
$$;
REVOKE ALL ON FUNCTION public.get_integration_event_registry() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_integration_event_registry() TO authenticated;

-- Permissions & mappings (schema: code, module, resource, action, description, risk_level, is_system, status)
INSERT INTO public.permissions (code, module, resource, action, description, risk_level, is_system, status)
VALUES
  ('integration.outbox.view',        'integration', 'outbox',     'view',   'View integration outbox globally',      'LOW',    true, 'ACTIVE'),
  ('integration.outbox.view.tenant', 'integration', 'outbox',     'view',   'View integration outbox for a tenant',  'LOW',    true, 'ACTIVE'),
  ('integration.deadletter.view',    'integration', 'deadletter', 'view',   'View dead-letter events',               'LOW',    true, 'ACTIVE'),
  ('integration.deadletter.replay',  'integration', 'deadletter', 'replay', 'Replay dead-letter events',             'MEDIUM', true, 'ACTIVE'),
  ('integration.registry.view',      'integration', 'registry',   'view',   'View integration event registry',       'LOW',    true, 'ACTIVE')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r CROSS JOIN public.permissions p
 WHERE r.code='SYSTEM_ADMIN' AND p.code IN
   ('integration.outbox.view','integration.deadletter.view','integration.deadletter.replay','integration.registry.view')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r CROSS JOIN public.permissions p
 WHERE r.code='AUDITOR' AND p.code IN
   ('integration.outbox.view','integration.deadletter.view','integration.registry.view')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r CROSS JOIN public.permissions p
 WHERE r.code='TENANT_ADMIN' AND p.code IN
   ('integration.outbox.view.tenant','integration.registry.view')
ON CONFLICT DO NOTHING;

INSERT INTO public.integration_event_types
  (type_code, version, category, classification, aggregate_type, description, is_system, status)
VALUES
  ('rbac.role.granted',   1, 'RBAC', 'INTERNAL', 'user_role_assignment', 'A role was granted to a user',    true, 'ACTIVE'),
  ('rbac.role.revoked',   1, 'RBAC', 'INTERNAL', 'user_role_assignment', 'A role assignment was revoked',   true, 'ACTIVE'),
  ('rbac.role.suspended', 1, 'RBAC', 'INTERNAL', 'user_role_assignment', 'A role assignment was suspended', true, 'ACTIVE'),
  ('rbac.role.resumed',   1, 'RBAC', 'INTERNAL', 'user_role_assignment', 'A role assignment was resumed',   true, 'ACTIVE')
ON CONFLICT (type_code, version) DO NOTHING;

-- Wire role assignment RPCs
CREATE OR REPLACE FUNCTION public.grant_user_role_assignment(
  p_target_user_id uuid, p_role_code text, p_scope_type permission_scope,
  p_tenant_id uuid, p_facility_id uuid, p_department_id uuid,
  p_valid_from timestamptz DEFAULT NULL, p_valid_to timestamptz DEFAULT NULL,
  p_grant_reason text DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $function$
DECLARE
  v_caller_profile uuid; v_role_id uuid; v_role_scope public.permission_scope;
  v_target_status public.user_profile_status; v_existing_id uuid; v_new_id uuid;
BEGIN
  v_caller_profile := public.current_application_user_id();
  IF v_caller_profile IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  IF v_caller_profile = p_target_user_id THEN
    PERFORM public.append_audit_event('PRIVILEGE_ESCALATION_BLOCKED','SECURITY','HIGH','role.grant','DENIED',
      p_tenant_id,p_facility_id,p_department_id,v_caller_profile,'USER',
      'user_role_assignment',NULL,'role',NULL,p_role_code,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
      '{}'::jsonb,'{}'::jsonb,'self_grant_forbidden',
      jsonb_build_object('reason','self_grant_forbidden','roleCode',p_role_code));
    RAISE EXCEPTION 'PERMISSION_DENIED: self_grant_forbidden' USING ERRCODE='42501';
  END IF;
  SELECT status INTO v_target_status FROM public.user_profiles WHERE id=p_target_user_id;
  IF v_target_status IS NULL THEN RAISE EXCEPTION 'NOT_FOUND: target_profile' USING ERRCODE='P0002'; END IF;
  IF v_target_status <> 'ACTIVE' THEN RAISE EXCEPTION 'VALIDATION_ERROR: target_profile_inactive' USING ERRCODE='22000'; END IF;
  SELECT r.id, r.scope_type INTO v_role_id, v_role_scope
    FROM public.roles r WHERE r.code=p_role_code AND r.status='ACTIVE'
      AND (r.is_system=true OR r.tenant_id=p_tenant_id) LIMIT 1;
  IF v_role_id IS NULL THEN RAISE EXCEPTION 'NOT_FOUND: role' USING ERRCODE='P0002'; END IF;
  IF v_role_scope <> p_scope_type THEN RAISE EXCEPTION 'VALIDATION_ERROR: scope_role_mismatch' USING ERRCODE='22000'; END IF;
  IF p_scope_type <> 'GLOBAL' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.organization_memberships m
        JOIN public.user_profiles p ON p.auth_user_id=m.user_id
       WHERE p.id=p_target_user_id AND m.tenant_id=p_tenant_id
         AND public.membership_is_valid(m.status,m.valid_from,m.valid_to)
    ) THEN
      RAISE EXCEPTION 'VALIDATION_ERROR: target_membership_invalid' USING ERRCODE='22000';
    END IF;
  END IF;
  IF NOT public.can_grant_role(p_role_code,p_scope_type,p_tenant_id,p_facility_id,p_department_id) THEN
    PERFORM public.append_audit_event('PRIVILEGE_ESCALATION_BLOCKED','SECURITY','HIGH','role.grant','DENIED',
      p_tenant_id,p_facility_id,p_department_id,v_caller_profile,'USER',
      'user_role_assignment',NULL,'role',NULL,p_role_code,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
      '{}'::jsonb,jsonb_build_object('targetUserId',p_target_user_id,'roleCode',p_role_code,'scopeType',p_scope_type::text),
      'grant_ceiling_denied',jsonb_build_object('reason','grant_ceiling'));
    RAISE EXCEPTION 'PERMISSION_DENIED: grant_ceiling' USING ERRCODE='42501';
  END IF;
  SELECT id INTO v_existing_id FROM public.user_role_assignments
   WHERE user_id=p_target_user_id AND role_id=v_role_id AND scope_type=p_scope_type
     AND tenant_id IS NOT DISTINCT FROM p_tenant_id
     AND facility_id IS NOT DISTINCT FROM p_facility_id
     AND department_id IS NOT DISTINCT FROM p_department_id
     AND status='ACTIVE' LIMIT 1;
  IF v_existing_id IS NOT NULL THEN RETURN v_existing_id; END IF;
  INSERT INTO public.user_role_assignments (
    user_id, role_id, tenant_id, facility_id, department_id, scope_type,
    status, valid_from, valid_to, granted_by, grant_reason, created_by, updated_by
  ) VALUES (
    p_target_user_id, v_role_id, p_tenant_id, p_facility_id, p_department_id, p_scope_type,
    'ACTIVE', p_valid_from, p_valid_to, v_caller_profile, p_grant_reason, v_caller_profile, v_caller_profile
  ) RETURNING id INTO v_new_id;
  PERFORM public.append_audit_event('ROLE_GRANTED','RBAC','MEDIUM','role.grant','SUCCESS',
    p_tenant_id,p_facility_id,p_department_id,v_caller_profile,'USER',
    'user_role_assignment',v_new_id,'role',v_role_id,p_role_code,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
    '{}'::jsonb,jsonb_build_object('assignmentId',v_new_id,'targetUserId',p_target_user_id,'roleCode',p_role_code,'scopeType',p_scope_type::text),
    p_grant_reason,jsonb_build_object('validFrom',p_valid_from,'validTo',p_valid_to));
  PERFORM public.enqueue_integration_event(
    'rbac.role.granted', 1, 'user_role_assignment', v_new_id,
    p_tenant_id, p_facility_id, p_department_id,
    jsonb_build_object('assignmentId',v_new_id,'targetUserId',p_target_user_id,
      'roleCode',p_role_code,'scopeType',p_scope_type::text,'validFrom',p_valid_from,'validTo',p_valid_to),
    jsonb_build_object('grantReason',p_grant_reason),
    NULL,NULL,NULL,'NORMAL',10,v_caller_profile);
  RETURN v_new_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.revoke_user_role_assignment(p_assignment_id uuid, p_expected_version bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $function$
DECLARE v_caller_profile uuid; v_ura public.user_role_assignments%ROWTYPE; v_role_code text;
BEGIN
  v_caller_profile := public.current_application_user_id();
  IF v_caller_profile IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  SELECT * INTO v_ura FROM public.user_role_assignments WHERE id=p_assignment_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: assignment' USING ERRCODE='P0002'; END IF;
  IF v_ura.row_version <> p_expected_version THEN
    PERFORM public.append_audit_event('STALE_VERSION_REJECTED','SECURITY','MEDIUM','role.revoke','DENIED',
      v_ura.tenant_id,v_ura.facility_id,v_ura.department_id,v_caller_profile,'USER',
      'user_role_assignment',p_assignment_id,'user_role_assignment',p_assignment_id,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
      '{}'::jsonb,jsonb_build_object('assignmentId',p_assignment_id),'stale_version',
      jsonb_build_object('expected',p_expected_version,'actual',v_ura.row_version));
    RAISE EXCEPTION 'STALE_VERSION' USING ERRCODE='40001';
  END IF;
  IF v_ura.user_id = v_caller_profile THEN
    PERFORM public.append_audit_event('PRIVILEGE_ESCALATION_BLOCKED','SECURITY','HIGH','role.revoke','DENIED',
      v_ura.tenant_id,v_ura.facility_id,v_ura.department_id,v_caller_profile,'USER',
      'user_role_assignment',p_assignment_id,'user_role_assignment',p_assignment_id,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
      '{}'::jsonb,'{}'::jsonb,'self_revoke_forbidden',jsonb_build_object('reason','self_revoke_forbidden'));
    RAISE EXCEPTION 'PERMISSION_DENIED: self_revoke_forbidden' USING ERRCODE='42501';
  END IF;
  SELECT code INTO v_role_code FROM public.roles WHERE id=v_ura.role_id;
  IF NOT public.can_grant_role(v_role_code,v_ura.scope_type,v_ura.tenant_id,v_ura.facility_id,v_ura.department_id) THEN
    PERFORM public.append_audit_event('PRIVILEGE_ESCALATION_BLOCKED','SECURITY','HIGH','role.revoke','DENIED',
      v_ura.tenant_id,v_ura.facility_id,v_ura.department_id,v_caller_profile,'USER',
      'user_role_assignment',p_assignment_id,'user_role_assignment',p_assignment_id,v_role_code,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
      '{}'::jsonb,'{}'::jsonb,'revoke_ceiling_denied',jsonb_build_object('reason','grant_ceiling'));
    RAISE EXCEPTION 'PERMISSION_DENIED: grant_ceiling' USING ERRCODE='42501';
  END IF;
  IF v_ura.status='REVOKED' THEN RETURN; END IF;
  UPDATE public.user_role_assignments
     SET status='REVOKED', valid_to=LEAST(COALESCE(valid_to,now()),now()),
         updated_by=v_caller_profile, row_version=row_version+1
   WHERE id=p_assignment_id;
  PERFORM public.append_audit_event('ROLE_REVOKED','RBAC','MEDIUM','role.revoke','SUCCESS',
    v_ura.tenant_id,v_ura.facility_id,v_ura.department_id,v_caller_profile,'USER',
    'user_role_assignment',p_assignment_id,'user_role_assignment',p_assignment_id,v_role_code,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
    to_jsonb(v_ura),jsonb_build_object('status','REVOKED'),NULL,'{}'::jsonb);
  PERFORM public.enqueue_integration_event(
    'rbac.role.revoked', 1, 'user_role_assignment', p_assignment_id,
    v_ura.tenant_id, v_ura.facility_id, v_ura.department_id,
    jsonb_build_object('assignmentId',p_assignment_id,'targetUserId',v_ura.user_id,'roleCode',v_role_code),
    '{}'::jsonb,NULL,NULL,NULL,'NORMAL',10,v_caller_profile);
END;
$function$;

CREATE OR REPLACE FUNCTION public.suspend_user_role_assignment(p_assignment_id uuid, p_expected_version bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $function$
DECLARE v_caller_profile uuid; v_ura public.user_role_assignments%ROWTYPE; v_role_code text;
BEGIN
  v_caller_profile := public.current_application_user_id();
  IF v_caller_profile IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  SELECT * INTO v_ura FROM public.user_role_assignments WHERE id=p_assignment_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: assignment' USING ERRCODE='P0002'; END IF;
  IF v_ura.row_version <> p_expected_version THEN RAISE EXCEPTION 'STALE_VERSION' USING ERRCODE='40001'; END IF;
  IF v_ura.user_id = v_caller_profile THEN RAISE EXCEPTION 'PERMISSION_DENIED: self_suspend_forbidden' USING ERRCODE='42501'; END IF;
  SELECT code INTO v_role_code FROM public.roles WHERE id=v_ura.role_id;
  IF NOT public.can_grant_role(v_role_code,v_ura.scope_type,v_ura.tenant_id,v_ura.facility_id,v_ura.department_id) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: grant_ceiling' USING ERRCODE='42501';
  END IF;
  IF v_ura.status IN ('REVOKED','EXPIRED') THEN RAISE EXCEPTION 'CONFLICT: terminal_state' USING ERRCODE='55000'; END IF;
  IF v_ura.status='SUSPENDED' THEN RETURN; END IF;
  UPDATE public.user_role_assignments SET status='SUSPENDED', updated_by=v_caller_profile, row_version=row_version+1 WHERE id=p_assignment_id;
  PERFORM public.append_audit_event('ROLE_SUSPENDED','RBAC','MEDIUM','role.suspend','SUCCESS',
    v_ura.tenant_id,v_ura.facility_id,v_ura.department_id,v_caller_profile,'USER',
    'user_role_assignment',p_assignment_id,'user_role_assignment',p_assignment_id,v_role_code,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
    to_jsonb(v_ura),jsonb_build_object('status','SUSPENDED'),NULL,'{}'::jsonb);
  PERFORM public.enqueue_integration_event(
    'rbac.role.suspended', 1, 'user_role_assignment', p_assignment_id,
    v_ura.tenant_id, v_ura.facility_id, v_ura.department_id,
    jsonb_build_object('assignmentId',p_assignment_id,'targetUserId',v_ura.user_id,'roleCode',v_role_code),
    '{}'::jsonb,NULL,NULL,NULL,'NORMAL',10,v_caller_profile);
END;
$function$;

CREATE OR REPLACE FUNCTION public.resume_user_role_assignment(p_assignment_id uuid, p_expected_version bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $function$
DECLARE v_caller_profile uuid; v_ura public.user_role_assignments%ROWTYPE; v_role_code text;
BEGIN
  v_caller_profile := public.current_application_user_id();
  IF v_caller_profile IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  SELECT * INTO v_ura FROM public.user_role_assignments WHERE id=p_assignment_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: assignment' USING ERRCODE='P0002'; END IF;
  IF v_ura.row_version <> p_expected_version THEN RAISE EXCEPTION 'STALE_VERSION' USING ERRCODE='40001'; END IF;
  IF v_ura.user_id = v_caller_profile THEN RAISE EXCEPTION 'PERMISSION_DENIED: self_resume_forbidden' USING ERRCODE='42501'; END IF;
  SELECT code INTO v_role_code FROM public.roles WHERE id=v_ura.role_id;
  IF NOT public.can_grant_role(v_role_code,v_ura.scope_type,v_ura.tenant_id,v_ura.facility_id,v_ura.department_id) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: grant_ceiling' USING ERRCODE='42501';
  END IF;
  IF v_ura.status IN ('REVOKED','EXPIRED') THEN RAISE EXCEPTION 'CONFLICT: terminal_state' USING ERRCODE='55000'; END IF;
  IF v_ura.status='ACTIVE' THEN RETURN; END IF;
  UPDATE public.user_role_assignments SET status='ACTIVE', updated_by=v_caller_profile, row_version=row_version+1 WHERE id=p_assignment_id;
  PERFORM public.append_audit_event('ROLE_RESUMED','RBAC','MEDIUM','role.resume','SUCCESS',
    v_ura.tenant_id,v_ura.facility_id,v_ura.department_id,v_caller_profile,'USER',
    'user_role_assignment',p_assignment_id,'user_role_assignment',p_assignment_id,v_role_code,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
    to_jsonb(v_ura),jsonb_build_object('status','ACTIVE'),NULL,'{}'::jsonb);
  PERFORM public.enqueue_integration_event(
    'rbac.role.resumed', 1, 'user_role_assignment', p_assignment_id,
    v_ura.tenant_id, v_ura.facility_id, v_ura.department_id,
    jsonb_build_object('assignmentId',p_assignment_id,'targetUserId',v_ura.user_id,'roleCode',v_role_code),
    '{}'::jsonb,NULL,NULL,NULL,'NORMAL',10,v_caller_profile);
END;
$function$;
