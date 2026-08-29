-- ============================================================================
-- BE-1.7 Turn A — Notification Platform & Delivery Preference Foundation
-- Migration: notification_create_platform_foundation
-- Purpose: Multi-channel notification platform DB layer (11 tables, RPCs,
--   RLS, seeds). IN_APP fully wired; EMAIL/SMS/PUSH recorded honestly.
-- Scope: notification    Risk: HIGH    Backward compatible: yes (additive)
-- Author: platform       Related stage: BE-1.7 Turn A — Database Foundation
-- Verification: supabase/tests/sql/070_notification_platform.sql (Turn B)
-- Rollback: forward-fix migration only.
-- ============================================================================

BEGIN;

-- ==================== ENUMS ====================
CREATE TYPE public.notification_channel AS ENUM ('IN_APP','EMAIL','SMS','PUSH','WEBHOOK','VOICE');
CREATE TYPE public.notification_category AS ENUM ('SECURITY','SYSTEM','ACCOUNT','TRAINING','REFERRAL','CERTIFICATE','DOCUMENT','WORKFLOW','INTEGRATION','REPORTING','MAINTENANCE','ANNOUNCEMENT');
CREATE TYPE public.notification_severity AS ENUM ('INFO','SUCCESS','WARNING','HIGH','CRITICAL');
CREATE TYPE public.notification_priority AS ENUM ('LOW','NORMAL','HIGH','URGENT');
CREATE TYPE public.notification_status AS ENUM ('ACTIVE','PARTIALLY_DELIVERED','DELIVERED','SUPPRESSED','CANCELLED','EXPIRED');
CREATE TYPE public.notification_delivery_status AS ENUM ('PENDING','SCHEDULED','CLAIMED','SENDING','SENT','DELIVERED','RETRY','FAILED','SUPPRESSED','CANCELLED','EXPIRED');
CREATE TYPE public.notification_attempt_status AS ENUM ('STARTED','ACCEPTED','DELIVERED','FAILED_RETRYABLE','FAILED_PERMANENT','SUPPRESSED','CANCELLED','TIMED_OUT','ABANDONED');
CREATE TYPE public.notification_recipient_type AS ENUM ('USER','ROLE','GROUP','TENANT_ADMINS','FACILITY_ADMINS','DEPARTMENT_ADMINS');
CREATE TYPE public.notification_digest_mode AS ENUM ('IMMEDIATE','HOURLY','DAILY','WEEKLY','OFF');
CREATE TYPE public.notification_suppression_type AS ENUM (
  'USER_PREFERENCE','TENANT_POLICY','MANDATORY_CHANNEL_NOT_CONFIGURED','QUIET_HOURS_DEFERRED',
  'DUPLICATE','RATE_LIMIT','RECIPIENT_INACTIVE','RECIPIENT_UNRESOLVED','CHANNEL_UNAVAILABLE',
  'CLASSIFICATION_RESTRICTED','EXPIRED','OPERATOR_CANCELLED','SECURITY_POLICY'
);
CREATE TYPE public.notification_classification AS ENUM ('PUBLIC','INTERNAL','SENSITIVE','RESTRICTED');
CREATE TYPE public.notification_source_type AS ENUM ('APP_COMMAND','INTEGRATION_EVENT','BACKGROUND_JOB','SCHEDULE','OPERATOR','SECURITY_EVENT','SYSTEM');

-- ==================== MODEL VERSION ====================
CREATE OR REPLACE FUNCTION public.notification_model_version()
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public AS $$ SELECT 1 $$;
REVOKE EXECUTE ON FUNCTION public.notification_model_version() FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.notification_model_version() TO authenticated, service_role;

-- ==================== REDACTION / HASHING ====================
CREATE OR REPLACE FUNCTION public.redact_notification_json(p jsonb)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE
  v_result jsonb; v_key text; v_val jsonb;
  v_blocked text[] := ARRAY[
    'password','password_hash','access_token','refresh_token','authorization','cookie','set-cookie',
    'api_key','apikey','service_role','service_role_key','private_key','client_secret','secret',
    'otp','mfa_code','mfa','totp','recovery_code','session_token','jwt','raw_token',
    'medical_record','clinical_note','diagnosis','patient_name','patient_address','patient_phone','patient_email',
    'national_id','identity_card','identity_card_number','passport','insurance_number','biometric','genetic_data','ssn'
  ];
BEGIN
  IF p IS NULL THEN RETURN '{}'::jsonb; END IF;
  IF jsonb_typeof(p) = 'array' THEN
    RETURN COALESCE((SELECT jsonb_agg(public.redact_notification_json(e)) FROM jsonb_array_elements(p) e), '[]'::jsonb);
  END IF;
  IF jsonb_typeof(p) <> 'object' THEN RETURN p; END IF;
  v_result := '{}'::jsonb;
  FOR v_key, v_val IN SELECT * FROM jsonb_each(p) LOOP
    IF lower(v_key) = ANY(v_blocked) THEN
      v_result := v_result || jsonb_build_object(v_key, '[REDACTED]');
    ELSIF jsonb_typeof(v_val) IN ('object','array') THEN
      v_result := v_result || jsonb_build_object(v_key, public.redact_notification_json(v_val));
    ELSE
      v_result := v_result || jsonb_build_object(v_key, v_val);
    END IF;
  END LOOP;
  RETURN v_result;
END; $$;

CREATE OR REPLACE FUNCTION public.canonicalize_notification_json(p_input jsonb)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT public.canonicalize_audit_json(p_input);
$$;

CREATE OR REPLACE FUNCTION public.calculate_notification_payload_hash(p_payload jsonb)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public, extensions AS $$
  SELECT encode(extensions.digest(
    public.canonicalize_notification_json(public.redact_notification_json(COALESCE(p_payload,'{}'::jsonb))),
    'sha256'
  ), 'hex');
$$;

CREATE OR REPLACE FUNCTION public.calculate_notification_hash(p_envelope jsonb)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public, extensions AS $$
  SELECT encode(extensions.digest(
    public.canonicalize_notification_json(COALESCE(p_envelope,'{}'::jsonb)),
    'sha256'
  ), 'hex');
$$;

-- ==================== ACTION URL VALIDATOR ====================
CREATE OR REPLACE FUNCTION public.validate_notification_action_url(p_url text)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE v_lower text;
BEGIN
  IF p_url IS NULL OR length(p_url) = 0 THEN RETURN true; END IF;
  IF length(p_url) > 2000 THEN RETURN false; END IF;
  v_lower := lower(trim(p_url));
  IF v_lower ~ '^/[a-z0-9/_.\-?=&%#]*$' THEN RETURN true; END IF;
  IF v_lower ~ '^(javascript|data|vbscript|file|about|blob|jar|ftp)\s*:' THEN RETURN false; END IF;
  IF v_lower ~ '^https?://[^/]*:[^/]*@' THEN RETURN false; END IF;
  IF v_lower ~ '^https?://' THEN
    IF v_lower ~ '(access_token|service_role|api_key|apikey)=' THEN RETURN false; END IF;
    RETURN true;
  END IF;
  RETURN false;
END; $$;

-- ==================== QUIET HOURS ====================
CREATE OR REPLACE FUNCTION public.is_within_notification_quiet_hours(
  p_enabled boolean, p_start time, p_end time, p_timezone text, p_at timestamptz DEFAULT now()
) RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE v_local time; v_tz text;
BEGIN
  IF p_enabled IS NOT TRUE OR p_start IS NULL OR p_end IS NULL THEN RETURN false; END IF;
  v_tz := COALESCE(NULLIF(trim(p_timezone),''), 'Asia/Ho_Chi_Minh');
  BEGIN v_local := (p_at AT TIME ZONE v_tz)::time;
  EXCEPTION WHEN OTHERS THEN v_local := (p_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::time; END;
  IF p_start = p_end THEN RETURN false; END IF;
  IF p_start < p_end THEN RETURN v_local >= p_start AND v_local < p_end;
  ELSE RETURN v_local >= p_start OR v_local < p_end; END IF;
END; $$;

-- ==================== notification_types ====================
CREATE TABLE public.notification_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_name text NOT NULL,
  notification_version integer NOT NULL CHECK (notification_version > 0),
  notification_key text GENERATED ALWAYS AS (notification_name || '.v' || notification_version::text) STORED,
  category public.notification_category NOT NULL,
  description text,
  default_severity public.notification_severity NOT NULL DEFAULT 'INFO',
  default_priority public.notification_priority NOT NULL DEFAULT 'NORMAL',
  default_channels public.notification_channel[] NOT NULL DEFAULT ARRAY['IN_APP']::public.notification_channel[],
  mandatory_channels public.notification_channel[] NOT NULL DEFAULT ARRAY[]::public.notification_channel[],
  payload_schema_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  payload_schema_hash text,
  payload_classification public.notification_classification NOT NULL DEFAULT 'INTERNAL',
  deduplication_window_seconds integer,
  default_expiration_seconds integer,
  is_active boolean NOT NULL DEFAULT true,
  is_internal boolean NOT NULL DEFAULT false,
  is_mandatory boolean NOT NULL DEFAULT false,
  allows_user_opt_out boolean NOT NULL DEFAULT true,
  supports_digest boolean NOT NULL DEFAULT false,
  contains_sensitive_data boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT notification_types_name_format CHECK (
    notification_name = lower(notification_name)
    AND notification_name ~ '^[a-z][a-z0-9]*(\.[a-z][a-z0-9\-]*)+$'
    AND notification_name NOT LIKE '% %'
    AND notification_name NOT LIKE '%*%'
  ),
  UNIQUE (notification_name, notification_version),
  UNIQUE (notification_key)
);
GRANT ALL ON public.notification_types TO service_role;
ALTER TABLE public.notification_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_types FORCE ROW LEVEL SECURITY;
CREATE TRIGGER notification_types_touch BEFORE UPDATE ON public.notification_types
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== notification_templates ====================
CREATE TABLE public.notification_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_type_id uuid NOT NULL REFERENCES public.notification_types(id) ON DELETE RESTRICT,
  template_key text NOT NULL DEFAULT 'default',
  channel public.notification_channel NOT NULL,
  default_locale text NOT NULL DEFAULT 'vi',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  row_version bigint NOT NULL DEFAULT 1,
  UNIQUE (notification_type_id, channel, template_key)
);
GRANT ALL ON public.notification_templates TO service_role;
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_templates FORCE ROW LEVEL SECURITY;
CREATE TRIGGER notification_templates_touch BEFORE UPDATE ON public.notification_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== notification_template_versions ====================
CREATE TABLE public.notification_template_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_template_id uuid NOT NULL REFERENCES public.notification_templates(id) ON DELETE RESTRICT,
  version_number integer NOT NULL CHECK (version_number > 0),
  locale text NOT NULL,
  subject_template text,
  title_template text NOT NULL,
  body_template text NOT NULL,
  short_body_template text,
  action_label_template text,
  action_url_template text,
  variable_schema_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  template_hash text NOT NULL,
  content_classification public.notification_classification NOT NULL DEFAULT 'INTERNAL',
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  retired_at timestamptz,
  created_by_user_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (notification_template_id, locale, version_number),
  CONSTRAINT ntv_size_body CHECK (char_length(body_template) <= 32768),
  CONSTRAINT ntv_size_title CHECK (char_length(title_template) <= 500),
  CONSTRAINT ntv_size_short CHECK (short_body_template IS NULL OR char_length(short_body_template) <= 1000),
  CONSTRAINT ntv_size_action_label CHECK (action_label_template IS NULL OR char_length(action_label_template) <= 200),
  CONSTRAINT ntv_size_action_url CHECK (action_url_template IS NULL OR char_length(action_url_template) <= 2000)
);
CREATE INDEX ntv_by_template_locale ON public.notification_template_versions (notification_template_id, locale, version_number DESC);
CREATE UNIQUE INDEX ntv_one_active_published
  ON public.notification_template_versions (notification_template_id, locale)
  WHERE is_published = true AND retired_at IS NULL;
