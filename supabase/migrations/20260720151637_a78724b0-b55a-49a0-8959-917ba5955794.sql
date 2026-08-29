CREATE EXTENSION IF NOT EXISTS pg_cron;

INSERT INTO public.notification_types (
  notification_name, notification_version, category, description,
  default_severity, default_priority, default_channels, mandatory_channels,
  payload_schema_json, payload_classification,
  deduplication_window_seconds, default_expiration_seconds,
  is_active, is_internal, is_mandatory, allows_user_opt_out, supports_digest, contains_sensitive_data
) VALUES
  ('training.idp.due-soon', 1, 'TRAINING',
   'Nhắc nhở kế hoạch phát triển cá nhân sắp đến hạn',
   'WARNING', 'NORMAL', ARRAY['IN_APP']::public.notification_channel[], ARRAY[]::public.notification_channel[],
   '{"templateName":"text","dueDate":"text","daysLeft":"integer","assignmentId":"uuid"}'::jsonb,
   'INTERNAL', 86400, 1209600, true, false, false, true, true, false),
  ('training.idp.overdue', 1, 'TRAINING',
   'Cảnh báo kế hoạch phát triển cá nhân đã quá hạn',
   'HIGH', 'HIGH', ARRAY['IN_APP']::public.notification_channel[], ARRAY[]::public.notification_channel[],
   '{"templateName":"text","dueDate":"text","daysOverdue":"integer","assignmentId":"uuid"}'::jsonb,
   'INTERNAL', 86400, 2592000, true, false, false, true, true, false),
  ('training.idp.admin-summary', 1, 'TRAINING',
   'Tổng hợp trạng thái IDP cho quản trị viên',
   'INFO', 'NORMAL', ARRAY['IN_APP']::public.notification_channel[], ARRAY[]::public.notification_channel[],
   '{"overdueCount":"integer","dueSoonCount":"integer","tenantName":"text"}'::jsonb,
   'INTERNAL', 86400, 1209600, true, false, false, false, true, false)
ON CONFLICT (notification_name, notification_version) DO NOTHING;

DO $seed$
DECLARE v_rec RECORD; v_template_id uuid; v_title text; v_body text; v_action_url text; v_schema jsonb;
BEGIN
  FOR v_rec IN
    SELECT id AS type_id, notification_name FROM public.notification_types
     WHERE notification_name IN ('training.idp.due-soon','training.idp.overdue','training.idp.admin-summary')
  LOOP
    IF v_rec.notification_name = 'training.idp.due-soon' THEN
      v_title := 'IDP sắp đến hạn: {{templateName}}';
      v_body  := 'Kế hoạch phát triển cá nhân "{{templateName}}" của bạn còn {{daysLeft}} ngày (hạn: {{dueDate}}). Vui lòng hoàn thành các mục còn lại.';
      v_action_url := '/tai-khoan/idp';
      v_schema := '{"templateName":"","dueDate":"","daysLeft":0,"assignmentId":""}'::jsonb;
    ELSIF v_rec.notification_name = 'training.idp.overdue' THEN
      v_title := 'IDP đã quá hạn: {{templateName}}';
      v_body  := 'Kế hoạch "{{templateName}}" đã quá hạn {{daysOverdue}} ngày (hạn: {{dueDate}}). Vui lòng cập nhật tiến độ ngay.';
      v_action_url := '/tai-khoan/idp';
      v_schema := '{"templateName":"","dueDate":"","daysOverdue":0,"assignmentId":""}'::jsonb;
    ELSE
      v_title := 'Tổng hợp IDP: {{overdueCount}} quá hạn, {{dueSoonCount}} sắp đến hạn';
      v_body  := 'Đơn vị {{tenantName}} hiện có {{overdueCount}} kế hoạch IDP quá hạn và {{dueSoonCount}} kế hoạch sắp đến hạn trong 7 ngày tới.';
      v_action_url := '/quan-tri/idp';
      v_schema := '{"overdueCount":0,"dueSoonCount":0,"tenantName":""}'::jsonb;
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
      notification_template_id, version_number, locale,
      title_template, body_template, action_label_template, action_url_template,
      variable_schema_json, template_hash, content_classification, is_published, published_at
    ) VALUES (
      v_template_id, 1, 'vi', v_title, v_body, 'Xem chi tiết', v_action_url,
      v_schema,
      encode(extensions.digest(v_title || '||' || v_body || '||vi', 'sha256'), 'hex'),
      'INTERNAL', true, now()
    ) ON CONFLICT DO NOTHING;
  END LOOP;
END; $seed$;

CREATE OR REPLACE FUNCTION public.run_idp_reminders()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_today date := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  v_bucket text := to_char(v_today, 'YYYY-MM-DD');
  v_a RECORD; v_admin RECORD; v_tenant RECORD;
  v_due_soon int := 0; v_overdue int := 0; v_admin_sent int := 0;
