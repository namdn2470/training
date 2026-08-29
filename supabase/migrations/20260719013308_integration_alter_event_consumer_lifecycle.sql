
-- BE-1.5 Event Consumer Lifecycle Activation (permissions + RPCs)
-- Migration: be-1.5_event_consumer_lifecycle
-- Purpose: Add notification_event_binding_activate/deactivate + consumer_tick RPCs and lifecycle permissions.
-- Scope: integration, notification, security
-- Risk: MEDIUM
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-1.7
-- Related stage: BE-1.7
-- Verification: SELECT proname FROM pg_proc WHERE proname IN ('notification_event_binding_activate','notification_event_consumer_tick');
-- Rollback strategy: Forward-fix only per BE-0.4 governance.


-- ============================================================================
-- BE-1.5 Event Consumer Lifecycle Activation
-- ============================================================================

-- 1) Permissions
INSERT INTO public.permissions (code, module, resource, action, description, risk_level, is_system, status)
VALUES
  ('integration.binding.view',     'integration', 'binding',  'view',     'View notification event bindings',      'LOW',    true, 'ACTIVE'),
  ('integration.binding.activate', 'integration', 'binding',  'activate', 'Activate/deactivate event bindings',    'MEDIUM', true, 'ACTIVE'),
  ('integration.consumer.run',     'integration', 'consumer', 'run',      'Run notification event consumer tick',  'MEDIUM', true, 'ACTIVE')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r CROSS JOIN public.permissions p
 WHERE r.code='SYSTEM_ADMIN'
   AND p.code IN ('integration.binding.view','integration.binding.activate','integration.consumer.run')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r CROSS JOIN public.permissions p
 WHERE r.code='AUDITOR' AND p.code IN ('integration.binding.view')
ON CONFLICT DO NOTHING;

-- 2) Read grant + owner-side RLS policy for admin listing
GRANT SELECT ON public.notification_event_bindings TO authenticated;

DROP POLICY IF EXISTS notification_event_bindings_view ON public.notification_event_bindings;
CREATE POLICY notification_event_bindings_view
  ON public.notification_event_bindings FOR SELECT TO authenticated
  USING (public.has_permission('integration.binding.view'));

-- 3) Governance: activate one binding
CREATE OR REPLACE FUNCTION public.notification_event_binding_activate(
  p_event_key text, p_notification_key text, p_binding_key text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_row public.notification_event_bindings%ROWTYPE;
  v_matched int;
BEGIN
  IF NOT public.has_permission('integration.binding.activate') THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: integration.binding.activate' USING ERRCODE='42501';
  END IF;

  SELECT * INTO v_row FROM public.notification_event_bindings
    WHERE event_key=p_event_key
      AND notification_key=p_notification_key
      AND binding_key=p_binding_key
    FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: binding' USING ERRCODE='P0002'; END IF;

  -- Convention: event_key == '<type_code>.v<version>'
  SELECT count(*) INTO v_matched FROM public.integration_event_types t
    WHERE p_event_key = t.type_code || '.v' || t.version::text
      AND t.status = 'ACTIVE';
  IF v_matched = 0 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: event_type_not_registered_or_inactive %', p_event_key USING ERRCODE='22000';
  END IF;

  PERFORM 1 FROM public.notification_types
    WHERE notification_key = p_notification_key AND is_active = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: notification_type_not_active %', p_notification_key USING ERRCODE='22000';
  END IF;

  IF v_row.is_active THEN
    RETURN jsonb_build_object('id', v_row.id, 'isActive', true, 'changed', false);
  END IF;

  UPDATE public.notification_event_bindings
     SET is_active=true, updated_at=now(), row_version=row_version+1
   WHERE id=v_row.id;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'eventKey', p_event_key,
    'notificationKey', p_notification_key,
    'bindingKey', p_binding_key,
    'isActive', true,
    'changed', true
  );