GRANT ALL ON public.notification_template_versions TO service_role;
ALTER TABLE public.notification_template_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_template_versions FORCE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.notification_template_versions_enforce_immutable()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'notification_template_versions_no_delete' USING ERRCODE='42501'; END IF;
  IF TG_OP = 'UPDATE' AND OLD.is_published = true THEN
    IF NEW.subject_template IS DISTINCT FROM OLD.subject_template
       OR NEW.title_template <> OLD.title_template
       OR NEW.body_template <> OLD.body_template
       OR COALESCE(NEW.short_body_template,'') <> COALESCE(OLD.short_body_template,'')
       OR COALESCE(NEW.action_label_template,'') <> COALESCE(OLD.action_label_template,'')
       OR COALESCE(NEW.action_url_template,'') <> COALESCE(OLD.action_url_template,'')
       OR NEW.variable_schema_json::text <> OLD.variable_schema_json::text
       OR NEW.template_hash <> OLD.template_hash
       OR NEW.locale <> OLD.locale
       OR NEW.version_number <> OLD.version_number
    THEN RAISE EXCEPTION 'notification_template_version_is_immutable_once_published' USING ERRCODE='42501'; END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER ntv_immutable_bud BEFORE UPDATE OR DELETE ON public.notification_template_versions
  FOR EACH ROW EXECUTE FUNCTION public.notification_template_versions_enforce_immutable();

-- ==================== notifications ====================
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE RESTRICT,
  facility_id uuid REFERENCES public.facilities(id) ON DELETE RESTRICT,
  department_id uuid REFERENCES public.departments(id) ON DELETE RESTRICT,
  notification_type_id uuid NOT NULL REFERENCES public.notification_types(id) ON DELETE RESTRICT,
  notification_name text NOT NULL,
  notification_version integer NOT NULL,
  notification_key text NOT NULL,
  category public.notification_category NOT NULL,
  severity public.notification_severity NOT NULL,
  priority public.notification_priority NOT NULL,
  source_type public.notification_source_type NOT NULL DEFAULT 'APP_COMMAND',
  source_id uuid, source_event_id uuid, source_job_id uuid, source_schedule_id uuid,
  aggregate_type text, aggregate_id uuid, aggregate_version bigint,
  subject_type text, subject_id uuid,
  correlation_id uuid, causation_id uuid, request_id text, trace_id text,
  template_version_id uuid REFERENCES public.notification_template_versions(id) ON DELETE RESTRICT,
  template_hash text, locale text NOT NULL DEFAULT 'vi',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  payload_hash text NOT NULL, notification_hash text NOT NULL,
  rendered_title text, rendered_body text, rendered_short_body text,
  rendered_action_label text, rendered_action_url text,
  status public.notification_status NOT NULL DEFAULT 'ACTIVE',
  occurred_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz, cancelled_at timestamptz,
  created_by_user_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  created_by_auth_user_id uuid,
  authorization_model_version integer NOT NULL DEFAULT 1,
  audit_model_version integer NOT NULL DEFAULT 1,
  outbox_model_version integer NOT NULL DEFAULT 1,
  job_model_version integer NOT NULL DEFAULT 1,
  notification_model_version integer NOT NULL DEFAULT 1,
  idempotency_key text, deduplication_key text,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT notifications_payload_size CHECK (pg_column_size(payload) <= 65536),
  CONSTRAINT notifications_metadata_size CHECK (pg_column_size(metadata) <= 16384),
  CONSTRAINT notifications_title_size CHECK (rendered_title IS NULL OR char_length(rendered_title) <= 500),
  CONSTRAINT notifications_short_size CHECK (rendered_short_body IS NULL OR char_length(rendered_short_body) <= 1000),
  CONSTRAINT notifications_body_size CHECK (rendered_body IS NULL OR char_length(rendered_body) <= 8000),
  CONSTRAINT notifications_action_label_size CHECK (rendered_action_label IS NULL OR char_length(rendered_action_label) <= 200),
  CONSTRAINT notifications_action_url_size CHECK (rendered_action_url IS NULL OR char_length(rendered_action_url) <= 2000)
);
CREATE UNIQUE INDEX notifications_idem_key
  ON public.notifications (tenant_id, notification_key, idempotency_key)
  WHERE idempotency_key IS NOT NULL;
CREATE UNIQUE INDEX notifications_source_event_key
  ON public.notifications (source_event_id, notification_key)
  WHERE source_event_id IS NOT NULL;
CREATE INDEX notifications_by_tenant_created ON public.notifications (tenant_id, created_at DESC);
CREATE INDEX notifications_by_key_created ON public.notifications (tenant_id, notification_key, created_at DESC);
CREATE INDEX notifications_by_correlation ON public.notifications (correlation_id) WHERE correlation_id IS NOT NULL;
CREATE INDEX notifications_by_source_event ON public.notifications (source_event_id) WHERE source_event_id IS NOT NULL;
CREATE INDEX notifications_by_source_job ON public.notifications (source_job_id) WHERE source_job_id IS NOT NULL;

GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications FORCE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.notifications_enforce_immutable()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'notifications_no_delete' USING ERRCODE='42501'; END IF;
  IF TG_OP = 'UPDATE' THEN
    IF NEW.id <> OLD.id
      OR NEW.notification_type_id <> OLD.notification_type_id
      OR NEW.notification_key <> OLD.notification_key
      OR NEW.notification_name <> OLD.notification_name
      OR NEW.notification_version <> OLD.notification_version
      OR NEW.category <> OLD.category
      OR NEW.payload::text <> OLD.payload::text
      OR NEW.payload_hash <> OLD.payload_hash
      OR NEW.notification_hash <> OLD.notification_hash
      OR COALESCE(NEW.template_version_id::text,'') <> COALESCE(OLD.template_version_id::text,'')
      OR COALESCE(NEW.template_hash,'') <> COALESCE(OLD.template_hash,'')
      OR NEW.locale <> OLD.locale
      OR COALESCE(NEW.rendered_title,'') <> COALESCE(OLD.rendered_title,'')
      OR COALESCE(NEW.rendered_body,'') <> COALESCE(OLD.rendered_body,'')
      OR COALESCE(NEW.rendered_short_body,'') <> COALESCE(OLD.rendered_short_body,'')
      OR COALESCE(NEW.rendered_action_label,'') <> COALESCE(OLD.rendered_action_label,'')
      OR COALESCE(NEW.rendered_action_url,'') <> COALESCE(OLD.rendered_action_url,'')
      OR NEW.occurred_at <> OLD.occurred_at
      OR NEW.created_at <> OLD.created_at
      OR NEW.notification_model_version <> OLD.notification_model_version
    THEN RAISE EXCEPTION 'notification_envelope_is_immutable' USING ERRCODE='42501'; END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER notifications_immutable BEFORE UPDATE OR DELETE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.notifications_enforce_immutable();

-- ==================== notification_recipients ====================
CREATE TABLE public.notification_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE RESTRICT,
  recipient_type public.notification_recipient_type NOT NULL DEFAULT 'USER',
  recipient_user_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  recipient_role_code text, recipient_group_key text,
  resolved_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE RESTRICT,
  recipient_locale text NOT NULL DEFAULT 'vi',
  recipient_timezone text NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  in_app_eligible boolean NOT NULL DEFAULT true,
  email_eligible boolean NOT NULL DEFAULT false,
  sms_eligible boolean NOT NULL DEFAULT false,
  push_eligible boolean NOT NULL DEFAULT false,
  preference_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  policy_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  resolution_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  delivery_state text NOT NULL DEFAULT 'PENDING',
  is_read boolean NOT NULL DEFAULT false, read_at timestamptz,
  is_archived boolean NOT NULL DEFAULT false, archived_at timestamptz,
  is_deleted_for_user boolean NOT NULL DEFAULT false, deleted_for_user_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  row_version bigint NOT NULL DEFAULT 1,
  UNIQUE (notification_id, resolved_user_id),
  CONSTRAINT nrcp_pref_size CHECK (pg_column_size(preference_snapshot) <= 16384),
  CONSTRAINT nrcp_policy_size CHECK (pg_column_size(policy_snapshot) <= 16384)
);
CREATE INDEX nrcp_by_user_state ON public.notification_recipients (resolved_user_id, is_archived, is_read, created_at DESC);
CREATE INDEX nrcp_by_tenant_user ON public.notification_recipients (tenant_id, resolved_user_id, created_at DESC);
CREATE INDEX nrcp_unread_partial ON public.notification_recipients (resolved_user_id, created_at DESC)
  WHERE is_read = false AND is_archived = false AND is_deleted_for_user = false;