BEGIN
  FOR v_a IN
    SELECT a.id, a.tenant_id, a.user_id, a.due_date, t.name AS tmpl_name,
           (a.due_date - v_today) AS days_left
      FROM public.idp_assignments a
      JOIN public.idp_templates t ON t.id = a.template_id
      JOIN public.user_profiles up ON up.id = a.user_id AND up.status = 'ACTIVE'
     WHERE a.status = 'IN_PROGRESS'
       AND a.due_date IS NOT NULL
       AND (a.due_date - v_today) BETWEEN 0 AND 7
  LOOP
    BEGIN
      PERFORM public.create_notification(
        p_notification_key := 'training.idp.due-soon.v1',
        p_recipient_user_id := v_a.user_id,
        p_tenant_id := v_a.tenant_id,
        p_payload := jsonb_build_object(
          'templateName', v_a.tmpl_name,
          'dueDate', to_char(v_a.due_date,'DD/MM/YYYY'),
          'daysLeft', v_a.days_left,
          'assignmentId', v_a.id
        ),
        p_idempotency_key := 'idp:'||v_a.id::text||':due-soon:'||v_bucket,
        p_source_type := 'SCHEDULE'
      );
      v_due_soon := v_due_soon + 1;
    EXCEPTION WHEN OTHERS THEN NULL; END;
  END LOOP;

  FOR v_a IN
    SELECT a.id, a.tenant_id, a.user_id, a.due_date, t.name AS tmpl_name,
           (v_today - a.due_date) AS days_overdue
      FROM public.idp_assignments a
      JOIN public.idp_templates t ON t.id = a.template_id
      JOIN public.user_profiles up ON up.id = a.user_id AND up.status = 'ACTIVE'
     WHERE a.status IN ('IN_PROGRESS','OVERDUE')
       AND a.due_date IS NOT NULL
       AND a.due_date < v_today
  LOOP
    BEGIN
      PERFORM public.create_notification(
        p_notification_key := 'training.idp.overdue.v1',
        p_recipient_user_id := v_a.user_id,
        p_tenant_id := v_a.tenant_id,
        p_payload := jsonb_build_object(
          'templateName', v_a.tmpl_name,
          'dueDate', to_char(v_a.due_date,'DD/MM/YYYY'),
          'daysOverdue', v_a.days_overdue,
          'assignmentId', v_a.id
        ),
        p_idempotency_key := 'idp:'||v_a.id::text||':overdue:'||v_bucket,
        p_source_type := 'SCHEDULE'
      );
      v_overdue := v_overdue + 1;
    EXCEPTION WHEN OTHERS THEN NULL; END;
  END LOOP;

  FOR v_tenant IN
    SELECT a.tenant_id,
           t.name AS tenant_name,
           COUNT(*) FILTER (WHERE a.status IN ('IN_PROGRESS','OVERDUE') AND a.due_date < v_today) AS overdue_count,
           COUNT(*) FILTER (WHERE a.status = 'IN_PROGRESS' AND (a.due_date - v_today) BETWEEN 0 AND 7) AS due_soon_count
      FROM public.idp_assignments a
      JOIN public.tenants t ON t.id = a.tenant_id
     WHERE a.due_date IS NOT NULL
     GROUP BY a.tenant_id, t.name
    HAVING COUNT(*) FILTER (WHERE a.status IN ('IN_PROGRESS','OVERDUE') AND a.due_date < v_today) > 0
        OR COUNT(*) FILTER (WHERE a.status = 'IN_PROGRESS' AND (a.due_date - v_today) BETWEEN 0 AND 7) > 0
  LOOP
    FOR v_admin IN
      SELECT DISTINCT ura.user_id
        FROM public.user_role_assignments ura
        JOIN public.roles r ON r.id = ura.role_id
        JOIN public.user_profiles up ON up.id = ura.user_id AND up.status = 'ACTIVE'
       WHERE ura.tenant_id = v_tenant.tenant_id
         AND ura.status = 'ACTIVE'
         AND r.code IN ('TENANT_ADMIN','TRAINING_MANAGER','SYSTEM_ADMIN')
    LOOP
      BEGIN
        PERFORM public.create_notification(
          p_notification_key := 'training.idp.admin-summary.v1',
          p_recipient_user_id := v_admin.user_id,
          p_tenant_id := v_tenant.tenant_id,
          p_payload := jsonb_build_object(
            'overdueCount', v_tenant.overdue_count,
            'dueSoonCount', v_tenant.due_soon_count,
            'tenantName', v_tenant.tenant_name
          ),
          p_idempotency_key := 'idp:admin:'||v_tenant.tenant_id::text||':'||v_bucket,
          p_source_type := 'SCHEDULE'
        );
        v_admin_sent := v_admin_sent + 1;
      EXCEPTION WHEN OTHERS THEN NULL; END;
    END LOOP;
  END LOOP;

  RETURN jsonb_build_object(
    'runDate', v_bucket,
    'dueSoonSent', v_due_soon,
    'overdueSent', v_overdue,
    'adminSummariesSent', v_admin_sent
  );
END; $$;

REVOKE EXECUTE ON FUNCTION public.run_idp_reminders() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.run_idp_reminders() TO service_role;

DO $cron$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'idp-reminders-daily') THEN
    PERFORM cron.unschedule('idp-reminders-daily');
  END IF;
END; $cron$;

SELECT cron.schedule('idp-reminders-daily', '0 1 * * *', $$SELECT public.run_idp_reminders();$$);