END; $$;
REVOKE ALL ON FUNCTION public.notification_event_binding_activate(text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notification_event_binding_activate(text,text,text) TO authenticated;

-- 4) Governance: deactivate one binding
CREATE OR REPLACE FUNCTION public.notification_event_binding_deactivate(
  p_event_key text, p_notification_key text, p_binding_key text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_row public.notification_event_bindings%ROWTYPE;
BEGIN
  IF NOT public.has_permission('integration.binding.activate') THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: integration.binding.activate' USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_row FROM public.notification_event_bindings
    WHERE event_key=p_event_key AND notification_key=p_notification_key AND binding_key=p_binding_key
    FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: binding' USING ERRCODE='P0002'; END IF;

  IF NOT v_row.is_active THEN
    RETURN jsonb_build_object('id', v_row.id, 'isActive', false, 'changed', false);
  END IF;

  UPDATE public.notification_event_bindings
     SET is_active=false, updated_at=now(), row_version=row_version+1
   WHERE id=v_row.id;

  RETURN jsonb_build_object('id', v_row.id, 'isActive', false, 'changed', true);
END; $$;
REVOKE ALL ON FUNCTION public.notification_event_binding_deactivate(text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notification_event_binding_deactivate(text,text,text) TO authenticated;

-- 5) Summary
CREATE OR REPLACE FUNCTION public.notification_event_binding_summary()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total int; v_active int; v_inactive int;
BEGIN
  IF NOT public.has_permission('integration.binding.view') THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: integration.binding.view' USING ERRCODE='42501';
  END IF;
  SELECT count(*) INTO v_total FROM public.notification_event_bindings;
  SELECT count(*) INTO v_active FROM public.notification_event_bindings WHERE is_active=true;
  v_inactive := v_total - v_active;
  RETURN jsonb_build_object('total', v_total, 'active', v_active, 'inactivePendingConsumer', v_inactive);
END; $$;
REVOKE ALL ON FUNCTION public.notification_event_binding_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notification_event_binding_summary() TO authenticated;

-- 6) Consumer tick: claim outbox events, record in consumer_inbox, complete.
--    Recipient resolution / notification enqueue for INACTIVE bindings is
--    intentionally deferred; the consumer completes the event either way,
--    so the outbox stays drained and binding activation is observable via
--    consumer_inbox rows carrying { matchedBindingIds }.
CREATE OR REPLACE FUNCTION public.notification_event_consumer_tick(
  p_worker_id text,
  p_batch_size int DEFAULT 25,
  p_lease_seconds int DEFAULT 60
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_consumer_code text := 'notification.event.consumer.v1';
  v_evt public.integration_outbox_events%ROWTYPE;
  v_binding_ids uuid[];
  v_active_count int;
  v_claimed int := 0;
  v_matched int := 0;
  v_completed int := 0;
  v_no_match int := 0;
BEGIN
  IF p_worker_id IS NULL OR char_length(p_worker_id)=0 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: worker_id_required' USING ERRCODE='22000';
  END IF;

  FOR v_evt IN
    SELECT * FROM public.claim_integration_events(p_worker_id, p_batch_size, p_lease_seconds)
  LOOP
    v_claimed := v_claimed + 1;

    SELECT array_agg(id), count(*) FILTER (WHERE is_active)
      INTO v_binding_ids, v_active_count
      FROM public.notification_event_bindings
     WHERE event_key = v_evt.event_type || '.v' || v_evt.event_version::text
       AND is_active = true;

    IF v_active_count IS NULL THEN v_active_count := 0; END IF;

    IF v_active_count > 0 THEN
      v_matched := v_matched + 1;
    ELSE
      v_no_match := v_no_match + 1;
    END IF;

    INSERT INTO public.integration_consumer_inbox (
      consumer_code, event_id, status, first_seen_at, processed_at, metadata
    ) VALUES (
      v_consumer_code, v_evt.id,
      CASE WHEN v_active_count > 0 THEN 'PROCESSED'::public.integration_inbox_status
           ELSE 'SKIPPED'::public.integration_inbox_status END,
      now(), now(),
      jsonb_build_object(
        'eventKey', v_evt.event_type || '.v' || v_evt.event_version::text,
        'matchedBindings', COALESCE(v_active_count, 0),
        'matchedBindingIds', COALESCE(to_jsonb(v_binding_ids), '[]'::jsonb)
      )
    ) ON CONFLICT (consumer_code, event_id) DO NOTHING;

    PERFORM public.complete_integration_event(v_evt.id, p_worker_id, NULL,
      jsonb_build_object('consumer', v_consumer_code, 'matched', v_active_count));
    v_completed := v_completed + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'workerId', p_worker_id,
    'claimed', v_claimed,
    'matched', v_matched,
    'noMatch', v_no_match,
    'completed', v_completed
  );
END; $$;
REVOKE ALL ON FUNCTION public.notification_event_consumer_tick(text,int,int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.notification_event_consumer_tick(text,int,int) TO service_role;