GRANT ALL ON public.notification_recipients TO service_role;
ALTER TABLE public.notification_recipients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_recipients FORCE ROW LEVEL SECURITY;
CREATE TRIGGER notification_recipients_touch BEFORE UPDATE ON public.notification_recipients
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== notification_deliveries ====================
CREATE TABLE public.notification_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  notification_recipient_id uuid NOT NULL REFERENCES public.notification_recipients(id) ON DELETE CASCADE,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE RESTRICT,
  channel public.notification_channel NOT NULL,
  status public.notification_delivery_status NOT NULL DEFAULT 'PENDING',
  provider_key text, destination_hash text, destination_hint text,
  scheduled_for timestamptz, available_at timestamptz NOT NULL DEFAULT now(),
  claimed_at timestamptz, lease_expires_at timestamptz,
  claimed_by_worker_id uuid REFERENCES public.background_workers(id) ON DELETE SET NULL,
  attempt_count integer NOT NULL DEFAULT 0, max_attempts integer NOT NULL DEFAULT 5,
  sent_at timestamptz, delivered_at timestamptz, failed_at timestamptz,
  suppressed_at timestamptz, cancelled_at timestamptz, expired_at timestamptz,
  last_error_code text, last_error_summary text,
  preference_decision jsonb NOT NULL DEFAULT '{}'::jsonb,
  policy_decision jsonb NOT NULL DEFAULT '{}'::jsonb,
  quiet_hour_decision jsonb NOT NULL DEFAULT '{}'::jsonb,
  digest_decision jsonb NOT NULL DEFAULT '{}'::jsonb,
  background_job_id uuid, idempotency_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  row_version bigint NOT NULL DEFAULT 1,
  UNIQUE (notification_recipient_id, channel),
  CONSTRAINT nd_err_summary_size CHECK (last_error_summary IS NULL OR char_length(last_error_summary) <= 500)
);
CREATE INDEX nd_by_status_available ON public.notification_deliveries (status, available_at, channel);
CREATE INDEX nd_by_tenant_status ON public.notification_deliveries (tenant_id, status, created_at DESC);
GRANT ALL ON public.notification_deliveries TO service_role;
ALTER TABLE public.notification_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_deliveries FORCE ROW LEVEL SECURITY;
CREATE TRIGGER notification_deliveries_touch BEFORE UPDATE ON public.notification_deliveries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== notification_delivery_attempts ====================
CREATE TABLE public.notification_delivery_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_delivery_id uuid NOT NULL REFERENCES public.notification_deliveries(id) ON DELETE RESTRICT,
  notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE RESTRICT,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE RESTRICT,
  channel public.notification_channel NOT NULL,
  attempt_number integer NOT NULL CHECK (attempt_number > 0),
  provider_key text,
  status public.notification_attempt_status NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz, duration_ms integer,
  provider_message_id_hash text, provider_response_code text,
  error_code text, error_summary text, retry_after interval,
  worker_id uuid REFERENCES public.background_workers(id) ON DELETE SET NULL,
  background_job_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (notification_delivery_id, attempt_number),
  CONSTRAINT nda_err_size CHECK (error_summary IS NULL OR char_length(error_summary) <= 500)
);
CREATE INDEX nda_by_delivery ON public.notification_delivery_attempts (notification_delivery_id, attempt_number);
GRANT ALL ON public.notification_delivery_attempts TO service_role;
ALTER TABLE public.notification_delivery_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_delivery_attempts FORCE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.notification_delivery_attempts_append_only()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP IN ('UPDATE','DELETE') THEN
    RAISE EXCEPTION 'notification_delivery_attempts_are_append_only' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER nda_append_only BEFORE UPDATE OR DELETE ON public.notification_delivery_attempts
  FOR EACH ROW EXECUTE FUNCTION public.notification_delivery_attempts_append_only();

-- ==================== notification_preferences ====================
CREATE TABLE public.notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  notification_category public.notification_category,
  notification_key text,
  in_app_enabled boolean NOT NULL DEFAULT true,
  email_enabled boolean NOT NULL DEFAULT false,
  sms_enabled boolean NOT NULL DEFAULT false,
  push_enabled boolean NOT NULL DEFAULT false,
  digest_mode public.notification_digest_mode NOT NULL DEFAULT 'IMMEDIATE',
  digest_time time, digest_day_of_week smallint CHECK (digest_day_of_week IS NULL OR digest_day_of_week BETWEEN 0 AND 6),
  quiet_hours_enabled boolean NOT NULL DEFAULT false,
  quiet_hours_start time, quiet_hours_end time,
  timezone_name text NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  allow_urgent_bypass boolean NOT NULL DEFAULT true,
  allow_mandatory_override boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT nprefs_scope CHECK (
    (notification_key IS NOT NULL AND notification_category IS NULL)
    OR (notification_key IS NULL AND notification_category IS NOT NULL)
    OR (notification_key IS NULL AND notification_category IS NULL)
  )
);
CREATE UNIQUE INDEX nprefs_uniq_key ON public.notification_preferences (tenant_id, user_id, notification_key)
  WHERE notification_key IS NOT NULL;
CREATE UNIQUE INDEX nprefs_uniq_category ON public.notification_preferences (tenant_id, user_id, notification_category)
  WHERE notification_category IS NOT NULL AND notification_key IS NULL;
CREATE UNIQUE INDEX nprefs_uniq_global ON public.notification_preferences (tenant_id, user_id)
  WHERE notification_category IS NULL AND notification_key IS NULL;
CREATE INDEX nprefs_lookup ON public.notification_preferences (tenant_id, user_id, notification_key, notification_category);
GRANT ALL ON public.notification_preferences TO service_role;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences FORCE ROW LEVEL SECURITY;
CREATE TRIGGER notification_preferences_touch BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== notification_tenant_policies ====================
CREATE TABLE public.notification_tenant_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  default_in_app_enabled boolean NOT NULL DEFAULT true,
  default_email_enabled boolean NOT NULL DEFAULT false,
  default_sms_enabled boolean NOT NULL DEFAULT false,
  default_push_enabled boolean NOT NULL DEFAULT false,
  mandatory_in_app_for_security boolean NOT NULL DEFAULT true,
  mandatory_in_app_for_system boolean NOT NULL DEFAULT true,
  allow_email boolean NOT NULL DEFAULT false,
  allow_sms boolean NOT NULL DEFAULT false,
  allow_push boolean NOT NULL DEFAULT false,
  default_timezone_name text NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  default_locale text NOT NULL DEFAULT 'vi',
  quiet_hours_default_enabled boolean NOT NULL DEFAULT false,
  quiet_hours_start time, quiet_hours_end time,
  urgent_bypass_quiet_hours boolean NOT NULL DEFAULT true,
  critical_bypass_quiet_hours boolean NOT NULL DEFAULT true,
  max_notifications_per_user_per_hour integer NOT NULL DEFAULT 60,
  max_external_deliveries_per_user_per_hour integer NOT NULL DEFAULT 10,
  digest_enabled boolean NOT NULL DEFAULT false,
  default_digest_mode public.notification_digest_mode NOT NULL DEFAULT 'IMMEDIATE',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  row_version bigint NOT NULL DEFAULT 1,
  UNIQUE (tenant_id)
);
GRANT ALL ON public.notification_tenant_policies TO service_role;
ALTER TABLE public.notification_tenant_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_tenant_policies FORCE ROW LEVEL SECURITY;
CREATE TRIGGER notification_tenant_policies_touch BEFORE UPDATE ON public.notification_tenant_policies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.notification_tenant_policy_bootstrap()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  INSERT INTO public.notification_tenant_policies (tenant_id) VALUES (NEW.id) ON CONFLICT (tenant_id) DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER tenants_bootstrap_notification_policy AFTER INSERT ON public.tenants
  FOR EACH ROW EXECUTE FUNCTION public.notification_tenant_policy_bootstrap();

INSERT INTO public.notification_tenant_policies (tenant_id)
SELECT id FROM public.tenants ON CONFLICT (tenant_id) DO NOTHING;

-- ==================== notification_suppressions ====================
CREATE TABLE public.notification_suppressions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid REFERENCES public.notifications(id) ON DELETE RESTRICT,
  notification_recipient_id uuid REFERENCES public.notification_recipients(id) ON DELETE RESTRICT,
  notification_delivery_id uuid REFERENCES public.notification_deliveries(id) ON DELETE RESTRICT,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE RESTRICT,
  suppression_type public.notification_suppression_type NOT NULL,
  reason_code text, reason_summary text, policy_source text,
  preference_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT nsupp_reason_size CHECK (reason_summary IS NULL OR char_length(reason_summary) <= 500)
);
CREATE INDEX nsupp_by_tenant_created ON public.notification_suppressions (tenant_id, created_at DESC);
GRANT ALL ON public.notification_suppressions TO service_role;
ALTER TABLE public.notification_suppressions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_suppressions FORCE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.notification_suppressions_append_only()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP IN ('UPDATE','DELETE') THEN
    RAISE EXCEPTION 'notification_suppressions_are_append_only' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER nsupp_append_only BEFORE UPDATE OR DELETE ON public.notification_suppressions
  FOR EACH ROW EXECUTE FUNCTION public.notification_suppressions_append_only();

-- ==================== notification_event_bindings ====================
CREATE TABLE public.notification_event_bindings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key text NOT NULL,
  notification_key text NOT NULL,
  binding_key text NOT NULL,
  recipient_strategy text NOT NULL DEFAULT 'TARGET_USER',
  template_locale_strategy text NOT NULL DEFAULT 'RECIPIENT_LOCALE',
  priority_override public.notification_priority,
  channel_override public.notification_channel,
  payload_mapping_version integer NOT NULL DEFAULT 1,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  row_version bigint NOT NULL DEFAULT 1,
  UNIQUE (event_key, notification_key, binding_key)
);
GRANT ALL ON public.notification_event_bindings TO service_role;
ALTER TABLE public.notification_event_bindings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_event_bindings FORCE ROW LEVEL SECURITY;
CREATE TRIGGER notification_event_bindings_touch BEFORE UPDATE ON public.notification_event_bindings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== TEMPLATE RENDERER ====================
CREATE OR REPLACE FUNCTION public.render_notification_template(
  p_template text, p_variables jsonb, p_variable_schema jsonb
) RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE
  v_out text; v_declared text[]; v_used text[]; v_missing text[]; v_unknown text[];
  v_var text; v_val text;
