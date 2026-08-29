
-- BE-1.5 Event Consumer Lifecycle — RPC bodies
-- Migration: be-1.5_event_consumer_lifecycle_functions
-- Purpose: Concrete plpgsql bodies for binding activate/deactivate and consumer_tick.
-- Scope: integration, notification
-- Risk: MEDIUM
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-1.7
-- Related stage: BE-1.7
-- Verification: SELECT prosecdef FROM pg_proc WHERE proname='notification_event_binding_activate';
-- Rollback strategy: Forward-fix only per BE-0.4 governance.


CREATE OR REPLACE FUNCTION public.notification_event_binding_activate(
  p_event_key text, p_notification_key text, p_binding_key text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_row public.notification_event_bindings%ROWTYPE; v_matched int;
BEGIN
  IF NOT (
    pg_has_role(current_user,'service_role','MEMBER')
    OR current_user = 'postgres'
    OR public.has_permission('integration.binding.activate')
  ) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: integration.binding.activate' USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_row FROM public.notification_event_bindings
    WHERE event_key=p_event_key AND notification_key=p_notification_key AND binding_key=p_binding_key
    FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: binding' USING ERRCODE='P0002'; END IF;
  SELECT count(*) INTO v_matched FROM public.integration_event_types t
    WHERE p_event_key = t.type_code || '.v' || t.version::text AND t.status = 'ACTIVE';
  IF v_matched = 0 THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: event_type_not_registered_or_inactive %', p_event_key USING ERRCODE='22000';
  END IF;
  PERFORM 1 FROM public.notification_types WHERE notification_key = p_notification_key AND is_active = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: notification_type_not_active %', p_notification_key USING ERRCODE='22000';
  END IF;
  IF v_row.is_active THEN
    RETURN jsonb_build_object('id', v_row.id, 'isActive', true, 'changed', false);
  END IF;
  UPDATE public.notification_event_bindings SET is_active=true, updated_at=now(), row_version=row_version+1 WHERE id=v_row.id;
  RETURN jsonb_build_object('id', v_row.id, 'eventKey', p_event_key,
    'notificationKey', p_notification_key, 'bindingKey', p_binding_key,
    'isActive', true, 'changed', true);
END; $$;

CREATE OR REPLACE FUNCTION public.notification_event_binding_deactivate(
  p_event_key text, p_notification_key text, p_binding_key text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_row public.notification_event_bindings%ROWTYPE;
BEGIN
  IF NOT (
    pg_has_role(current_user,'service_role','MEMBER')
    OR current_user = 'postgres'
    OR public.has_permission('integration.binding.activate')
  ) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: integration.binding.activate' USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_row FROM public.notification_event_bindings
    WHERE event_key=p_event_key AND notification_key=p_notification_key AND binding_key=p_binding_key
    FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND: binding' USING ERRCODE='P0002'; END IF;
  IF NOT v_row.is_active THEN
    RETURN jsonb_build_object('id', v_row.id, 'isActive', false, 'changed', false);
  END IF;
  UPDATE public.notification_event_bindings SET is_active=false, updated_at=now(), row_version=row_version+1 WHERE id=v_row.id;
  RETURN jsonb_build_object('id', v_row.id, 'isActive', false, 'changed', true);
END; $$;

GRANT EXECUTE ON FUNCTION public.notification_event_binding_activate(text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.notification_event_binding_deactivate(text,text,text) TO service_role;
