-- Migration: 20260719070944_operations_alter_admin_write_rpcs
-- Purpose: Admin write policies + management RPCs for notification types/tenant policies, audit retention/export, and integration outbox retry.
-- Scope: operations
-- Risk: LOW
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-1.7
-- Related stage: BE-1.7
-- Verification: SELECT proname FROM pg_proc WHERE proname IN ('notification_type_upsert','notification_tenant_policy_upsert','audit_retention_policy_upsert','audit_export_request_create','integration_outbox_retry');
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md


CREATE POLICY notification_types_admin_write_ins ON public.notification_types
  FOR INSERT TO authenticated WITH CHECK (public.has_permission('notification.type.manage'));
CREATE POLICY notification_types_admin_write_upd ON public.notification_types
  FOR UPDATE TO authenticated USING (public.has_permission('notification.type.manage')) WITH CHECK (public.has_permission('notification.type.manage'));
CREATE POLICY notification_types_admin_write_del ON public.notification_types
  FOR DELETE TO authenticated USING (public.has_permission('notification.type.manage'));

CREATE OR REPLACE FUNCTION public.notification_type_upsert(
  p_id uuid, p_notification_key text, p_notification_name text, p_category text, p_description text,
  p_default_severity notification_severity, p_default_priority notification_priority,
  p_default_channels notification_channel[], p_is_active boolean, p_allows_user_opt_out boolean, p_supports_digest boolean
) RETURNS public.notification_types LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_row public.notification_types;
BEGIN
  IF NOT public.has_permission('notification.type.manage') THEN RAISE EXCEPTION 'permission_denied' USING ERRCODE='42501'; END IF;
  IF p_id IS NULL THEN
    INSERT INTO public.notification_types(notification_key, notification_name, category, description,
      default_severity, default_priority, default_channels, is_active, allows_user_opt_out, supports_digest)
    VALUES (p_notification_key, p_notification_name, p_category, p_description,
      COALESCE(p_default_severity,'INFO'), COALESCE(p_default_priority,'NORMAL'),
      COALESCE(p_default_channels, ARRAY['IN_APP']::notification_channel[]),
      COALESCE(p_is_active,true), COALESCE(p_allows_user_opt_out,true), COALESCE(p_supports_digest,false))
    RETURNING * INTO v_row;
  ELSE
    UPDATE public.notification_types SET
      notification_key=p_notification_key, notification_name=p_notification_name, category=p_category, description=p_description,
      default_severity=COALESCE(p_default_severity,default_severity), default_priority=COALESCE(p_default_priority,default_priority),
      default_channels=COALESCE(p_default_channels,default_channels), is_active=COALESCE(p_is_active,is_active),
      allows_user_opt_out=COALESCE(p_allows_user_opt_out,allows_user_opt_out), supports_digest=COALESCE(p_supports_digest,supports_digest),
      updated_at=now(), row_version=row_version+1
    WHERE id=p_id RETURNING * INTO v_row;
    IF NOT FOUND THEN RAISE EXCEPTION 'notification_type_not_found' USING ERRCODE='42704'; END IF;
  END IF;
  RETURN v_row;
END; $$;

CREATE OR REPLACE FUNCTION public.notification_type_delete(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT public.has_permission('notification.type.manage') THEN RAISE EXCEPTION 'permission_denied' USING ERRCODE='42501'; END IF;
  DELETE FROM public.notification_types WHERE id=p_id;
END; $$;

GRANT EXECUTE ON FUNCTION public.notification_type_upsert(uuid,text,text,text,text,notification_severity,notification_priority,notification_channel[],boolean,boolean,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.notification_type_delete(uuid) TO authenticated;

CREATE POLICY ntp_admin_write_ins ON public.notification_tenant_policies
  FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('notification.policy.manage', tenant_id));
CREATE POLICY ntp_admin_write_upd ON public.notification_tenant_policies
  FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('notification.policy.manage', tenant_id))
  WITH CHECK (public.has_permission_in_tenant('notification.policy.manage', tenant_id));
CREATE POLICY ntp_admin_write_del ON public.notification_tenant_policies
  FOR DELETE TO authenticated USING (public.has_permission_in_tenant('notification.policy.manage', tenant_id));