BEGIN
  IF p_template IS NULL THEN RETURN NULL; END IF;
  v_out := p_template;
  IF p_variable_schema IS NULL OR jsonb_typeof(p_variable_schema) <> 'object' THEN
    v_declared := ARRAY[]::text[];
  ELSE
    SELECT array_agg(k) INTO v_declared FROM jsonb_object_keys(p_variable_schema) k;
    v_declared := COALESCE(v_declared, ARRAY[]::text[]);
  END IF;
  SELECT array_agg(DISTINCT (regexp_matches[1])) INTO v_used
    FROM regexp_matches(p_template, '\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}', 'g');
  v_used := COALESCE(v_used, ARRAY[]::text[]);
  SELECT array_agg(u) INTO v_unknown FROM unnest(v_used) u WHERE NOT (u = ANY(v_declared));
  IF v_unknown IS NOT NULL AND array_length(v_unknown,1) > 0 THEN
    RAISE EXCEPTION 'notification_template_unknown_variables: %', array_to_string(v_unknown, ',') USING ERRCODE='22000';
  END IF;
  IF p_variables IS NULL THEN p_variables := '{}'::jsonb; END IF;
  SELECT array_agg(d) INTO v_missing FROM unnest(v_declared) d
    WHERE d = ANY(v_used) AND NOT (p_variables ? d);
  IF v_missing IS NOT NULL AND array_length(v_missing,1) > 0 THEN
    RAISE EXCEPTION 'notification_template_missing_variables: %', array_to_string(v_missing, ',') USING ERRCODE='22000';
  END IF;
  FOREACH v_var IN ARRAY v_used LOOP
    IF jsonb_typeof(p_variables->v_var) IN ('object','array') THEN
      RAISE EXCEPTION 'notification_template_non_scalar_variable: %', v_var USING ERRCODE='22000';
    END IF;
    v_val := COALESCE(p_variables->>v_var, '');
    v_val := regexp_replace(v_val, '[\x00-\x08\x0B\x0C\x0E-\x1F]', '', 'g');
    v_out := regexp_replace(v_out, '\{\{\s*' || v_var || '\s*\}\}', regexp_replace(v_val, '\\', '\\\\', 'g'), 'g');
  END LOOP;
  RETURN v_out;
END; $$;

-- ==================== SEED PERMISSIONS (17) ====================
-- permissions schema: code, module, resource, action, description, risk_level, is_system, status
INSERT INTO public.permissions (code, module, resource, action, description, risk_level, is_system, status) VALUES
  ('notification.inbox.read',           'notification','inbox',     'read',   'View own notification inbox.',                    'LOW','true','ACTIVE'),
  ('notification.inbox.manage',         'notification','inbox',     'manage', 'Mark read/archive on own inbox.',                 'LOW','true','ACTIVE'),
  ('notification.preference.read',      'notification','preference','read',   'View own notification preferences.',              'LOW','true','ACTIVE'),
  ('notification.preference.manage',    'notification','preference','manage', 'Update own notification preferences.',            'LOW','true','ACTIVE'),
  ('notification.policy.read',          'notification','policy',    'read',   'View tenant notification policy.',                'LOW','true','ACTIVE'),
  ('notification.policy.manage',        'notification','policy',    'manage', 'Update tenant notification policy.',              'MEDIUM','true','ACTIVE'),
  ('notification.type.read',            'notification','type',      'read',   'View notification type registry.',                'LOW','true','ACTIVE'),
  ('notification.type.manage',          'notification','type',      'manage', 'Create/activate notification types.',             'HIGH','true','ACTIVE'),
  ('notification.template.read',        'notification','template',  'read',   'View notification templates.',                    'LOW','true','ACTIVE'),
  ('notification.template.manage',      'notification','template',  'manage', 'Publish/retire template versions.',                'HIGH','true','ACTIVE'),
  ('notification.delivery.read',        'notification','delivery',  'read',   'View delivery metadata.',                         'MEDIUM','true','ACTIVE'),
  ('notification.delivery.payload.read','notification','delivery',  'payload.read','View delivery payload; privileged.',        'HIGH','true','ACTIVE'),
  ('notification.delivery.execute',     'notification','delivery',  'execute','Run delivery lifecycle RPCs.',                    'HIGH','true','ACTIVE'),
  ('notification.delivery.retry',       'notification','delivery',  'retry',  'Manually retry a failed delivery.',               'MEDIUM','true','ACTIVE'),
  ('notification.delivery.cancel',      'notification','delivery',  'cancel', 'Cancel a pending notification.',                  'MEDIUM','true','ACTIVE'),
  ('notification.suppression.read',     'notification','suppression','read',  'View suppression evidence.',                      'MEDIUM','true','ACTIVE'),
  ('notification.statistics.read',      'notification','statistics','read',   'View aggregate notification stats.',              'LOW','true','ACTIVE')
ON CONFLICT (code) DO NOTHING;

-- Map to roles.
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r JOIN public.permissions p ON p.code = ANY(ARRAY[
  'notification.inbox.read','notification.inbox.manage','notification.preference.read','notification.preference.manage',
  'notification.policy.read','notification.policy.manage','notification.type.read','notification.type.manage',
  'notification.template.read','notification.template.manage','notification.delivery.read','notification.delivery.payload.read',
  'notification.delivery.execute','notification.delivery.retry','notification.delivery.cancel',
  'notification.suppression.read','notification.statistics.read'
]) WHERE r.code = 'SYSTEM_ADMIN' AND r.is_system = true
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r JOIN public.permissions p ON p.code = ANY(ARRAY[
  'notification.inbox.read','notification.inbox.manage','notification.preference.read','notification.preference.manage',
  'notification.policy.read','notification.policy.manage','notification.type.read','notification.template.read',
  'notification.delivery.read','notification.delivery.cancel','notification.suppression.read','notification.statistics.read'
]) WHERE r.code = 'TENANT_ADMIN' AND r.is_system = true
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r JOIN public.permissions p ON p.code = ANY(ARRAY[
  'notification.inbox.read','notification.inbox.manage','notification.preference.read','notification.preference.manage',
  'notification.type.read','notification.template.read','notification.delivery.read','notification.suppression.read',
  'notification.statistics.read'
]) WHERE r.code = 'AUDITOR' AND r.is_system = true
ON CONFLICT DO NOTHING;

-- Baseline user-self permissions for every non-admin role.
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r
  JOIN public.permissions p ON p.code IN (
    'notification.inbox.read','notification.inbox.manage','notification.preference.read',
    'notification.preference.manage','notification.type.read')
 WHERE r.status = 'ACTIVE' AND r.code NOT IN ('SYSTEM_ADMIN','TENANT_ADMIN','AUDITOR')
ON CONFLICT DO NOTHING;

-- ==================== SEED notification_types ====================
INSERT INTO public.notification_types (
  notification_name, notification_version, category, description,
  default_severity, default_priority, default_channels, mandatory_channels,
  payload_schema_json, payload_classification, is_active, is_internal, is_mandatory,
  allows_user_opt_out, contains_sensitive_data
) VALUES
  ('security.role-assignment.granted', 1, 'SECURITY',
   'Notify the target user that a role has been granted.',
   'HIGH','HIGH', ARRAY['IN_APP']::public.notification_channel[], ARRAY['IN_APP']::public.notification_channel[],
   '{"assignmentId":"uuid","roleCode":"text","scopeType":"text","changedAt":"timestamptz"}'::jsonb,
   'INTERNAL', true, false, true, false, false),
  ('security.role-assignment.revoked', 1, 'SECURITY',
   'Notify the target user that a role has been revoked.',
   'HIGH','HIGH', ARRAY['IN_APP']::public.notification_channel[], ARRAY['IN_APP']::public.notification_channel[],
   '{"assignmentId":"uuid","roleCode":"text","scopeType":"text","changedAt":"timestamptz"}'::jsonb,
   'INTERNAL', true, false, true, false, false),
  ('security.role-assignment.suspended', 1, 'SECURITY',
   'Notify the target user that a role has been suspended.',
   'HIGH','HIGH', ARRAY['IN_APP']::public.notification_channel[], ARRAY['IN_APP']::public.notification_channel[],
   '{"assignmentId":"uuid","roleCode":"text","scopeType":"text","changedAt":"timestamptz"}'::jsonb,
   'INTERNAL', true, false, true, false, false),
  ('security.role-assignment.resumed', 1, 'SECURITY',
   'Notify the target user that a role has been resumed.',
   'INFO','NORMAL', ARRAY['IN_APP']::public.notification_channel[], ARRAY['IN_APP']::public.notification_channel[],
   '{"assignmentId":"uuid","roleCode":"text","scopeType":"text","changedAt":"timestamptz"}'::jsonb,
   'INTERNAL', true, false, true, false, false),
  ('platform.integration-failure.detected', 1, 'INTEGRATION',
   'Operational alert when integration event delivery permanently fails.',
   'CRITICAL','URGENT', ARRAY['IN_APP']::public.notification_channel[], ARRAY[]::public.notification_channel[],
   '{"eventId":"uuid","eventType":"text","reason":"text"}'::jsonb,
   'INTERNAL', false, true, false, false, false),
  ('platform.background-job.dead-lettered', 1, 'SYSTEM',
   'Operational alert when a background job is dead-lettered.',
   'HIGH','HIGH', ARRAY['IN_APP']::public.notification_channel[], ARRAY[]::public.notification_channel[],
   '{"jobId":"uuid","jobName":"text","reason":"text"}'::jsonb,
   'INTERNAL', false, true, false, false, false),
  ('platform.system-maintenance.scheduled', 1, 'MAINTENANCE',
   'Announcement that a maintenance window is scheduled.',
   'WARNING','NORMAL', ARRAY['IN_APP']::public.notification_channel[], ARRAY[]::public.notification_channel[],
   '{"windowStart":"timestamptz","windowEnd":"timestamptz","reason":"text"}'::jsonb,
   'PUBLIC', false, false, true, true, false)
ON CONFLICT (notification_name, notification_version) DO NOTHING;

UPDATE public.notification_types SET is_active = false
  WHERE notification_name IN (
    'platform.integration-failure.detected',
    'platform.background-job.dead-lettered',
    'platform.system-maintenance.scheduled'
  );

-- ==================== SEED templates for the 4 active types ====================
DO $seed$
DECLARE v_rec RECORD; v_template_id uuid;
  v_title_vi text; v_body_vi text; v_title_en text; v_body_en text;
  v_schema jsonb := '{"assignmentId":"","roleCode":"","scopeType":"","changedAt":""}'::jsonb;
