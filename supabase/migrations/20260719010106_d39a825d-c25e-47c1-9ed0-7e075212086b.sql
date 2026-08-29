-- ============================================================================
-- BE-1.7 Turn B4a — Notification Delivery Lifecycle RPCs (ADDITIVE)
-- Migration: notification_create_delivery_lifecycle_rpcs
-- Purpose: Add SECURITY DEFINER helpers that back the Turn B4 delivery worker
--   runtime (claim, start_attempt, complete_attempt, extend_lease, expire).
--   No tables created or altered; no data migrated.
-- Scope: platform    Risk: MEDIUM    Backward compatible: yes (additive)
-- Data migration: no
-- Requires downtime: no
-- Author: platform    Related stage: BE-1.7 Turn B4a — Delivery lifecycle RPCs
-- Verification: supabase/tests/sql/070_notification_platform.sql (extended in B4)
-- Rollback strategy: forward-fix migration only (DROP FUNCTION ... IF EXISTS).
-- ============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- notification_deliveries_claim
--   Leases a batch of eligible deliveries for one channel to a worker.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notification_deliveries_claim(
  p_channel        public.notification_channel,
  p_worker_id      uuid,
  p_lease_seconds  integer,
  p_batch_size     integer
)
RETURNS TABLE (
  delivery_id         uuid,
  notification_id     uuid,
  recipient_id        uuid,
  channel             public.notification_channel,
  attempt_number      integer,
  lease_expires_at    timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lease_seconds integer := GREATEST(COALESCE(p_lease_seconds, 60), 5);
  v_batch         integer := GREATEST(LEAST(COALESCE(p_batch_size, 10), 200), 1);
  v_now           timestamptz := now();
  v_lease_until   timestamptz := v_now + make_interval(secs => v_lease_seconds);
BEGIN
  IF p_channel IS NULL THEN
    RAISE EXCEPTION 'channel_required' USING ERRCODE = '22023';
  END IF;
  IF p_worker_id IS NULL THEN
    RAISE EXCEPTION 'worker_required' USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  WITH candidates AS (
    SELECT d.id
    FROM public.notification_deliveries d
    WHERE d.channel = p_channel
      AND d.status IN ('PENDING','SCHEDULED','RETRY')
      AND d.available_at <= v_now
      AND (d.lease_expires_at IS NULL OR d.lease_expires_at < v_now)
      AND d.attempt_count < d.max_attempts
    ORDER BY d.available_at ASC, d.created_at ASC
    FOR UPDATE SKIP LOCKED
    LIMIT v_batch
  ),
  claimed AS (
    UPDATE public.notification_deliveries d
       SET status                = 'CLAIMED',
           claimed_at            = v_now,
           lease_expires_at      = v_lease_until,
           claimed_by_worker_id  = p_worker_id,
           updated_at            = v_now,
           row_version           = d.row_version + 1
      FROM candidates c
     WHERE d.id = c.id
    RETURNING
      d.id                              AS delivery_id,
      d.notification_id,
      d.notification_recipient_id       AS recipient_id,
      d.channel,
      d.attempt_count + 1               AS attempt_number,
      d.lease_expires_at
  )
  SELECT * FROM claimed;
END;
$$;

REVOKE ALL ON FUNCTION public.notification_deliveries_claim(
  public.notification_channel, uuid, integer, integer
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notification_deliveries_claim(
  public.notification_channel, uuid, integer, integer
) TO service_role;

-- ---------------------------------------------------------------------------
-- notification_delivery_extend_lease
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notification_delivery_extend_lease(
  p_delivery_id uuid,
  p_worker_id   uuid,
  p_seconds     integer
)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_seconds integer := GREATEST(COALESCE(p_seconds, 60), 5);
  v_now     timestamptz := now();
  v_next    timestamptz := v_now + make_interval(secs => v_seconds);
  v_updated timestamptz;
BEGIN
  UPDATE public.notification_deliveries
     SET lease_expires_at = v_next,
         updated_at       = v_now,
         row_version      = row_version + 1
   WHERE id = p_delivery_id
     AND claimed_by_worker_id = p_worker_id
     AND status IN ('CLAIMED','SENDING')
     AND (lease_expires_at IS NULL OR lease_expires_at > v_now - interval '5 seconds')
  RETURNING lease_expires_at INTO v_updated;

  IF v_updated IS NULL THEN
    RAISE EXCEPTION 'lease_not_held' USING ERRCODE = '55000';
  END IF;
  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.notification_delivery_extend_lease(uuid, uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notification_delivery_extend_lease(uuid, uuid, integer) TO service_role;

-- ---------------------------------------------------------------------------
-- notification_delivery_start_attempt
--   Marks a claimed delivery as SENDING and bumps attempt_count.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notification_delivery_start_attempt(
  p_delivery_id    uuid,
  p_worker_id      uuid,
  p_attempt_number integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_row public.notification_deliveries%ROWTYPE;
BEGIN
  SELECT * INTO v_row FROM public.notification_deliveries WHERE id = p_delivery_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'delivery_not_found' USING ERRCODE = '22023';
  END IF;
  IF v_row.claimed_by_worker_id IS DISTINCT FROM p_worker_id THEN
    RAISE EXCEPTION 'lease_not_held' USING ERRCODE = '55000';
  END IF;
  IF v_row.status <> 'CLAIMED' THEN
    RAISE EXCEPTION 'delivery_not_claimed' USING ERRCODE = '55000';
  END IF;
  IF v_row.lease_expires_at IS NOT NULL AND v_row.lease_expires_at < v_now THEN
    RAISE EXCEPTION 'lease_expired' USING ERRCODE = '55000';
  END IF;
  IF p_attempt_number <> v_row.attempt_count + 1 THEN
    RAISE EXCEPTION 'attempt_number_mismatch' USING ERRCODE = '40001';
  END IF;

  UPDATE public.notification_deliveries
     SET status        = 'SENDING',
         attempt_count = p_attempt_number,
         updated_at    = v_now,
         row_version   = row_version + 1
   WHERE id = p_delivery_id;
END;
$$;

REVOKE ALL ON FUNCTION public.notification_delivery_start_attempt(uuid, uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notification_delivery_start_attempt(uuid, uuid, integer) TO service_role;

-- ---------------------------------------------------------------------------
-- notification_delivery_complete_attempt
--   Records a single attempt row and finalises the delivery state.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notification_delivery_complete_attempt(
  p_delivery_id            uuid,
  p_worker_id              uuid,
  p_attempt_number         integer,
  p_attempt_status         public.notification_attempt_status,
  p_provider_key           text,
  p_provider_message_id    text,
  p_provider_response_code text,
  p_error_code             text,
  p_error_summary          text,
  p_duration_ms            integer,
  p_next_status            public.notification_delivery_status,
  p_next_retry_at          timestamptz
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_row public.notification_deliveries%ROWTYPE;
  v_msg_hash text;
  v_err_summary text := left(COALESCE(p_error_summary, ''), 500);
BEGIN
  SELECT * INTO v_row FROM public.notification_deliveries WHERE id = p_delivery_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'delivery_not_found' USING ERRCODE = '22023';
  END IF;
  IF v_row.claimed_by_worker_id IS DISTINCT FROM p_worker_id THEN
    RAISE EXCEPTION 'lease_not_held' USING ERRCODE = '55000';
  END IF;
  IF v_row.status NOT IN ('CLAIMED','SENDING') THEN
    RAISE EXCEPTION 'delivery_not_active' USING ERRCODE = '55000';
  END IF;
  IF p_attempt_number <> v_row.attempt_count AND p_attempt_number <> v_row.attempt_count + 1 THEN
    RAISE EXCEPTION 'attempt_number_mismatch' USING ERRCODE = '40001';
  END IF;
  IF p_next_status NOT IN ('SENT','DELIVERED','RETRY','FAILED','SUPPRESSED','CANCELLED','EXPIRED') THEN
    RAISE EXCEPTION 'invalid_next_status' USING ERRCODE = '22023';
  END IF;

  IF p_provider_message_id IS NOT NULL AND length(p_provider_message_id) > 0 THEN
    v_msg_hash := encode(digest(p_provider_message_id, 'sha256'), 'hex');
  END IF;

  INSERT INTO public.notification_delivery_attempts (
    notification_delivery_id, notification_id, tenant_id, channel,
    attempt_number, provider_key, status,
    started_at, finished_at, duration_ms,
    provider_message_id_hash, provider_response_code,
    error_code, error_summary,
    worker_id
  ) VALUES (
    v_row.id, v_row.notification_id, v_row.tenant_id, v_row.channel,
    p_attempt_number, p_provider_key, p_attempt_status,
    v_now - make_interval(secs => GREATEST(COALESCE(p_duration_ms,0),0) / 1000.0),
    v_now, GREATEST(COALESCE(p_duration_ms,0), 0),
    v_msg_hash, p_provider_response_code,
    NULLIF(p_error_code,''), NULLIF(v_err_summary,''),
    p_worker_id
  );

  UPDATE public.notification_deliveries
     SET status               = p_next_status,
         attempt_count        = GREATEST(attempt_count, p_attempt_number),
         claimed_at           = CASE WHEN p_next_status = 'RETRY' THEN NULL ELSE claimed_at END,
         lease_expires_at     = CASE WHEN p_next_status = 'RETRY' THEN NULL ELSE lease_expires_at END,
         claimed_by_worker_id = CASE WHEN p_next_status = 'RETRY' THEN NULL ELSE claimed_by_worker_id END,
         available_at         = CASE WHEN p_next_status = 'RETRY'
                                     THEN COALESCE(p_next_retry_at, v_now + interval '1 minute')
                                     ELSE available_at END,
         sent_at       = CASE WHEN p_next_status IN ('SENT','DELIVERED') AND sent_at IS NULL THEN v_now ELSE sent_at END,
         delivered_at  = CASE WHEN p_next_status = 'DELIVERED' AND delivered_at IS NULL THEN v_now ELSE delivered_at END,
         failed_at     = CASE WHEN p_next_status = 'FAILED' AND failed_at IS NULL THEN v_now ELSE failed_at END,
         suppressed_at = CASE WHEN p_next_status = 'SUPPRESSED' AND suppressed_at IS NULL THEN v_now ELSE suppressed_at END,
         cancelled_at  = CASE WHEN p_next_status = 'CANCELLED' AND cancelled_at IS NULL THEN v_now ELSE cancelled_at END,
         expired_at    = CASE WHEN p_next_status = 'EXPIRED' AND expired_at IS NULL THEN v_now ELSE expired_at END,
         last_error_code    = COALESCE(NULLIF(p_error_code,''), last_error_code),
         last_error_summary = COALESCE(NULLIF(v_err_summary,''), last_error_summary),
         updated_at   = v_now,
         row_version  = row_version + 1
   WHERE id = p_delivery_id;
END;
$$;

REVOKE ALL ON FUNCTION public.notification_delivery_complete_attempt(
  uuid, uuid, integer, public.notification_attempt_status,
  text, text, text, text, text, integer,
  public.notification_delivery_status, timestamptz
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notification_delivery_complete_attempt(
  uuid, uuid, integer, public.notification_attempt_status,
  text, text, text, text, text, integer,
  public.notification_delivery_status, timestamptz
) TO service_role;

-- ---------------------------------------------------------------------------
-- notifications_expire_due
--   Marks notifications past expires_at as EXPIRED and cancels
--   their non-terminal deliveries. Returns counts.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notifications_expire_due(
  p_batch_size integer DEFAULT 500
)
RETURNS TABLE (
  notifications_expired integer,
  deliveries_expired    integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_batch integer := GREATEST(LEAST(COALESCE(p_batch_size, 500), 5000), 1);
  v_now   timestamptz := now();
  v_n_count integer := 0;
  v_d_count integer := 0;
  v_ids uuid[];
BEGIN
  WITH due AS (
    SELECT id
      FROM public.notifications
     WHERE status = 'ACTIVE'
       AND expires_at IS NOT NULL
       AND expires_at <= v_now
     ORDER BY expires_at ASC
     FOR UPDATE SKIP LOCKED
     LIMIT v_batch
  ),
  upd AS (
    UPDATE public.notifications n
       SET status = 'EXPIRED'
      FROM due
     WHERE n.id = due.id
    RETURNING n.id
  )
  SELECT array_agg(id) INTO v_ids FROM upd;

  v_n_count := COALESCE(array_length(v_ids, 1), 0);

  IF v_n_count > 0 THEN
    WITH upd_d AS (
      UPDATE public.notification_deliveries d
         SET status               = 'EXPIRED',
             expired_at           = v_now,
             claimed_at           = NULL,
             lease_expires_at     = NULL,
             claimed_by_worker_id = NULL,
             updated_at           = v_now,
             row_version          = d.row_version + 1
       WHERE d.notification_id = ANY (v_ids)
         AND d.status NOT IN ('SENT','DELIVERED','FAILED','SUPPRESSED','CANCELLED','EXPIRED')
      RETURNING d.id
    )
    SELECT COUNT(*)::int INTO v_d_count FROM upd_d;
  END IF;

  notifications_expired := v_n_count;
  deliveries_expired    := v_d_count;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.notifications_expire_due(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notifications_expire_due(integer) TO service_role;

COMMIT;
