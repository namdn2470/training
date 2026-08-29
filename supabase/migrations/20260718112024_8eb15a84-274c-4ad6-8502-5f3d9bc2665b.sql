-- BE-1.4 Audit & Security Event Foundation
-- Migration: be-1.4_audit_create_foundation
-- Purpose: Append-only audit event log with per-tenant SHA-256 hash chain,
--          redaction pipeline, trusted writer, permission-aware read model.
-- Scope: security, audit
-- Risk: HIGH
-- Backward compatible: YES (additive)
-- Data migration: YES (seed audit permissions + role_permissions rows)
-- Requires downtime: NO
-- Author: BE-1.4
-- Related stage: BE-1.4
-- Verification: SELECT count(*) FROM public.audit_events; SELECT public.audit_model_version();
-- Rollback strategy: Forward-fix only per BE-0.4 governance.

-- =========================================================================
-- Enums
-- =========================================================================
DO $$ BEGIN
  CREATE TYPE public.audit_event_category AS ENUM
    ('AUTH','AUTHORIZATION','RBAC','ORGANIZATION','CONFIGURATION',
     'SYSTEM','SECURITY','DATA','API','INTEGRATION');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.audit_outcome AS ENUM
    ('SUCCESS','FAILURE','DENIED','ERROR','PARTIAL');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.audit_severity AS ENUM
    ('INFO','LOW','MEDIUM','HIGH','CRITICAL');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.audit_actor_type AS ENUM
    ('USER','SYSTEM','SERVICE','JOB','ANONYMOUS','UNKNOWN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.audit_retention_status AS ENUM
    ('ACTIVE','ARCHIVED','LEGAL_HOLD','EXPIRED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.audit_export_status AS ENUM
    ('REQUESTED','APPROVED','REJECTED','COMPLETED','FAILED','CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- =========================================================================
-- audit_model_version
-- =========================================================================
CREATE OR REPLACE FUNCTION public.audit_model_version()
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public
AS $$ SELECT 1 $$;
REVOKE ALL ON FUNCTION public.audit_model_version() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.audit_model_version() TO authenticated;

-- =========================================================================
-- audit_events (append-only)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.audit_events (
  id                             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id                      uuid REFERENCES public.tenants(id) ON DELETE RESTRICT,
  facility_id                    uuid REFERENCES public.facilities(id) ON DELETE RESTRICT,
  department_id                  uuid REFERENCES public.departments(id) ON DELETE RESTRICT,
  event_type                     text NOT NULL,
  event_category                 public.audit_event_category NOT NULL,
  severity                       public.audit_severity NOT NULL,
  action                         text NOT NULL,
  outcome                        public.audit_outcome NOT NULL,
  actor_user_id                  uuid,
  actor_auth_user_id             uuid,
  actor_type                     public.audit_actor_type NOT NULL DEFAULT 'USER',
  actor_display_name_snapshot    text,
  actor_roles_snapshot           jsonb NOT NULL DEFAULT '[]'::jsonb,
  actor_permissions_snapshot     jsonb NOT NULL DEFAULT '[]'::jsonb,
  subject_type                   text,
  subject_id                     uuid,
  resource_type                  text,
  resource_id                    uuid,
  resource_name_snapshot         text,
  correlation_id                 uuid,
  causation_id                   uuid,
  request_id                     text,
  session_hash                   text,
  client_ip_hash                 text,
  user_agent_summary             text,
  request_method                 text,
  request_route                  text,
  before_json                    jsonb NOT NULL DEFAULT '{}'::jsonb,
  after_json                     jsonb NOT NULL DEFAULT '{}'::jsonb,
  change_summary                 text,
  metadata                       jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at                    timestamptz NOT NULL DEFAULT now(),
  recorded_at                    timestamptz NOT NULL DEFAULT now(),
  authorization_model_version    integer NOT NULL,
  audit_model_version            integer NOT NULL,
  previous_hash                  text NOT NULL,
  event_hash                     text NOT NULL,
  CONSTRAINT audit_events_event_hash_unique UNIQUE (event_hash),
  CONSTRAINT audit_events_severity_valid CHECK (severity IN ('INFO','LOW','MEDIUM','HIGH','CRITICAL')),
  CONSTRAINT audit_events_hash_hex CHECK (event_hash ~ '^[0-9a-f]{64}$' AND previous_hash ~ '^[0-9a-f]{64}$'),
  CONSTRAINT audit_events_event_type_len CHECK (char_length(event_type) BETWEEN 1 AND 128),
  CONSTRAINT audit_events_action_len CHECK (char_length(action) BETWEEN 1 AND 128),
  CONSTRAINT audit_events_ua_len CHECK (user_agent_summary IS NULL OR char_length(user_agent_summary) <= 256),
  CONSTRAINT audit_events_route_len CHECK (request_route IS NULL OR char_length(request_route) <= 512),
  CONSTRAINT audit_events_change_len CHECK (change_summary IS NULL OR char_length(change_summary) <= 1024),
  CONSTRAINT audit_events_before_size CHECK (pg_column_size(before_json) <= 65536),
  CONSTRAINT audit_events_after_size  CHECK (pg_column_size(after_json)  <= 65536),
  CONSTRAINT audit_events_metadata_size CHECK (pg_column_size(metadata) <= 32768)
);

GRANT SELECT ON public.audit_events TO authenticated;
GRANT ALL ON public.audit_events TO service_role;

CREATE INDEX IF NOT EXISTS audit_events_tenant_recorded_idx  ON public.audit_events (tenant_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_severity_idx          ON public.audit_events (severity, recorded_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_category_idx          ON public.audit_events (event_category, recorded_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_actor_idx             ON public.audit_events (actor_user_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_resource_idx          ON public.audit_events (resource_type, resource_id);
CREATE INDEX IF NOT EXISTS audit_events_correlation_idx       ON public.audit_events (correlation_id);
CREATE INDEX IF NOT EXISTS audit_events_facility_recorded_idx ON public.audit_events (facility_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_dept_recorded_idx     ON public.audit_events (department_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_type_recorded_idx     ON public.audit_events (event_type, recorded_at DESC);

-- =========================================================================
-- audit_chain_heads
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.audit_chain_heads (
  tenant_key      text PRIMARY KEY,
  tenant_id       uuid REFERENCES public.tenants(id) ON DELETE RESTRICT,
  head_hash       text NOT NULL,
  head_event_id   uuid,
  event_count     bigint NOT NULL DEFAULT 0,
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT audit_chain_head_hash_hex CHECK (head_hash ~ '^[0-9a-f]{64}$')
);
GRANT SELECT ON public.audit_chain_heads TO authenticated;
GRANT ALL ON public.audit_chain_heads TO service_role;

-- =========================================================================
-- audit_retention_policies (metadata only — no auto delete in this stage)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.audit_retention_policies (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        uuid REFERENCES public.tenants(id) ON DELETE RESTRICT,
  event_category   public.audit_event_category,
  min_retention_days integer NOT NULL DEFAULT 3650,
  legal_hold       boolean NOT NULL DEFAULT false,
  status           public.audit_retention_status NOT NULL DEFAULT 'ACTIVE',
  description      text,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT audit_retention_days_range CHECK (min_retention_days BETWEEN 30 AND 36500)
);
GRANT SELECT ON public.audit_retention_policies TO authenticated;
GRANT ALL ON public.audit_retention_policies TO service_role;

-- =========================================================================
-- audit_export_requests (metadata only)
-- =========================================================================
CREATE TABLE IF NOT EXISTS public.audit_export_requests (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      uuid REFERENCES public.tenants(id) ON DELETE RESTRICT,
  requested_by   uuid REFERENCES public.user_profiles(id) ON DELETE RESTRICT,
  status         public.audit_export_status NOT NULL DEFAULT 'REQUESTED',
  filter_json    jsonb NOT NULL DEFAULT '{}'::jsonb,
  reason         text,
  requested_at   timestamptz NOT NULL DEFAULT now(),
  resolved_at    timestamptz,
  resolved_by    uuid REFERENCES public.user_profiles(id) ON DELETE RESTRICT,
  notes          text,
  CONSTRAINT audit_export_filter_size CHECK (pg_column_size(filter_json) <= 16384)
);
GRANT SELECT, INSERT ON public.audit_export_requests TO authenticated;
GRANT ALL ON public.audit_export_requests TO service_role;

-- =========================================================================
-- Append-only enforcement triggers (block UPDATE/DELETE/TRUNCATE)
-- =========================================================================
CREATE OR REPLACE FUNCTION public.audit_events_block_mutation()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RAISE EXCEPTION 'audit_events_is_append_only: % blocked', TG_OP
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS audit_events_no_update ON public.audit_events;
CREATE TRIGGER audit_events_no_update BEFORE UPDATE ON public.audit_events
  FOR EACH ROW EXECUTE FUNCTION public.audit_events_block_mutation();

DROP TRIGGER IF EXISTS audit_events_no_delete ON public.audit_events;
CREATE TRIGGER audit_events_no_delete BEFORE DELETE ON public.audit_events
  FOR EACH ROW EXECUTE FUNCTION public.audit_events_block_mutation();

DROP TRIGGER IF EXISTS audit_events_no_truncate ON public.audit_events;
CREATE TRIGGER audit_events_no_truncate BEFORE TRUNCATE ON public.audit_events
  FOR EACH STATEMENT EXECUTE FUNCTION public.audit_events_block_mutation();

-- =========================================================================
-- Redaction & canonicalization
-- =========================================================================
CREATE OR REPLACE FUNCTION public.redact_sensitive_json(p_input jsonb)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE
  v_result jsonb;
  v_key    text;
  v_val    jsonb;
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
      v_result := v_result || jsonb_build_object(v_key, public.redact_sensitive_json(v_val));
    ELSE
      v_result := v_result || jsonb_build_object(v_key, v_val);
    END IF;
  END LOOP;
  RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION public.redact_sensitive_json(jsonb) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.canonicalize_audit_json(p_input jsonb)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  -- Deterministic canonical serialization: recursively sort object keys.
  WITH RECURSIVE walk(node) AS (SELECT p_input)
  SELECT CASE
    WHEN p_input IS NULL THEN 'null'
    WHEN jsonb_typeof(p_input) = 'object' THEN
      '{' || COALESCE((
        SELECT string_agg(
          to_json(k.key)::text || ':' || public.canonicalize_audit_json(k.value),
          ',' ORDER BY k.key
        )
        FROM jsonb_each(p_input) k
      ), '') || '}'
    WHEN jsonb_typeof(p_input) = 'array' THEN
      '[' || COALESCE((
        SELECT string_agg(public.canonicalize_audit_json(e.value), ',' ORDER BY e.ord)
        FROM jsonb_array_elements(p_input) WITH ORDINALITY e(value, ord)
      ), '') || ']'
    ELSE p_input::text
  END;
$$;
REVOKE ALL ON FUNCTION public.canonicalize_audit_json(jsonb) FROM PUBLIC;

-- =========================================================================
-- Genesis hash for chain
-- =========================================================================
CREATE OR REPLACE FUNCTION public.audit_genesis_hash()
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public
AS $$ SELECT '0000000000000000000000000000000000000000000000000000000000000000'::text $$;
REVOKE ALL ON FUNCTION public.audit_genesis_hash() FROM PUBLIC;

-- =========================================================================
-- Trusted writer: append_audit_event
-- =========================================================================
CREATE OR REPLACE FUNCTION public.append_audit_event(
  p_event_type      text,
  p_event_category  public.audit_event_category,
  p_severity        public.audit_severity,
  p_action          text,
  p_outcome         public.audit_outcome,
  p_tenant_id       uuid    DEFAULT NULL,
  p_facility_id     uuid    DEFAULT NULL,
  p_department_id   uuid    DEFAULT NULL,
  p_actor_user_id   uuid    DEFAULT NULL,
  p_actor_type      public.audit_actor_type DEFAULT 'USER',
  p_subject_type    text    DEFAULT NULL,
  p_subject_id      uuid    DEFAULT NULL,
  p_resource_type   text    DEFAULT NULL,
  p_resource_id     uuid    DEFAULT NULL,
  p_resource_name   text    DEFAULT NULL,
  p_correlation_id  uuid    DEFAULT NULL,
  p_causation_id    uuid    DEFAULT NULL,
  p_request_id      text    DEFAULT NULL,
  p_session_hash    text    DEFAULT NULL,
  p_client_ip_hash  text    DEFAULT NULL,
  p_user_agent      text    DEFAULT NULL,
  p_request_method  text    DEFAULT NULL,
  p_request_route   text    DEFAULT NULL,
  p_before          jsonb   DEFAULT '{}'::jsonb,
  p_after           jsonb   DEFAULT '{}'::jsonb,
  p_change_summary  text    DEFAULT NULL,
  p_metadata        jsonb   DEFAULT '{}'::jsonb
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id               uuid := gen_random_uuid();
  v_now              timestamptz := now();
  v_auth_user_id     uuid;
  v_actor_profile_id uuid;
  v_actor_name       text;
  v_actor_roles      jsonb := '[]'::jsonb;
  v_actor_perms      jsonb := '[]'::jsonb;
  v_before_r         jsonb;
  v_after_r          jsonb;
  v_meta_r           jsonb;
  v_tenant_key       text;
  v_prev_hash        text;
  v_canonical        text;
  v_event_hash       text;
  v_auth_ver         integer;
  v_audit_ver        integer;
  v_ua_short         text;
BEGIN
  IF p_event_type IS NULL OR char_length(p_event_type) = 0 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: event_type_required' USING ERRCODE = '22000';
  END IF;
  IF p_action IS NULL OR char_length(p_action) = 0 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: action_required' USING ERRCODE = '22000';
  END IF;

  v_auth_user_id     := auth.uid();
  v_actor_profile_id := p_actor_user_id;
  IF v_actor_profile_id IS NULL AND v_auth_user_id IS NOT NULL THEN
    SELECT id, display_name INTO v_actor_profile_id, v_actor_name
      FROM public.user_profiles WHERE auth_user_id = v_auth_user_id LIMIT 1;
  ELSIF v_actor_profile_id IS NOT NULL THEN
    SELECT display_name INTO v_actor_name FROM public.user_profiles WHERE id = v_actor_profile_id;
  END IF;

  IF v_auth_user_id IS NOT NULL THEN
    SELECT COALESCE(jsonb_agg(DISTINCT c ORDER BY c), '[]'::jsonb)
      INTO v_actor_roles
      FROM public.current_user_role_codes() c;
    SELECT COALESCE(jsonb_agg(DISTINCT c ORDER BY c), '[]'::jsonb)
      INTO v_actor_perms
      FROM public.current_user_permission_codes() c;
  END IF;

  v_before_r := public.redact_sensitive_json(COALESCE(p_before, '{}'::jsonb));
  v_after_r  := public.redact_sensitive_json(COALESCE(p_after,  '{}'::jsonb));
  v_meta_r   := public.redact_sensitive_json(COALESCE(p_metadata,'{}'::jsonb));

  IF pg_column_size(v_before_r) > 65536 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: before_json_too_large' USING ERRCODE = '22000';
  END IF;
  IF pg_column_size(v_after_r) > 65536 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: after_json_too_large' USING ERRCODE = '22000';
  END IF;
  IF pg_column_size(v_meta_r) > 32768 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: metadata_too_large' USING ERRCODE = '22000';
  END IF;

  v_ua_short := CASE WHEN p_user_agent IS NULL THEN NULL ELSE left(p_user_agent, 256) END;

  v_auth_ver  := public.authorization_model_version();
  v_audit_ver := public.audit_model_version();

  v_tenant_key := COALESCE(p_tenant_id::text, '__global__');

  -- Serialize chain updates per tenant key.
  PERFORM pg_advisory_xact_lock(hashtext('audit_chain_' || v_tenant_key));

  SELECT head_hash INTO v_prev_hash
    FROM public.audit_chain_heads WHERE tenant_key = v_tenant_key FOR UPDATE;
  IF v_prev_hash IS NULL THEN
    v_prev_hash := public.audit_genesis_hash();
  END IF;

  v_canonical := public.canonicalize_audit_json(jsonb_build_object(
    'id', v_id,
    'tenantId', p_tenant_id,
    'facilityId', p_facility_id,
    'departmentId', p_department_id,
    'eventType', p_event_type,
    'eventCategory', p_event_category::text,
    'severity', p_severity::text,
    'action', p_action,
    'outcome', p_outcome::text,
    'actorUserId', v_actor_profile_id,
    'actorAuthUserId', v_auth_user_id,
    'actorType', p_actor_type::text,
    'actorRoles', v_actor_roles,
    'actorPerms', v_actor_perms,
    'subjectType', p_subject_type,
    'subjectId', p_subject_id,
    'resourceType', p_resource_type,
    'resourceId', p_resource_id,
    'correlationId', p_correlation_id,
    'causationId', p_causation_id,
    'before', v_before_r,
    'after', v_after_r,
    'metadata', v_meta_r,
    'occurredAt', to_jsonb(v_now),
    'authVer', v_auth_ver,
    'auditVer', v_audit_ver,
    'previousHash', v_prev_hash
  ));

  v_event_hash := encode(digest(v_canonical, 'sha256'), 'hex');

  INSERT INTO public.audit_events (
    id, tenant_id, facility_id, department_id,
    event_type, event_category, severity, action, outcome,
    actor_user_id, actor_auth_user_id, actor_type, actor_display_name_snapshot,
    actor_roles_snapshot, actor_permissions_snapshot,
    subject_type, subject_id, resource_type, resource_id, resource_name_snapshot,
    correlation_id, causation_id, request_id, session_hash, client_ip_hash,
    user_agent_summary, request_method, request_route,
    before_json, after_json, change_summary, metadata,
    occurred_at, recorded_at, authorization_model_version, audit_model_version,
    previous_hash, event_hash
  ) VALUES (
    v_id, p_tenant_id, p_facility_id, p_department_id,
    p_event_type, p_event_category, p_severity, p_action, p_outcome,
    v_actor_profile_id, v_auth_user_id, p_actor_type, v_actor_name,
    v_actor_roles, v_actor_perms,
    p_subject_type, p_subject_id, p_resource_type, p_resource_id, p_resource_name,
    p_correlation_id, p_causation_id, p_request_id, p_session_hash, p_client_ip_hash,
    v_ua_short, p_request_method, p_request_route,
    v_before_r, v_after_r, p_change_summary, v_meta_r,
    v_now, v_now, v_auth_ver, v_audit_ver,
    v_prev_hash, v_event_hash
  );

  INSERT INTO public.audit_chain_heads (tenant_key, tenant_id, head_hash, head_event_id, event_count, updated_at)
  VALUES (v_tenant_key, p_tenant_id, v_event_hash, v_id, 1, v_now)
  ON CONFLICT (tenant_key) DO UPDATE
    SET head_hash = EXCLUDED.head_hash,
        head_event_id = EXCLUDED.head_event_id,
        event_count = public.audit_chain_heads.event_count + 1,
        updated_at = v_now;

  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.append_audit_event(
  text, public.audit_event_category, public.audit_severity, text, public.audit_outcome,
  uuid, uuid, uuid, uuid, public.audit_actor_type,
  text, uuid, text, uuid, text, uuid, uuid, text, text, text, text,
  text, text, jsonb, jsonb, text, jsonb
) FROM PUBLIC;

-- Only service_role (backend) may append.
GRANT EXECUTE ON FUNCTION public.append_audit_event(
  text, public.audit_event_category, public.audit_severity, text, public.audit_outcome,
  uuid, uuid, uuid, uuid, public.audit_actor_type,
  text, uuid, text, uuid, text, uuid, uuid, text, text, text, text,
  text, text, jsonb, jsonb, text, jsonb
) TO service_role;

-- =========================================================================
-- New permissions (audit.*)
-- =========================================================================
INSERT INTO public.permissions (code, module, resource, action, description, risk_level, is_system, status)
VALUES
  ('audit.event.read','audit','event','read','Read audit events within scope','MEDIUM',true,'ACTIVE'),
  ('audit.security.read','audit','security','read','Read SECURITY-category audit events','HIGH',true,'ACTIVE'),
  ('audit.integrity.verify','audit','integrity','verify','Verify audit hash chain integrity','HIGH',true,'ACTIVE'),
  ('audit.retention.read','audit','retention','read','Read retention policies','LOW',true,'ACTIVE'),
  ('audit.export.request','audit','export','request','Request audit export','HIGH',true,'ACTIVE')
ON CONFLICT (code) DO NOTHING;

-- Map to SYSTEM_ADMIN + AUDITOR + TENANT_ADMIN
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
  FROM public.roles r
  JOIN public.permissions p ON p.code IN
    ('audit.event.read','audit.security.read','audit.integrity.verify',
     'audit.retention.read','audit.export.request')
 WHERE r.code IN ('SYSTEM_ADMIN','AUDITOR','TENANT_ADMIN')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- =========================================================================
-- RLS
-- =========================================================================
ALTER TABLE public.audit_events              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_events              FORCE ROW LEVEL SECURITY;
ALTER TABLE public.audit_chain_heads         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_chain_heads         FORCE ROW LEVEL SECURITY;
ALTER TABLE public.audit_retention_policies  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_retention_policies  FORCE ROW LEVEL SECURITY;
ALTER TABLE public.audit_export_requests    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_export_requests    FORCE ROW LEVEL SECURITY;

-- audit_events: permission-aware, tenant-scoped read
DROP POLICY IF EXISTS audit_events_read ON public.audit_events;
CREATE POLICY audit_events_read ON public.audit_events
  FOR SELECT TO authenticated
  USING (
    (
      event_category = 'SECURITY'::public.audit_event_category
      AND (
        public.has_permission('audit.security.read')
        OR (tenant_id IS NOT NULL AND public.has_permission_in_tenant('audit.security.read', tenant_id))
      )
    )
    OR
    (
      event_category <> 'SECURITY'::public.audit_event_category
      AND (
        public.has_permission('audit.event.read')
        OR (tenant_id IS NOT NULL AND public.has_permission_in_tenant('audit.event.read', tenant_id))
      )
    )
  );

DROP POLICY IF EXISTS audit_chain_heads_read ON public.audit_chain_heads;
CREATE POLICY audit_chain_heads_read ON public.audit_chain_heads
  FOR SELECT TO authenticated
  USING (
    public.has_permission('audit.integrity.verify')
    OR (tenant_id IS NOT NULL AND public.has_permission_in_tenant('audit.integrity.verify', tenant_id))
  );

DROP POLICY IF EXISTS audit_retention_policies_read ON public.audit_retention_policies;
CREATE POLICY audit_retention_policies_read ON public.audit_retention_policies
  FOR SELECT TO authenticated
  USING (
    public.has_permission('audit.retention.read')
    OR (tenant_id IS NOT NULL AND public.has_permission_in_tenant('audit.retention.read', tenant_id))
  );

DROP POLICY IF EXISTS audit_export_requests_read ON public.audit_export_requests;
CREATE POLICY audit_export_requests_read ON public.audit_export_requests
  FOR SELECT TO authenticated
  USING (
    public.has_permission('audit.export.request')
    OR (tenant_id IS NOT NULL AND public.has_permission_in_tenant('audit.export.request', tenant_id))
  );

DROP POLICY IF EXISTS audit_export_requests_insert_self ON public.audit_export_requests;
CREATE POLICY audit_export_requests_insert_self ON public.audit_export_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      public.has_permission('audit.export.request')
      OR (tenant_id IS NOT NULL AND public.has_permission_in_tenant('audit.export.request', tenant_id))
    )
    AND requested_by = public.current_application_user_id()
  );

-- =========================================================================
-- Read model
-- =========================================================================
CREATE OR REPLACE FUNCTION public.get_audit_events(
  p_tenant_id       uuid    DEFAULT NULL,
  p_category        public.audit_event_category DEFAULT NULL,
  p_severity        public.audit_severity DEFAULT NULL,
  p_event_type      text    DEFAULT NULL,
  p_actor_user_id   uuid    DEFAULT NULL,
  p_resource_type   text    DEFAULT NULL,
  p_resource_id     uuid    DEFAULT NULL,
  p_from            timestamptz DEFAULT NULL,
  p_to              timestamptz DEFAULT NULL,
  p_limit           integer DEFAULT 50,
  p_offset          integer DEFAULT 0
) RETURNS SETOF public.audit_events
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT * FROM public.audit_events
   WHERE (p_tenant_id     IS NULL OR tenant_id = p_tenant_id)
     AND (p_category      IS NULL OR event_category = p_category)
     AND (p_severity      IS NULL OR severity = p_severity)
     AND (p_event_type    IS NULL OR event_type = p_event_type)
     AND (p_actor_user_id IS NULL OR actor_user_id = p_actor_user_id)
     AND (p_resource_type IS NULL OR resource_type = p_resource_type)
     AND (p_resource_id   IS NULL OR resource_id = p_resource_id)
     AND (p_from          IS NULL OR recorded_at >= p_from)
     AND (p_to            IS NULL OR recorded_at <= p_to)
   ORDER BY recorded_at DESC, id DESC
   LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 200)
   OFFSET GREATEST(COALESCE(p_offset, 0), 0);
$$;
REVOKE ALL ON FUNCTION public.get_audit_events(uuid,public.audit_event_category,public.audit_severity,text,uuid,text,uuid,timestamptz,timestamptz,integer,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_audit_events(uuid,public.audit_event_category,public.audit_severity,text,uuid,text,uuid,timestamptz,timestamptz,integer,integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_audit_event(p_id uuid)
RETURNS public.audit_events LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT * FROM public.audit_events WHERE id = p_id;
$$;
REVOKE ALL ON FUNCTION public.get_audit_event(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_audit_event(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_audit_statistics(
  p_tenant_id uuid DEFAULT NULL,
  p_from timestamptz DEFAULT NULL,
  p_to   timestamptz DEFAULT NULL
) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'total', COALESCE(count(*), 0),
    'byCategory', COALESCE((
      SELECT jsonb_object_agg(event_category::text, cnt)
        FROM (SELECT event_category, count(*) cnt
                FROM public.audit_events
               WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id)
                 AND (p_from IS NULL OR recorded_at >= p_from)
                 AND (p_to   IS NULL OR recorded_at <= p_to)
               GROUP BY event_category) x
    ), '{}'::jsonb),
    'bySeverity', COALESCE((
      SELECT jsonb_object_agg(severity::text, cnt)
        FROM (SELECT severity, count(*) cnt
                FROM public.audit_events
               WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id)
                 AND (p_from IS NULL OR recorded_at >= p_from)
                 AND (p_to   IS NULL OR recorded_at <= p_to)
               GROUP BY severity) y
    ), '{}'::jsonb),
    'byOutcome', COALESCE((
      SELECT jsonb_object_agg(outcome::text, cnt)
        FROM (SELECT outcome, count(*) cnt
                FROM public.audit_events
               WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id)
                 AND (p_from IS NULL OR recorded_at >= p_from)
                 AND (p_to   IS NULL OR recorded_at <= p_to)
               GROUP BY outcome) z
    ), '{}'::jsonb)
  )
  FROM public.audit_events
  WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id)
    AND (p_from IS NULL OR recorded_at >= p_from)
    AND (p_to   IS NULL OR recorded_at <= p_to);
$$;
REVOKE ALL ON FUNCTION public.get_audit_statistics(uuid,timestamptz,timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_audit_statistics(uuid,timestamptz,timestamptz) TO authenticated;

-- =========================================================================
-- Integrity verification
-- =========================================================================
CREATE OR REPLACE FUNCTION public.verify_audit_chain(p_tenant_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_tenant_key text := COALESCE(p_tenant_id::text, '__global__');
  v_expected   text := public.audit_genesis_hash();
  v_checked    bigint := 0;
  v_verified   bigint := 0;
  v_broken_id  uuid;
  v_broken_prev text;
  v_broken_actual text;
  r RECORD;
  v_authorized boolean;
BEGIN
  v_authorized := public.has_permission('audit.integrity.verify')
    OR (p_tenant_id IS NOT NULL AND public.has_permission_in_tenant('audit.integrity.verify', p_tenant_id));
  IF NOT v_authorized THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: audit.integrity.verify' USING ERRCODE = '42501';
  END IF;

  FOR r IN
    SELECT id, previous_hash, event_hash
      FROM public.audit_events
     WHERE (p_tenant_id IS NULL AND tenant_id IS NULL)
        OR (p_tenant_id IS NOT NULL AND tenant_id = p_tenant_id)
     ORDER BY recorded_at ASC, id ASC
  LOOP
    v_checked := v_checked + 1;
    IF r.previous_hash <> v_expected THEN
      v_broken_id := r.id;
      v_broken_prev := v_expected;
      v_broken_actual := r.previous_hash;
      EXIT;
    END IF;
    v_verified := v_verified + 1;
    v_expected := r.event_hash;
  END LOOP;

  RETURN jsonb_build_object(
    'tenantKey', v_tenant_key,
    'eventsChecked', v_checked,
    'verified', v_verified,
    'brokenEventId', v_broken_id,
    'expectedPreviousHash', v_broken_prev,
    'actualPreviousHash', v_broken_actual,
    'headHash', v_expected,
    'verifiedAt', to_jsonb(now())
  );
END;
$$;
REVOKE ALL ON FUNCTION public.verify_audit_chain(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_audit_chain(uuid) TO authenticated;

-- =========================================================================
-- Wrap grant/revoke/suspend/resume with audit emission
-- =========================================================================
CREATE OR REPLACE FUNCTION public.grant_user_role_assignment(
  p_target_user_id uuid, p_role_code text, p_scope_type public.permission_scope,
  p_tenant_id uuid, p_facility_id uuid, p_department_id uuid,
  p_valid_from timestamptz DEFAULT NULL, p_valid_to timestamptz DEFAULT NULL,
  p_grant_reason text DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_caller_profile uuid;
  v_role_id        uuid;
  v_role_scope     public.permission_scope;
  v_target_status  public.user_profile_status;
  v_existing_id    uuid;
  v_new_id         uuid;
BEGIN
  v_caller_profile := public.current_application_user_id();
  IF v_caller_profile IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '28000';
  END IF;
  IF v_caller_profile = p_target_user_id THEN
    PERFORM public.append_audit_event('PRIVILEGE_ESCALATION_BLOCKED','SECURITY','HIGH','role.grant','DENIED',
      p_tenant_id,p_facility_id,p_department_id,v_caller_profile,'USER',
      'user_role_assignment',NULL,'role',NULL,p_role_code,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
      '{}'::jsonb,'{}'::jsonb,'self_grant_forbidden',
      jsonb_build_object('reason','self_grant_forbidden','roleCode',p_role_code));
    RAISE EXCEPTION 'PERMISSION_DENIED: self_grant_forbidden' USING ERRCODE = '42501';
  END IF;
  SELECT status INTO v_target_status FROM public.user_profiles WHERE id = p_target_user_id;
  IF v_target_status IS NULL THEN
    RAISE EXCEPTION 'NOT_FOUND: target_profile' USING ERRCODE = 'P0002';
  END IF;
  IF v_target_status <> 'ACTIVE' THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: target_profile_inactive' USING ERRCODE = '22000';
  END IF;
  SELECT r.id, r.scope_type INTO v_role_id, v_role_scope
    FROM public.roles r
   WHERE r.code = p_role_code AND r.status = 'ACTIVE'
     AND (r.is_system = true OR r.tenant_id = p_tenant_id)
   LIMIT 1;
  IF v_role_id IS NULL THEN
    RAISE EXCEPTION 'NOT_FOUND: role' USING ERRCODE = 'P0002';
  END IF;
  IF v_role_scope <> p_scope_type THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: scope_role_mismatch' USING ERRCODE = '22000';
  END IF;
  IF p_scope_type <> 'GLOBAL' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.organization_memberships m
        JOIN public.user_profiles p ON p.auth_user_id = m.user_id
       WHERE p.id = p_target_user_id
         AND m.tenant_id = p_tenant_id
         AND public.membership_is_valid(m.status, m.valid_from, m.valid_to)
    ) THEN
      RAISE EXCEPTION 'VALIDATION_ERROR: target_membership_invalid' USING ERRCODE = '22000';
    END IF;
  END IF;
  IF NOT public.can_grant_role(p_role_code, p_scope_type, p_tenant_id, p_facility_id, p_department_id) THEN
    PERFORM public.append_audit_event('PRIVILEGE_ESCALATION_BLOCKED','SECURITY','HIGH','role.grant','DENIED',
      p_tenant_id,p_facility_id,p_department_id,v_caller_profile,'USER',
      'user_role_assignment',NULL,'role',NULL,p_role_code,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
      '{}'::jsonb,jsonb_build_object('targetUserId',p_target_user_id,'roleCode',p_role_code,'scopeType',p_scope_type::text),
      'grant_ceiling_denied',jsonb_build_object('reason','grant_ceiling'));
    RAISE EXCEPTION 'PERMISSION_DENIED: grant_ceiling' USING ERRCODE = '42501';
  END IF;

  SELECT id INTO v_existing_id
    FROM public.user_role_assignments
   WHERE user_id = p_target_user_id
     AND role_id = v_role_id
     AND scope_type = p_scope_type
     AND tenant_id     IS NOT DISTINCT FROM p_tenant_id
     AND facility_id   IS NOT DISTINCT FROM p_facility_id
     AND department_id IS NOT DISTINCT FROM p_department_id
     AND status = 'ACTIVE'
   LIMIT 1;
  IF v_existing_id IS NOT NULL THEN
    RETURN v_existing_id;
  END IF;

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

  RETURN v_new_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.revoke_user_role_assignment(p_assignment_id uuid, p_expected_version bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_caller_profile uuid; v_ura public.user_role_assignments%ROWTYPE; v_role_code text;
BEGIN
  v_caller_profile := public.current_application_user_id();
  IF v_caller_profile IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '28000'; END IF;
  SELECT * INTO v_ura FROM public.user_role_assignments WHERE id = p_assignment_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: assignment' USING ERRCODE = 'P0002'; END IF;
  IF v_ura.row_version <> p_expected_version THEN
    PERFORM public.append_audit_event('STALE_VERSION_REJECTED','SECURITY','MEDIUM','role.revoke','DENIED',
      v_ura.tenant_id,v_ura.facility_id,v_ura.department_id,v_caller_profile,'USER',
      'user_role_assignment',p_assignment_id,'user_role_assignment',p_assignment_id,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
      '{}'::jsonb,jsonb_build_object('assignmentId',p_assignment_id),'stale_version',
      jsonb_build_object('expected',p_expected_version,'actual',v_ura.row_version));
    RAISE EXCEPTION 'STALE_VERSION' USING ERRCODE = '40001';
  END IF;
  IF v_ura.user_id = v_caller_profile THEN
    PERFORM public.append_audit_event('PRIVILEGE_ESCALATION_BLOCKED','SECURITY','HIGH','role.revoke','DENIED',
      v_ura.tenant_id,v_ura.facility_id,v_ura.department_id,v_caller_profile,'USER',
      'user_role_assignment',p_assignment_id,'user_role_assignment',p_assignment_id,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
      '{}'::jsonb,'{}'::jsonb,'self_revoke_forbidden',jsonb_build_object('reason','self_revoke_forbidden'));
    RAISE EXCEPTION 'PERMISSION_DENIED: self_revoke_forbidden' USING ERRCODE = '42501';
  END IF;
  SELECT code INTO v_role_code FROM public.roles WHERE id = v_ura.role_id;
  IF NOT public.can_grant_role(v_role_code, v_ura.scope_type, v_ura.tenant_id, v_ura.facility_id, v_ura.department_id) THEN
    PERFORM public.append_audit_event('PRIVILEGE_ESCALATION_BLOCKED','SECURITY','HIGH','role.revoke','DENIED',
      v_ura.tenant_id,v_ura.facility_id,v_ura.department_id,v_caller_profile,'USER',
      'user_role_assignment',p_assignment_id,'user_role_assignment',p_assignment_id,v_role_code,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
      '{}'::jsonb,'{}'::jsonb,'revoke_ceiling_denied',jsonb_build_object('reason','grant_ceiling'));
    RAISE EXCEPTION 'PERMISSION_DENIED: grant_ceiling' USING ERRCODE = '42501';
  END IF;
  IF v_ura.status = 'REVOKED' THEN RETURN; END IF;
  UPDATE public.user_role_assignments
     SET status='REVOKED', valid_to = LEAST(COALESCE(valid_to,now()), now()),
         updated_by = v_caller_profile, row_version = row_version + 1
   WHERE id = p_assignment_id;
  PERFORM public.append_audit_event('ROLE_REVOKED','RBAC','MEDIUM','role.revoke','SUCCESS',
    v_ura.tenant_id,v_ura.facility_id,v_ura.department_id,v_caller_profile,'USER',
    'user_role_assignment',p_assignment_id,'user_role_assignment',p_assignment_id,v_role_code,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
    to_jsonb(v_ura),jsonb_build_object('status','REVOKED'),NULL,'{}'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.suspend_user_role_assignment(p_assignment_id uuid, p_expected_version bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_caller_profile uuid; v_ura public.user_role_assignments%ROWTYPE; v_role_code text;
BEGIN
  v_caller_profile := public.current_application_user_id();
  IF v_caller_profile IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '28000'; END IF;
  SELECT * INTO v_ura FROM public.user_role_assignments WHERE id = p_assignment_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: assignment' USING ERRCODE = 'P0002'; END IF;
  IF v_ura.row_version <> p_expected_version THEN RAISE EXCEPTION 'STALE_VERSION' USING ERRCODE = '40001'; END IF;
  IF v_ura.user_id = v_caller_profile THEN RAISE EXCEPTION 'PERMISSION_DENIED: self_suspend_forbidden' USING ERRCODE = '42501'; END IF;
  SELECT code INTO v_role_code FROM public.roles WHERE id = v_ura.role_id;
  IF NOT public.can_grant_role(v_role_code, v_ura.scope_type, v_ura.tenant_id, v_ura.facility_id, v_ura.department_id) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: grant_ceiling' USING ERRCODE = '42501';
  END IF;
  IF v_ura.status IN ('REVOKED','EXPIRED') THEN RAISE EXCEPTION 'CONFLICT: terminal_state' USING ERRCODE = '55000'; END IF;
  IF v_ura.status = 'SUSPENDED' THEN RETURN; END IF;
  UPDATE public.user_role_assignments SET status='SUSPENDED', updated_by=v_caller_profile, row_version=row_version+1 WHERE id=p_assignment_id;
  PERFORM public.append_audit_event('ROLE_SUSPENDED','RBAC','MEDIUM','role.suspend','SUCCESS',
    v_ura.tenant_id,v_ura.facility_id,v_ura.department_id,v_caller_profile,'USER',
    'user_role_assignment',p_assignment_id,'user_role_assignment',p_assignment_id,v_role_code,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
    to_jsonb(v_ura),jsonb_build_object('status','SUSPENDED'),NULL,'{}'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.resume_user_role_assignment(p_assignment_id uuid, p_expected_version bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_caller_profile uuid; v_ura public.user_role_assignments%ROWTYPE; v_role_code text;
BEGIN
  v_caller_profile := public.current_application_user_id();
  IF v_caller_profile IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '28000'; END IF;
  SELECT * INTO v_ura FROM public.user_role_assignments WHERE id = p_assignment_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: assignment' USING ERRCODE = 'P0002'; END IF;
  IF v_ura.row_version <> p_expected_version THEN RAISE EXCEPTION 'STALE_VERSION' USING ERRCODE = '40001'; END IF;
  IF v_ura.user_id = v_caller_profile THEN RAISE EXCEPTION 'PERMISSION_DENIED: self_resume_forbidden' USING ERRCODE = '42501'; END IF;
  SELECT code INTO v_role_code FROM public.roles WHERE id = v_ura.role_id;
  IF NOT public.can_grant_role(v_role_code, v_ura.scope_type, v_ura.tenant_id, v_ura.facility_id, v_ura.department_id) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: grant_ceiling' USING ERRCODE = '42501';
  END IF;
  IF v_ura.status IN ('REVOKED','EXPIRED') THEN RAISE EXCEPTION 'CONFLICT: terminal_state' USING ERRCODE = '55000'; END IF;
  IF v_ura.status = 'ACTIVE' THEN RETURN; END IF;
  UPDATE public.user_role_assignments SET status='ACTIVE', updated_by=v_caller_profile, row_version=row_version+1 WHERE id=p_assignment_id;
  PERFORM public.append_audit_event('ROLE_RESUMED','RBAC','MEDIUM','role.resume','SUCCESS',
    v_ura.tenant_id,v_ura.facility_id,v_ura.department_id,v_caller_profile,'USER',
    'user_role_assignment',p_assignment_id,'user_role_assignment',p_assignment_id,v_role_code,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
    to_jsonb(v_ura),jsonb_build_object('status','ACTIVE'),NULL,'{}'::jsonb);
END;
$$;