BEGIN
  FOR v_rec IN
    SELECT id AS type_id, notification_name FROM public.notification_types
     WHERE notification_name IN (
       'security.role-assignment.granted','security.role-assignment.revoked',
       'security.role-assignment.suspended','security.role-assignment.resumed'
     )
  LOOP
    IF v_rec.notification_name = 'security.role-assignment.granted' THEN
      v_title_vi := 'Quyền truy cập đã được cấp';
      v_body_vi  := 'Bạn đã được cấp vai trò {{roleCode}} trong phạm vi {{scopeType}}.';
      v_title_en := 'Access role granted';
      v_body_en  := 'You have been granted the {{roleCode}} role within {{scopeType}} scope.';
    ELSIF v_rec.notification_name = 'security.role-assignment.revoked' THEN
      v_title_vi := 'Quyền truy cập đã bị thu hồi';
      v_body_vi  := 'Vai trò {{roleCode}} của bạn trong phạm vi {{scopeType}} đã bị thu hồi.';
      v_title_en := 'Access role revoked';
      v_body_en  := 'Your {{roleCode}} role within {{scopeType}} scope has been revoked.';
    ELSIF v_rec.notification_name = 'security.role-assignment.suspended' THEN
      v_title_vi := 'Quyền truy cập đã bị tạm khóa';
      v_body_vi  := 'Vai trò {{roleCode}} của bạn trong phạm vi {{scopeType}} đang bị tạm khóa.';
      v_title_en := 'Access role suspended';
      v_body_en  := 'Your {{roleCode}} role within {{scopeType}} scope is suspended.';
    ELSE
      v_title_vi := 'Quyền truy cập đã được khôi phục';
      v_body_vi  := 'Vai trò {{roleCode}} của bạn trong phạm vi {{scopeType}} đã được khôi phục.';
      v_title_en := 'Access role resumed';
      v_body_en  := 'Your {{roleCode}} role within {{scopeType}} scope has been resumed.';
    END IF;

    INSERT INTO public.notification_templates (notification_type_id, template_key, channel, default_locale)
    VALUES (v_rec.type_id, 'default', 'IN_APP', 'vi')
    ON CONFLICT (notification_type_id, channel, template_key) DO NOTHING
    RETURNING id INTO v_template_id;
    IF v_template_id IS NULL THEN
      SELECT id INTO v_template_id FROM public.notification_templates
        WHERE notification_type_id = v_rec.type_id AND channel='IN_APP' AND template_key='default';
    END IF;

    INSERT INTO public.notification_template_versions (
      notification_template_id, version_number, locale, title_template, body_template,
      variable_schema_json, template_hash, content_classification, is_published, published_at
    ) VALUES (
      v_template_id, 1, 'vi', v_title_vi, v_body_vi, v_schema,
      encode(extensions.digest(v_title_vi || '||' || v_body_vi || '||vi', 'sha256'), 'hex'),
      'INTERNAL', true, now()
    ) ON CONFLICT DO NOTHING;

    INSERT INTO public.notification_template_versions (
      notification_template_id, version_number, locale, title_template, body_template,
      variable_schema_json, template_hash, content_classification, is_published, published_at
    ) VALUES (
      v_template_id, 1, 'en', v_title_en, v_body_en, v_schema,
      encode(extensions.digest(v_title_en || '||' || v_body_en || '||en', 'sha256'), 'hex'),
      'INTERNAL', true, now()
    ) ON CONFLICT DO NOTHING;
  END LOOP;
END; $seed$;

-- ==================== SEED event bindings (INACTIVE) ====================
INSERT INTO public.notification_event_bindings (
  event_key, notification_key, binding_key, recipient_strategy, template_locale_strategy, is_active
) VALUES
  ('rbac.role.granted.v1',   'security.role-assignment.granted.v1',   'default','TARGET_USER','RECIPIENT_LOCALE', false),
  ('rbac.role.revoked.v1',   'security.role-assignment.revoked.v1',   'default','TARGET_USER','RECIPIENT_LOCALE', false),
  ('rbac.role.suspended.v1', 'security.role-assignment.suspended.v1', 'default','TARGET_USER','RECIPIENT_LOCALE', false),
  ('rbac.role.resumed.v1',   'security.role-assignment.resumed.v1',   'default','TARGET_USER','RECIPIENT_LOCALE', false)
ON CONFLICT (event_key, notification_key, binding_key) DO NOTHING;