CREATE OR REPLACE FUNCTION public.notification_tenant_policy_upsert(
  p_tenant_id uuid,
  p_default_in_app boolean, p_default_email boolean, p_default_sms boolean, p_default_push boolean,
  p_allow_email boolean, p_allow_sms boolean, p_allow_push boolean,
  p_default_locale text, p_default_timezone text,
  p_quiet_hours_enabled boolean, p_quiet_hours_start time, p_quiet_hours_end time,
  p_urgent_bypass boolean, p_critical_bypass boolean,
  p_max_per_user_per_hour integer, p_max_external_per_user_per_hour integer,
  p_digest_enabled boolean
) RETURNS public.notification_tenant_policies LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_row public.notification_tenant_policies;
BEGIN
  IF NOT public.has_permission_in_tenant('notification.policy.manage', p_tenant_id) THEN
    RAISE EXCEPTION 'permission_denied' USING ERRCODE='42501';
  END IF;
  INSERT INTO public.notification_tenant_policies AS n (
    tenant_id, default_in_app_enabled, default_email_enabled, default_sms_enabled, default_push_enabled,
    allow_email, allow_sms, allow_push, default_locale, default_timezone_name,
    quiet_hours_default_enabled, quiet_hours_start, quiet_hours_end,
    urgent_bypass_quiet_hours, critical_bypass_quiet_hours,
    max_notifications_per_user_per_hour, max_external_deliveries_per_user_per_hour, digest_enabled
  ) VALUES (
    p_tenant_id, COALESCE(p_default_in_app,true), COALESCE(p_default_email,true), COALESCE(p_default_sms,false), COALESCE(p_default_push,false),
    COALESCE(p_allow_email,true), COALESCE(p_allow_sms,false), COALESCE(p_allow_push,false),
    COALESCE(NULLIF(p_default_locale,''),'vi'), COALESCE(NULLIF(p_default_timezone,''),'Asia/Ho_Chi_Minh'),
    COALESCE(p_quiet_hours_enabled,false), COALESCE(p_quiet_hours_start,'22:00'::time), COALESCE(p_quiet_hours_end,'07:00'::time),
    COALESCE(p_urgent_bypass,true), COALESCE(p_critical_bypass,true),
    COALESCE(p_max_per_user_per_hour,50), COALESCE(p_max_external_per_user_per_hour,20), COALESCE(p_digest_enabled,false)
  ) ON CONFLICT (tenant_id) DO UPDATE SET
    default_in_app_enabled=EXCLUDED.default_in_app_enabled, default_email_enabled=EXCLUDED.default_email_enabled,
    default_sms_enabled=EXCLUDED.default_sms_enabled, default_push_enabled=EXCLUDED.default_push_enabled,
    allow_email=EXCLUDED.allow_email, allow_sms=EXCLUDED.allow_sms, allow_push=EXCLUDED.allow_push,
    default_locale=EXCLUDED.default_locale, default_timezone_name=EXCLUDED.default_timezone_name,
    quiet_hours_default_enabled=EXCLUDED.quiet_hours_default_enabled,
    quiet_hours_start=EXCLUDED.quiet_hours_start, quiet_hours_end=EXCLUDED.quiet_hours_end,
    urgent_bypass_quiet_hours=EXCLUDED.urgent_bypass_quiet_hours, critical_bypass_quiet_hours=EXCLUDED.critical_bypass_quiet_hours,
    max_notifications_per_user_per_hour=EXCLUDED.max_notifications_per_user_per_hour,
    max_external_deliveries_per_user_per_hour=EXCLUDED.max_external_deliveries_per_user_per_hour,
    digest_enabled=EXCLUDED.digest_enabled, updated_at=now(), row_version=n.row_version+1
  RETURNING * INTO v_row;
  RETURN v_row;
END; $$;
GRANT EXECUTE ON FUNCTION public.notification_tenant_policy_upsert(uuid,boolean,boolean,boolean,boolean,boolean,boolean,boolean,text,text,boolean,time,time,boolean,boolean,integer,integer,boolean) TO authenticated;

CREATE POLICY arp_admin_write_ins ON public.audit_retention_policies
  FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('audit.retention.read', tenant_id));
CREATE POLICY arp_admin_write_upd ON public.audit_retention_policies
  FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('audit.retention.read', tenant_id))
  WITH CHECK (public.has_permission_in_tenant('audit.retention.read', tenant_id));
CREATE POLICY arp_admin_write_del ON public.audit_retention_policies
  FOR DELETE TO authenticated USING (public.has_permission_in_tenant('audit.retention.read', tenant_id));