-- ==================== create_notification RPC ====================
CREATE OR REPLACE FUNCTION public.create_notification(
  p_notification_key text,
  p_recipient_user_id uuid,
  p_tenant_id uuid DEFAULT NULL,
  p_facility_id uuid DEFAULT NULL,
  p_department_id uuid DEFAULT NULL,
  p_payload jsonb DEFAULT '{}'::jsonb,
  p_metadata jsonb DEFAULT '{}'::jsonb,
  p_source_type public.notification_source_type DEFAULT 'APP_COMMAND',
  p_source_event_id uuid DEFAULT NULL,
  p_source_job_id uuid DEFAULT NULL,
  p_correlation_id uuid DEFAULT NULL,
  p_causation_id uuid DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL,
  p_deduplication_key text DEFAULT NULL,
  p_locale text DEFAULT NULL,
  p_action_url text DEFAULT NULL,
  p_channels_hint public.notification_channel[] DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_type public.notification_types%ROWTYPE;
  v_now timestamptz := now();
  v_notification_id uuid; v_existing_id uuid;
  v_recipient_profile public.user_profiles%ROWTYPE;
  v_policy public.notification_tenant_policies%ROWTYPE;
  v_channels public.notification_channel[]; v_locale text;
  v_template_id uuid; v_template_version public.notification_template_versions%ROWTYPE;
  v_title text; v_body text; v_short text; v_action_label text; v_action_url text;
  v_payload_r jsonb; v_metadata_r jsonb;
  v_payload_hash text; v_notification_hash text;
  v_recipient_id uuid;
  v_delivery_count int := 0; v_suppressed_count int := 0;
  v_ch public.notification_channel; v_channel_allowed boolean;
  v_severity public.notification_severity; v_priority public.notification_priority;
  v_actor_profile uuid;
  v_final_status public.notification_status := 'ACTIVE';
BEGIN
  SELECT * INTO v_type FROM public.notification_types WHERE notification_key = p_notification_key;
  IF NOT FOUND THEN RAISE EXCEPTION 'VALIDATION_ERROR: unknown_notification_key %', p_notification_key USING ERRCODE='22000'; END IF;
  IF v_type.is_active = false THEN RAISE EXCEPTION 'VALIDATION_ERROR: inactive_notification_type %', p_notification_key USING ERRCODE='22000'; END IF;

  SELECT * INTO v_recipient_profile FROM public.user_profiles WHERE id = p_recipient_user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: recipient_user' USING ERRCODE='P0002'; END IF;
  IF v_recipient_profile.status <> 'ACTIVE' THEN RAISE EXCEPTION 'VALIDATION_ERROR: recipient_inactive' USING ERRCODE='22000'; END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT id INTO v_existing_id FROM public.notifications
      WHERE tenant_id IS NOT DISTINCT FROM p_tenant_id
        AND notification_key = p_notification_key
        AND idempotency_key = p_idempotency_key
      LIMIT 1;
    IF v_existing_id IS NOT NULL THEN
      RETURN jsonb_build_object(
        'notificationId', v_existing_id, 'notificationKey', p_notification_key,
        'status', 'ACTIVE', 'recipientCount', 1, 'deliveryCount', 0, 'suppressedCount', 0,
        'correlationId', p_correlation_id, 'createdAt', v_now, 'idempotencyReplay', true
      );
    END IF;
  END IF;

  IF p_tenant_id IS NOT NULL THEN
    SELECT * INTO v_policy FROM public.notification_tenant_policies WHERE tenant_id = p_tenant_id;
  END IF;

  v_locale := COALESCE(NULLIF(trim(p_locale),''), v_policy.default_locale, 'vi');
  IF v_locale NOT IN ('vi','en') THEN v_locale := 'vi'; END IF;

  v_payload_r := public.redact_notification_json(COALESCE(p_payload,'{}'::jsonb));
  v_metadata_r := public.redact_notification_json(COALESCE(p_metadata,'{}'::jsonb));
  IF pg_column_size(v_payload_r) > 65536 THEN RAISE EXCEPTION 'VALIDATION_ERROR: payload_too_large' USING ERRCODE='22000'; END IF;
  IF pg_column_size(v_metadata_r) > 16384 THEN RAISE EXCEPTION 'VALIDATION_ERROR: metadata_too_large' USING ERRCODE='22000'; END IF;
  v_payload_hash := public.calculate_notification_payload_hash(v_payload_r);

  SELECT nt.id INTO v_template_id FROM public.notification_templates nt
   WHERE nt.notification_type_id = v_type.id AND nt.channel = 'IN_APP' AND nt.is_active = true LIMIT 1;
  IF v_template_id IS NULL THEN RAISE EXCEPTION 'VALIDATION_ERROR: template_missing_in_app' USING ERRCODE='22000'; END IF;

  SELECT * INTO v_template_version FROM public.notification_template_versions
    WHERE notification_template_id = v_template_id AND locale = v_locale AND is_published = true AND retired_at IS NULL
    ORDER BY version_number DESC LIMIT 1;
  IF NOT FOUND THEN
    SELECT * INTO v_template_version FROM public.notification_template_versions
      WHERE notification_template_id = v_template_id AND locale = 'vi' AND is_published = true AND retired_at IS NULL
      ORDER BY version_number DESC LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'VALIDATION_ERROR: template_version_missing' USING ERRCODE='22000'; END IF;
    v_locale := 'vi';
  END IF;

  v_title := public.render_notification_template(v_template_version.title_template, v_payload_r, v_template_version.variable_schema_json);
  v_body  := public.render_notification_template(v_template_version.body_template,  v_payload_r, v_template_version.variable_schema_json);
  v_short := public.render_notification_template(v_template_version.short_body_template, v_payload_r, v_template_version.variable_schema_json);
  v_action_label := public.render_notification_template(v_template_version.action_label_template, v_payload_r, v_template_version.variable_schema_json);
  v_action_url := COALESCE(p_action_url, public.render_notification_template(v_template_version.action_url_template, v_payload_r, v_template_version.variable_schema_json));
  IF NOT public.validate_notification_action_url(v_action_url) THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: invalid_action_url' USING ERRCODE='22000';
  END IF;

  v_channels := ARRAY(SELECT DISTINCT c FROM unnest(
    COALESCE(v_type.default_channels, ARRAY[]::public.notification_channel[])
    || COALESCE(v_type.mandatory_channels, ARRAY[]::public.notification_channel[])
    || COALESCE(p_channels_hint, ARRAY[]::public.notification_channel[])
  ) AS c);

  v_severity := v_type.default_severity;
  v_priority := v_type.default_priority;
  v_actor_profile := public.current_application_user_id();

  v_notification_id := gen_random_uuid();
  v_notification_hash := public.calculate_notification_hash(jsonb_build_object(
    'id', v_notification_id, 'tenantId', p_tenant_id,
    'facilityId', p_facility_id, 'departmentId', p_department_id,
    'notificationKey', p_notification_key, 'category', v_type.category::text,
    'severity', v_severity::text, 'priority', v_priority::text,
    'sourceType', p_source_type::text, 'sourceEventId', p_source_event_id, 'sourceJobId', p_source_job_id,
    'correlationId', p_correlation_id, 'causationId', p_causation_id,
    'templateVersionId', v_template_version.id, 'templateHash', v_template_version.template_hash,
    'locale', v_locale, 'payloadHash', v_payload_hash,
    'renderedTitle', v_title, 'renderedBody', v_body,
    'occurredAt', v_now, 'createdAt', v_now,
    'notificationModelVersion', 1,
    'idempotencyKey', p_idempotency_key, 'deduplicationKey', p_deduplication_key
  ));

  INSERT INTO public.notifications (
    id, tenant_id, facility_id, department_id, notification_type_id,
    notification_name, notification_version, notification_key, category, severity, priority,
    source_type, source_event_id, source_job_id, correlation_id, causation_id,
    template_version_id, template_hash, locale,
    payload, metadata, payload_hash, notification_hash,
    rendered_title, rendered_body, rendered_short_body, rendered_action_label, rendered_action_url,
    status, occurred_at, created_at, expires_at,
    created_by_user_id, created_by_auth_user_id,
    idempotency_key, deduplication_key
  ) VALUES (
    v_notification_id, p_tenant_id, p_facility_id, p_department_id, v_type.id,
    v_type.notification_name, v_type.notification_version, v_type.notification_key, v_type.category, v_severity, v_priority,
    p_source_type, p_source_event_id, p_source_job_id, p_correlation_id, p_causation_id,
    v_template_version.id, v_template_version.template_hash, v_locale,
    v_payload_r, v_metadata_r, v_payload_hash, v_notification_hash,
    v_title, v_body, v_short, v_action_label, v_action_url,
    'ACTIVE', v_now, v_now,
    CASE WHEN v_type.default_expiration_seconds IS NOT NULL
         THEN v_now + make_interval(secs => v_type.default_expiration_seconds) END,
    v_actor_profile, auth.uid(),
    p_idempotency_key, p_deduplication_key
  );

  INSERT INTO public.notification_recipients (
    notification_id, tenant_id, recipient_type, recipient_user_id, resolved_user_id,
    recipient_locale, recipient_timezone,
    in_app_eligible, email_eligible, sms_eligible, push_eligible,
    preference_snapshot, policy_snapshot, resolution_metadata
  ) VALUES (
    v_notification_id, p_tenant_id, 'USER', p_recipient_user_id, p_recipient_user_id,
    v_locale, COALESCE(v_policy.default_timezone_name, 'Asia/Ho_Chi_Minh'),
    true,
    COALESCE(v_policy.allow_email, false),
    COALESCE(v_policy.allow_sms, false),
    COALESCE(v_policy.allow_push, false),
    '{}'::jsonb, to_jsonb(v_policy), '{}'::jsonb
  ) RETURNING id INTO v_recipient_id;

  FOREACH v_ch IN ARRAY v_channels LOOP
    v_channel_allowed := CASE v_ch
      WHEN 'IN_APP' THEN true
      WHEN 'EMAIL' THEN COALESCE(v_policy.allow_email, false)
      WHEN 'SMS'   THEN COALESCE(v_policy.allow_sms, false)
      WHEN 'PUSH'  THEN COALESCE(v_policy.allow_push, false)
      ELSE false
    END;
    IF v_ch = 'IN_APP' THEN
      INSERT INTO public.notification_deliveries (
        notification_id, notification_recipient_id, tenant_id, channel,
        status, available_at, sent_at, delivered_at, attempt_count,
        preference_decision, policy_decision
      ) VALUES (
        v_notification_id, v_recipient_id, p_tenant_id, 'IN_APP',
        'DELIVERED', v_now, v_now, v_now, 1, '{}'::jsonb, to_jsonb(v_policy)
      );
      v_delivery_count := v_delivery_count + 1;
    ELSIF v_channel_allowed THEN
      INSERT INTO public.notification_deliveries (
        notification_id, notification_recipient_id, tenant_id, channel,
        status, available_at, preference_decision, policy_decision
      ) VALUES (
        v_notification_id, v_recipient_id, p_tenant_id, v_ch,
        'PENDING', v_now, '{}'::jsonb, to_jsonb(v_policy)
      );
      v_delivery_count := v_delivery_count + 1;
    ELSE
      INSERT INTO public.notification_suppressions (
        notification_id, notification_recipient_id, tenant_id,
        suppression_type, reason_code, reason_summary, policy_source, preference_snapshot
      ) VALUES (
        v_notification_id, v_recipient_id, p_tenant_id,
        'CHANNEL_UNAVAILABLE', 'channel_disabled_by_policy',
        'Channel ' || v_ch::text || ' disabled by tenant policy in Turn A.',
        'tenant_policy', to_jsonb(v_policy)
      );
      v_suppressed_count := v_suppressed_count + 1;
    END IF;
  END LOOP;

  IF v_delivery_count = 0 AND v_suppressed_count > 0 THEN
    v_final_status := 'SUPPRESSED';
    UPDATE public.notifications SET status = 'SUPPRESSED' WHERE id = v_notification_id;
  ELSIF v_suppressed_count = 0 THEN
    v_final_status := 'DELIVERED';
    UPDATE public.notifications SET status = 'DELIVERED' WHERE id = v_notification_id;
  ELSE
    v_final_status := 'PARTIALLY_DELIVERED';
    UPDATE public.notifications SET status = 'PARTIALLY_DELIVERED' WHERE id = v_notification_id;
  END IF;

  RETURN jsonb_build_object(
    'notificationId', v_notification_id, 'notificationKey', p_notification_key,
    'status', v_final_status::text, 'recipientCount', 1,
    'deliveryCount', v_delivery_count, 'suppressedCount', v_suppressed_count,
    'correlationId', p_correlation_id, 'createdAt', v_now
  );
END; $$;
REVOKE EXECUTE ON FUNCTION public.create_notification(text,uuid,uuid,uuid,uuid,jsonb,jsonb,public.notification_source_type,uuid,uuid,uuid,uuid,text,text,text,text,public.notification_channel[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_notification(text,uuid,uuid,uuid,uuid,jsonb,jsonb,public.notification_source_type,uuid,uuid,uuid,uuid,text,text,text,text,public.notification_channel[]) TO service_role;

-- ==================== cancel_notification ====================
CREATE OR REPLACE FUNCTION public.cancel_notification(p_notification_id uuid, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_row public.notifications%ROWTYPE; v_actor uuid;
BEGIN
  v_actor := public.current_application_user_id();
  IF v_actor IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  IF NOT public.has_permission('notification.delivery.cancel') THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: notification.delivery.cancel' USING ERRCODE='42501';
  END IF;
  IF p_reason IS NULL OR char_length(trim(p_reason)) < 3 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: reason_required' USING ERRCODE='22000';
  END IF;
  SELECT * INTO v_row FROM public.notifications WHERE id = p_notification_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: notification' USING ERRCODE='P0002'; END IF;
  IF v_row.status IN ('CANCELLED','EXPIRED','DELIVERED','SUPPRESSED') THEN
    RAISE EXCEPTION 'CONFLICT: terminal_state' USING ERRCODE='55000';
  END IF;
  UPDATE public.notifications SET status='CANCELLED', cancelled_at = now(), row_version = row_version + 1
    WHERE id = p_notification_id;
  UPDATE public.notification_deliveries
     SET status = 'CANCELLED', cancelled_at = now(), updated_at = now(), row_version = row_version + 1
   WHERE notification_id = p_notification_id
     AND status IN ('PENDING','SCHEDULED','CLAIMED','SENDING','RETRY');
  PERFORM public.append_audit_event(
    'NOTIFICATION_CANCELLED','SYSTEM','MEDIUM','notification.cancel','SUCCESS',
    v_row.tenant_id, v_row.facility_id, v_row.department_id, v_actor, 'USER',
    'notification', p_notification_id, 'notification', p_notification_id, v_row.notification_key,
    NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
    '{}'::jsonb, jsonb_build_object('status','CANCELLED'), p_reason, '{}'::jsonb
  );
END; $$;
REVOKE EXECUTE ON FUNCTION public.cancel_notification(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_notification(uuid,text) TO authenticated, service_role;

-- ==================== Inbox mutations ====================
CREATE OR REPLACE FUNCTION public.mark_notification_read(p_notification_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_actor uuid;
BEGIN
  v_actor := public.current_application_user_id();
  IF v_actor IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  UPDATE public.notification_recipients
     SET is_read = true, read_at = COALESCE(read_at, now()), row_version = row_version + 1
   WHERE notification_id = p_notification_id AND resolved_user_id = v_actor;
END; $$;
REVOKE EXECUTE ON FUNCTION public.mark_notification_read(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_notification_read(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.mark_notification_unread(p_notification_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_actor uuid;
BEGIN
  v_actor := public.current_application_user_id();
  IF v_actor IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  UPDATE public.notification_recipients
     SET is_read = false, read_at = NULL, row_version = row_version + 1
   WHERE notification_id = p_notification_id AND resolved_user_id = v_actor;
END; $$;
REVOKE EXECUTE ON FUNCTION public.mark_notification_unread(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_notification_unread(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.archive_notification(p_notification_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_actor uuid;
BEGIN
  v_actor := public.current_application_user_id();
  IF v_actor IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  UPDATE public.notification_recipients
     SET is_archived = true, archived_at = COALESCE(archived_at, now()), row_version = row_version + 1
   WHERE notification_id = p_notification_id AND resolved_user_id = v_actor;
END; $$;
REVOKE EXECUTE ON FUNCTION public.archive_notification(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.archive_notification(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.unarchive_notification(p_notification_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_actor uuid;
BEGIN
  v_actor := public.current_application_user_id();
  IF v_actor IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  UPDATE public.notification_recipients
     SET is_archived = false, archived_at = NULL, row_version = row_version + 1
   WHERE notification_id = p_notification_id AND resolved_user_id = v_actor;
END; $$;
REVOKE EXECUTE ON FUNCTION public.unarchive_notification(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.unarchive_notification(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.mark_all_notifications_read(p_tenant_id uuid DEFAULT NULL, p_before timestamptz DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_actor uuid; v_before timestamptz; v_count int;
BEGIN
  v_actor := public.current_application_user_id();
  IF v_actor IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  v_before := COALESCE(p_before, now());
  WITH upd AS (
    UPDATE public.notification_recipients
       SET is_read = true, read_at = COALESCE(read_at, now()), row_version = row_version + 1
     WHERE resolved_user_id = v_actor
       AND is_read = false AND is_archived = false AND is_deleted_for_user = false
       AND created_at <= v_before
       AND (p_tenant_id IS NULL OR tenant_id = p_tenant_id)
     RETURNING 1
  ) SELECT count(*)::int INTO v_count FROM upd;
  RETURN v_count;
END; $$;
REVOKE EXECUTE ON FUNCTION public.mark_all_notifications_read(uuid, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_all_notifications_read(uuid, timestamptz) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.archive_notifications_bulk(p_notification_ids uuid[])
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_actor uuid; v_count int;
BEGIN
  v_actor := public.current_application_user_id();
  IF v_actor IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  IF p_notification_ids IS NULL OR array_length(p_notification_ids,1) = 0 THEN RETURN 0; END IF;
  IF array_length(p_notification_ids,1) > 500 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: bulk_limit_exceeded' USING ERRCODE='22000';
  END IF;
  WITH upd AS (
    UPDATE public.notification_recipients
       SET is_archived = true, archived_at = COALESCE(archived_at, now()), row_version = row_version + 1
     WHERE resolved_user_id = v_actor AND notification_id = ANY(p_notification_ids)
     RETURNING 1
  ) SELECT count(*)::int INTO v_count FROM upd;
  RETURN v_count;
END; $$;
REVOKE EXECUTE ON FUNCTION public.archive_notifications_bulk(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.archive_notifications_bulk(uuid[]) TO authenticated, service_role;

-- ==================== Read RPCs ====================
CREATE OR REPLACE FUNCTION public.get_notification_unread_count(p_tenant_id uuid DEFAULT NULL)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(count(*)::int, 0) FROM public.notification_recipients r
   WHERE r.resolved_user_id = public.current_application_user_id()
     AND r.is_read = false AND r.is_archived = false AND r.is_deleted_for_user = false
     AND (p_tenant_id IS NULL OR r.tenant_id = p_tenant_id);
$$;
REVOKE EXECUTE ON FUNCTION public.get_notification_unread_count(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_notification_unread_count(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_notifications(
  p_tenant_id uuid DEFAULT NULL,
  p_category public.notification_category DEFAULT NULL,
  p_severity public.notification_severity DEFAULT NULL,
  p_priority public.notification_priority DEFAULT NULL,
  p_is_read boolean DEFAULT NULL,
  p_is_archived boolean DEFAULT false,
  p_status public.notification_status DEFAULT NULL,
  p_from timestamptz DEFAULT NULL,
  p_to timestamptz DEFAULT NULL,
  p_limit integer DEFAULT 25,
  p_offset integer DEFAULT 0
) RETURNS TABLE(
  notification_id uuid, tenant_id uuid, notification_key text, category public.notification_category,
  severity public.notification_severity, priority public.notification_priority, status public.notification_status,
  rendered_title text, rendered_short_body text, rendered_action_label text, rendered_action_url text,
  locale text, created_at timestamptz, expires_at timestamptz,
  is_read boolean, read_at timestamptz, is_archived boolean, archived_at timestamptz,
  correlation_id uuid
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT n.id, n.tenant_id, n.notification_key, n.category, n.severity, n.priority, n.status,
         n.rendered_title, n.rendered_short_body, n.rendered_action_label, n.rendered_action_url,
         n.locale, n.created_at, n.expires_at,
         r.is_read, r.read_at, r.is_archived, r.archived_at, n.correlation_id
    FROM public.notifications n
    JOIN public.notification_recipients r ON r.notification_id = n.id
   WHERE r.resolved_user_id = public.current_application_user_id()
     AND r.is_deleted_for_user = false
     AND (p_tenant_id  IS NULL OR n.tenant_id  = p_tenant_id)
     AND (p_category   IS NULL OR n.category   = p_category)
     AND (p_severity   IS NULL OR n.severity   = p_severity)
     AND (p_priority   IS NULL OR n.priority   = p_priority)
     AND (p_is_read    IS NULL OR r.is_read    = p_is_read)
     AND (p_is_archived IS NULL OR r.is_archived = p_is_archived)
     AND (p_status     IS NULL OR n.status     = p_status)
     AND (p_from       IS NULL OR n.created_at >= p_from)
     AND (p_to         IS NULL OR n.created_at <= p_to)
   ORDER BY n.created_at DESC, n.id DESC
   LIMIT LEAST(GREATEST(COALESCE(p_limit,25), 1), 100)
   OFFSET GREATEST(COALESCE(p_offset,0), 0);
$$;
REVOKE EXECUTE ON FUNCTION public.get_notifications(uuid, public.notification_category, public.notification_severity, public.notification_priority, boolean, boolean, public.notification_status, timestamptz, timestamptz, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_notifications(uuid, public.notification_category, public.notification_severity, public.notification_priority, boolean, boolean, public.notification_status, timestamptz, timestamptz, integer, integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_notification_by_id(p_id uuid)
RETURNS TABLE(
  notification_id uuid, tenant_id uuid, notification_key text, category public.notification_category,
  severity public.notification_severity, priority public.notification_priority, status public.notification_status,
  rendered_title text, rendered_body text, rendered_short_body text, rendered_action_label text, rendered_action_url text,
  locale text, created_at timestamptz, expires_at timestamptz,
  is_read boolean, is_archived boolean, correlation_id uuid
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT n.id, n.tenant_id, n.notification_key, n.category, n.severity, n.priority, n.status,
         n.rendered_title, n.rendered_body, n.rendered_short_body, n.rendered_action_label, n.rendered_action_url,
         n.locale, n.created_at, n.expires_at,
         r.is_read, r.is_archived, n.correlation_id
    FROM public.notifications n
    JOIN public.notification_recipients r ON r.notification_id = n.id
   WHERE n.id = p_id
     AND r.resolved_user_id = public.current_application_user_id()
     AND r.is_deleted_for_user = false;
$$;
REVOKE EXECUTE ON FUNCTION public.get_notification_by_id(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_notification_by_id(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_notification_type_registry()
RETURNS SETOF public.notification_types LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_permission('notification.type.read') THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: notification.type.read' USING ERRCODE='42501';
  END IF;
  RETURN QUERY SELECT * FROM public.notification_types ORDER BY category, notification_name, notification_version;
END; $$;
REVOKE EXECUTE ON FUNCTION public.get_notification_type_registry() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_notification_type_registry() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_notification_preferences()
RETURNS SETOF public.notification_preferences LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM public.notification_preferences WHERE user_id = public.current_application_user_id();
$$;
REVOKE EXECUTE ON FUNCTION public.get_notification_preferences() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_notification_preferences() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_notification_tenant_policy(p_tenant_id uuid)
RETURNS public.notification_tenant_policies LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_row public.notification_tenant_policies%ROWTYPE;
BEGIN
  IF NOT (public.has_permission('notification.policy.read')
          OR public.has_permission_in_tenant('notification.policy.read', p_tenant_id)) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: notification.policy.read' USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_row FROM public.notification_tenant_policies WHERE tenant_id = p_tenant_id;
  RETURN v_row;
END; $$;
REVOKE EXECUTE ON FUNCTION public.get_notification_tenant_policy(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_notification_tenant_policy(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_notification_statistics(p_tenant_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.has_permission('notification.statistics.read')
          OR (p_tenant_id IS NOT NULL AND public.has_permission_in_tenant('notification.statistics.read', p_tenant_id))) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: notification.statistics.read' USING ERRCODE='42501';
  END IF;
  RETURN (
    SELECT jsonb_build_object(
      'total', count(*),
      'byStatus', COALESCE((SELECT jsonb_object_agg(status::text, cnt) FROM (SELECT status, count(*) cnt FROM public.notifications WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id) GROUP BY status) s), '{}'::jsonb),
      'byCategory', COALESCE((SELECT jsonb_object_agg(category::text, cnt) FROM (SELECT category, count(*) cnt FROM public.notifications WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id) GROUP BY category) c), '{}'::jsonb),
      'bySeverity', COALESCE((SELECT jsonb_object_agg(severity::text, cnt) FROM (SELECT severity, count(*) cnt FROM public.notifications WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id) GROUP BY severity) v), '{}'::jsonb)
    ) FROM public.notifications WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id)
  );
END; $$;
REVOKE EXECUTE ON FUNCTION public.get_notification_statistics(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_notification_statistics(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_notification_delivery_summary(p_notification_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_row public.notifications%ROWTYPE;
BEGIN
  SELECT * INTO v_row FROM public.notifications WHERE id = p_notification_id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF NOT (public.has_permission('notification.delivery.read')
          OR (v_row.tenant_id IS NOT NULL AND public.has_permission_in_tenant('notification.delivery.read', v_row.tenant_id))) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: notification.delivery.read' USING ERRCODE='42501';
  END IF;
  RETURN (
    SELECT jsonb_build_object(
      'notificationId', p_notification_id,
      'byChannel', COALESCE(jsonb_object_agg(channel::text, jsonb_build_object('status', status::text, 'attemptCount', attempt_count)), '{}'::jsonb)
    ) FROM public.notification_deliveries WHERE notification_id = p_notification_id
  );
END; $$;
REVOKE EXECUTE ON FUNCTION public.get_notification_delivery_summary(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_notification_delivery_summary(uuid) TO authenticated, service_role;

-- ==================== Preferences & tenant policy management ====================
CREATE OR REPLACE FUNCTION public.upsert_notification_preference(
  p_tenant_id uuid,
  p_notification_key text,
  p_notification_category public.notification_category,
  p_in_app_enabled boolean,
  p_email_enabled boolean,
  p_sms_enabled boolean,
  p_push_enabled boolean,
  p_digest_mode public.notification_digest_mode DEFAULT 'IMMEDIATE',
  p_quiet_hours_enabled boolean DEFAULT false,
  p_quiet_hours_start time DEFAULT NULL,
  p_quiet_hours_end time DEFAULT NULL,
  p_timezone_name text DEFAULT 'Asia/Ho_Chi_Minh'
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_actor uuid; v_id uuid;
BEGIN
  v_actor := public.current_application_user_id();
  IF v_actor IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  IF NOT public.has_permission('notification.preference.manage') THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: notification.preference.manage' USING ERRCODE='42501';
  END IF;
  IF p_notification_key IS NOT NULL AND p_notification_category IS NOT NULL THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: preference_scope_conflict' USING ERRCODE='22000';
  END IF;

  IF p_notification_key IS NOT NULL THEN
    INSERT INTO public.notification_preferences (
      tenant_id, user_id, notification_key,
      in_app_enabled, email_enabled, sms_enabled, push_enabled,
      digest_mode, quiet_hours_enabled, quiet_hours_start, quiet_hours_end, timezone_name
    ) VALUES (
      p_tenant_id, v_actor, p_notification_key,
      p_in_app_enabled, p_email_enabled, p_sms_enabled, p_push_enabled,
      p_digest_mode, p_quiet_hours_enabled, p_quiet_hours_start, p_quiet_hours_end, p_timezone_name
    )
    ON CONFLICT (tenant_id, user_id, notification_key) WHERE notification_key IS NOT NULL
    DO UPDATE SET
      in_app_enabled = EXCLUDED.in_app_enabled, email_enabled = EXCLUDED.email_enabled,
      sms_enabled = EXCLUDED.sms_enabled, push_enabled = EXCLUDED.push_enabled,
      digest_mode = EXCLUDED.digest_mode, quiet_hours_enabled = EXCLUDED.quiet_hours_enabled,
      quiet_hours_start = EXCLUDED.quiet_hours_start, quiet_hours_end = EXCLUDED.quiet_hours_end,
      timezone_name = EXCLUDED.timezone_name, row_version = public.notification_preferences.row_version + 1
    RETURNING id INTO v_id;
  ELSIF p_notification_category IS NOT NULL THEN
    INSERT INTO public.notification_preferences (
      tenant_id, user_id, notification_category,
      in_app_enabled, email_enabled, sms_enabled, push_enabled,
      digest_mode, quiet_hours_enabled, quiet_hours_start, quiet_hours_end, timezone_name
    ) VALUES (
      p_tenant_id, v_actor, p_notification_category,
      p_in_app_enabled, p_email_enabled, p_sms_enabled, p_push_enabled,
      p_digest_mode, p_quiet_hours_enabled, p_quiet_hours_start, p_quiet_hours_end, p_timezone_name
    )
    ON CONFLICT (tenant_id, user_id, notification_category) WHERE notification_category IS NOT NULL AND notification_key IS NULL
    DO UPDATE SET
      in_app_enabled = EXCLUDED.in_app_enabled, email_enabled = EXCLUDED.email_enabled,
      sms_enabled = EXCLUDED.sms_enabled, push_enabled = EXCLUDED.push_enabled,
      digest_mode = EXCLUDED.digest_mode, quiet_hours_enabled = EXCLUDED.quiet_hours_enabled,
      quiet_hours_start = EXCLUDED.quiet_hours_start, quiet_hours_end = EXCLUDED.quiet_hours_end,
      timezone_name = EXCLUDED.timezone_name, row_version = public.notification_preferences.row_version + 1
    RETURNING id INTO v_id;
  ELSE
    INSERT INTO public.notification_preferences (
      tenant_id, user_id,
      in_app_enabled, email_enabled, sms_enabled, push_enabled,
      digest_mode, quiet_hours_enabled, quiet_hours_start, quiet_hours_end, timezone_name
    ) VALUES (
      p_tenant_id, v_actor,
      p_in_app_enabled, p_email_enabled, p_sms_enabled, p_push_enabled,
      p_digest_mode, p_quiet_hours_enabled, p_quiet_hours_start, p_quiet_hours_end, p_timezone_name
    )
    ON CONFLICT (tenant_id, user_id) WHERE notification_category IS NULL AND notification_key IS NULL
    DO UPDATE SET
      in_app_enabled = EXCLUDED.in_app_enabled, email_enabled = EXCLUDED.email_enabled,
      sms_enabled = EXCLUDED.sms_enabled, push_enabled = EXCLUDED.push_enabled,
      digest_mode = EXCLUDED.digest_mode, quiet_hours_enabled = EXCLUDED.quiet_hours_enabled,
      quiet_hours_start = EXCLUDED.quiet_hours_start, quiet_hours_end = EXCLUDED.quiet_hours_end,
      timezone_name = EXCLUDED.timezone_name, row_version = public.notification_preferences.row_version + 1
    RETURNING id INTO v_id;
  END IF;
  RETURN v_id;
END; $$;
REVOKE EXECUTE ON FUNCTION public.upsert_notification_preference(uuid,text,public.notification_category,boolean,boolean,boolean,boolean,public.notification_digest_mode,boolean,time,time,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.upsert_notification_preference(uuid,text,public.notification_category,boolean,boolean,boolean,boolean,public.notification_digest_mode,boolean,time,time,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.reset_notification_preference(p_preference_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_actor uuid;
BEGIN
  v_actor := public.current_application_user_id();
  IF v_actor IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  IF NOT public.has_permission('notification.preference.manage') THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: notification.preference.manage' USING ERRCODE='42501';
  END IF;
  DELETE FROM public.notification_preferences WHERE id = p_preference_id AND user_id = v_actor;
END; $$;
REVOKE EXECUTE ON FUNCTION public.reset_notification_preference(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reset_notification_preference(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.update_notification_tenant_policy(
  p_tenant_id uuid, p_expected_version bigint, p_patch jsonb
) RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_row public.notification_tenant_policies%ROWTYPE; v_actor uuid; v_new_ver bigint;
BEGIN
  v_actor := public.current_application_user_id();
  IF v_actor IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  IF NOT (public.has_permission('notification.policy.manage')
          OR public.has_permission_in_tenant('notification.policy.manage', p_tenant_id)) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: notification.policy.manage' USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_row FROM public.notification_tenant_policies WHERE tenant_id = p_tenant_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: policy' USING ERRCODE='P0002'; END IF;
  IF v_row.row_version <> p_expected_version THEN RAISE EXCEPTION 'STALE_VERSION' USING ERRCODE='40001'; END IF;
  UPDATE public.notification_tenant_policies SET
    default_in_app_enabled  = COALESCE((p_patch->>'defaultInAppEnabled')::boolean, default_in_app_enabled),
    default_email_enabled   = COALESCE((p_patch->>'defaultEmailEnabled')::boolean, default_email_enabled),
    default_sms_enabled     = COALESCE((p_patch->>'defaultSmsEnabled')::boolean, default_sms_enabled),
    default_push_enabled    = COALESCE((p_patch->>'defaultPushEnabled')::boolean, default_push_enabled),
    allow_email             = COALESCE((p_patch->>'allowEmail')::boolean, allow_email),
    allow_sms               = COALESCE((p_patch->>'allowSms')::boolean, allow_sms),
    allow_push              = COALESCE((p_patch->>'allowPush')::boolean, allow_push),
    default_timezone_name   = COALESCE(p_patch->>'defaultTimezoneName', default_timezone_name),
    default_locale          = COALESCE(p_patch->>'defaultLocale', default_locale),
    quiet_hours_default_enabled = COALESCE((p_patch->>'quietHoursDefaultEnabled')::boolean, quiet_hours_default_enabled),
    quiet_hours_start       = COALESCE((p_patch->>'quietHoursStart')::time, quiet_hours_start),
    quiet_hours_end         = COALESCE((p_patch->>'quietHoursEnd')::time, quiet_hours_end),
    urgent_bypass_quiet_hours   = COALESCE((p_patch->>'urgentBypassQuietHours')::boolean, urgent_bypass_quiet_hours),
    critical_bypass_quiet_hours = COALESCE((p_patch->>'criticalBypassQuietHours')::boolean, critical_bypass_quiet_hours),
    max_notifications_per_user_per_hour       = COALESCE((p_patch->>'maxNotificationsPerUserPerHour')::integer, max_notifications_per_user_per_hour),
    max_external_deliveries_per_user_per_hour = COALESCE((p_patch->>'maxExternalDeliveriesPerUserPerHour')::integer, max_external_deliveries_per_user_per_hour),
    digest_enabled          = COALESCE((p_patch->>'digestEnabled')::boolean, digest_enabled),
    row_version = row_version + 1
   WHERE tenant_id = p_tenant_id
   RETURNING row_version INTO v_new_ver;
  PERFORM public.append_audit_event(
    'NOTIFICATION_TENANT_POLICY_UPDATED','SECURITY','MEDIUM','notification.policy.update','SUCCESS',
    p_tenant_id, NULL, NULL, v_actor, 'USER',
    'notification_tenant_policy', v_row.id, 'tenant', p_tenant_id, NULL,
    NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
    to_jsonb(v_row), p_patch, NULL, '{}'::jsonb
  );
  RETURN v_new_ver;
END; $$;
REVOKE EXECUTE ON FUNCTION public.update_notification_tenant_policy(uuid, bigint, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_notification_tenant_policy(uuid, bigint, jsonb) TO authenticated, service_role;

-- ==================== Template lifecycle ====================
CREATE OR REPLACE FUNCTION public.publish_notification_template_version(p_template_version_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_actor uuid; v_row public.notification_template_versions%ROWTYPE;
BEGIN
  v_actor := public.current_application_user_id();
  IF v_actor IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  IF NOT public.has_permission('notification.template.manage') THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: notification.template.manage' USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_row FROM public.notification_template_versions WHERE id = p_template_version_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: template_version' USING ERRCODE='P0002'; END IF;
  IF v_row.is_published THEN RETURN; END IF;
  UPDATE public.notification_template_versions
     SET is_published = true, published_at = now() WHERE id = p_template_version_id;
  PERFORM public.append_audit_event(
    'NOTIFICATION_TEMPLATE_PUBLISHED','SECURITY','MEDIUM','notification.template.publish','SUCCESS',
    NULL, NULL, NULL, v_actor, 'USER',
    'notification_template_version', p_template_version_id, 'notification_template_version', p_template_version_id, NULL,
    NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
    '{}'::jsonb, jsonb_build_object('isPublished', true), NULL, '{}'::jsonb
  );
END; $$;
REVOKE EXECUTE ON FUNCTION public.publish_notification_template_version(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.publish_notification_template_version(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.retire_notification_template_version(p_template_version_id uuid, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_actor uuid;
BEGIN
  v_actor := public.current_application_user_id();
  IF v_actor IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE='28000'; END IF;
  IF NOT public.has_permission('notification.template.manage') THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: notification.template.manage' USING ERRCODE='42501';
  END IF;
  UPDATE public.notification_template_versions
     SET retired_at = now() WHERE id = p_template_version_id AND retired_at IS NULL;
  PERFORM public.append_audit_event(
    'NOTIFICATION_TEMPLATE_RETIRED','SECURITY','MEDIUM','notification.template.retire','SUCCESS',
    NULL, NULL, NULL, v_actor, 'USER',
    'notification_template_version', p_template_version_id, 'notification_template_version', p_template_version_id, NULL,
    NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,
    '{}'::jsonb, jsonb_build_object('retiredAt', now()), p_reason, '{}'::jsonb
  );
END; $$;
REVOKE EXECUTE ON FUNCTION public.retire_notification_template_version(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.retire_notification_template_version(uuid, text) TO authenticated, service_role;

-- Defensive revokes on primitive helpers.
REVOKE EXECUTE ON FUNCTION public.validate_notification_action_url(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_within_notification_quiet_hours(boolean, time, time, text, timestamptz) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.render_notification_template(text, jsonb, jsonb) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.redact_notification_json(jsonb) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.canonicalize_notification_json(jsonb) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.calculate_notification_payload_hash(jsonb) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.calculate_notification_hash(jsonb) FROM PUBLIC;

COMMIT;