CREATE OR REPLACE FUNCTION public.audit_retention_policy_upsert(
  p_id uuid, p_tenant_id uuid, p_event_category audit_event_category,
  p_min_retention_days integer, p_legal_hold boolean, p_status audit_retention_status, p_description text
) RETURNS public.audit_retention_policies LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_row public.audit_retention_policies;
BEGIN
  IF NOT public.has_permission_in_tenant('audit.retention.read', p_tenant_id) THEN RAISE EXCEPTION 'permission_denied' USING ERRCODE='42501'; END IF;
  IF p_id IS NULL THEN
    INSERT INTO public.audit_retention_policies(tenant_id, event_category, min_retention_days, legal_hold, status, description)
    VALUES (p_tenant_id, p_event_category, COALESCE(p_min_retention_days,365), COALESCE(p_legal_hold,false), COALESCE(p_status,'ACTIVE'), p_description)
    RETURNING * INTO v_row;
  ELSE
    UPDATE public.audit_retention_policies SET
      event_category=p_event_category, min_retention_days=COALESCE(p_min_retention_days,min_retention_days),
      legal_hold=COALESCE(p_legal_hold,legal_hold), status=COALESCE(p_status,status),
      description=p_description, updated_at=now()
    WHERE id=p_id RETURNING * INTO v_row;
    IF NOT FOUND THEN RAISE EXCEPTION 'policy_not_found' USING ERRCODE='42704'; END IF;
  END IF;
  RETURN v_row;
END; $$;

CREATE OR REPLACE FUNCTION public.audit_retention_policy_delete(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_tenant uuid;
BEGIN
  SELECT tenant_id INTO v_tenant FROM public.audit_retention_policies WHERE id=p_id;
  IF v_tenant IS NULL THEN RETURN; END IF;
  IF NOT public.has_permission_in_tenant('audit.retention.read', v_tenant) THEN RAISE EXCEPTION 'permission_denied' USING ERRCODE='42501'; END IF;
  DELETE FROM public.audit_retention_policies WHERE id=p_id;
END; $$;

GRANT EXECUTE ON FUNCTION public.audit_retention_policy_upsert(uuid,uuid,audit_event_category,integer,boolean,audit_retention_status,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.audit_retention_policy_delete(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.audit_export_request_create(p_tenant_id uuid, p_reason text, p_filter jsonb)
RETURNS public.audit_export_requests LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_row public.audit_export_requests; v_actor uuid;
BEGIN
  IF NOT public.has_permission_in_tenant('audit.export.request', p_tenant_id) THEN RAISE EXCEPTION 'permission_denied' USING ERRCODE='42501'; END IF;
  SELECT id INTO v_actor FROM public.user_profiles WHERE auth_user_id=auth.uid() LIMIT 1;
  INSERT INTO public.audit_export_requests(tenant_id, requested_by, status, filter_json, reason)
  VALUES (p_tenant_id, v_actor, 'REQUESTED', COALESCE(p_filter,'{}'::jsonb), p_reason)
  RETURNING * INTO v_row;
  RETURN v_row;
END; $$;

CREATE OR REPLACE FUNCTION public.audit_export_request_resolve(p_id uuid, p_new_status audit_export_status, p_notes text)
RETURNS public.audit_export_requests LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_row public.audit_export_requests; v_actor uuid;
BEGIN
  SELECT * INTO v_row FROM public.audit_export_requests WHERE id=p_id;
  IF v_row.id IS NULL THEN RAISE EXCEPTION 'request_not_found' USING ERRCODE='42704'; END IF;
  IF NOT public.has_permission_in_tenant('audit.retention.read', v_row.tenant_id) THEN RAISE EXCEPTION 'permission_denied' USING ERRCODE='42501'; END IF;
  SELECT id INTO v_actor FROM public.user_profiles WHERE auth_user_id=auth.uid() LIMIT 1;
  UPDATE public.audit_export_requests SET status=p_new_status, resolved_at=now(), resolved_by=v_actor, notes=COALESCE(p_notes,notes)
  WHERE id=p_id RETURNING * INTO v_row;
  RETURN v_row;
END; $$;

GRANT EXECUTE ON FUNCTION public.audit_export_request_create(uuid,text,jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.audit_export_request_resolve(uuid,audit_export_status,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.integration_outbox_retry(p_event_id uuid)
RETURNS public.integration_outbox_events LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_row public.integration_outbox_events;
BEGIN
  SELECT * INTO v_row FROM public.integration_outbox_events WHERE id=p_event_id;
  IF v_row.id IS NULL THEN RAISE EXCEPTION 'event_not_found' USING ERRCODE='42704'; END IF;
  IF NOT public.has_permission_in_tenant('integration.deadletter.replay', v_row.tenant_id) THEN
    RAISE EXCEPTION 'permission_denied' USING ERRCODE='42501';
  END IF;
  UPDATE public.integration_outbox_events SET
    status='PENDING', attempts=0, available_at=now(),
    claimed_by=NULL, claimed_at=NULL, lease_expires_at=NULL,
    last_error_code=NULL, last_error_message=NULL,
    failed_at=NULL, dead_lettered_at=NULL, next_retry_at=NULL,
    updated_at=now(), row_version=row_version+1
  WHERE id=p_event_id RETURNING * INTO v_row;
  RETURN v_row;
END; $$;
GRANT EXECUTE ON FUNCTION public.integration_outbox_retry(uuid) TO authenticated;
