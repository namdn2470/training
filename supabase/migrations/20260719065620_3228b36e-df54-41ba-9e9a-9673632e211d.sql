
ALTER TABLE public.notification_templates
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE;
ALTER TABLE public.notification_template_versions
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE;

UPDATE public.notification_template_versions v
SET tenant_id = t.tenant_id
FROM public.notification_templates t
WHERE v.notification_template_id = t.id AND v.tenant_id IS DISTINCT FROM t.tenant_id;

CREATE INDEX IF NOT EXISTS idx_notification_templates_tenant ON public.notification_templates(tenant_id);
CREATE INDEX IF NOT EXISTS idx_notification_template_versions_tenant ON public.notification_template_versions(tenant_id);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='uq_notification_templates_scope_key') THEN
    CREATE UNIQUE INDEX uq_notification_templates_scope_key
      ON public.notification_templates (COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid), notification_type_id, channel, template_key);
  END IF;
END $$;

DROP POLICY IF EXISTS notification_templates_admin_write ON public.notification_templates;
CREATE POLICY notification_templates_admin_write ON public.notification_templates
  FOR ALL
  USING (CASE WHEN tenant_id IS NULL THEN public.has_permission('notification.template.manage') ELSE public.has_permission_in_tenant('notification.template.manage', tenant_id) END)
  WITH CHECK (CASE WHEN tenant_id IS NULL THEN public.has_permission('notification.template.manage') ELSE public.has_permission_in_tenant('notification.template.manage', tenant_id) END);

DROP POLICY IF EXISTS notification_template_versions_admin_write ON public.notification_template_versions;
CREATE POLICY notification_template_versions_admin_write ON public.notification_template_versions
  FOR ALL
  USING (CASE WHEN tenant_id IS NULL THEN public.has_permission('notification.template.manage') ELSE public.has_permission_in_tenant('notification.template.manage', tenant_id) END)
  WITH CHECK (CASE WHEN tenant_id IS NULL THEN public.has_permission('notification.template.manage') ELSE public.has_permission_in_tenant('notification.template.manage', tenant_id) END);

CREATE OR REPLACE FUNCTION public.notification_template_upsert(
  p_id uuid, p_tenant_id uuid, p_notification_type_id uuid, p_template_key text,
  p_channel notification_channel, p_default_locale text, p_is_active boolean
) RETURNS public.notification_templates
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_row public.notification_templates; v_ok boolean;
BEGIN
  IF p_tenant_id IS NULL THEN v_ok := public.has_permission('notification.template.manage');
  ELSE v_ok := public.has_permission_in_tenant('notification.template.manage', p_tenant_id); END IF;
  IF NOT v_ok THEN RAISE EXCEPTION 'permission_denied' USING ERRCODE = '42501'; END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.notification_templates (tenant_id, notification_type_id, template_key, channel, default_locale, is_active)
    VALUES (p_tenant_id, p_notification_type_id, COALESCE(NULLIF(p_template_key,''),'default'), p_channel, COALESCE(NULLIF(p_default_locale,''),'vi'), COALESCE(p_is_active,true))
    RETURNING * INTO v_row;
  ELSE
    UPDATE public.notification_templates
      SET notification_type_id = p_notification_type_id,
          template_key = COALESCE(NULLIF(p_template_key,''),'default'),
          channel = p_channel,
          default_locale = COALESCE(NULLIF(p_default_locale,''),'vi'),
          is_active = COALESCE(p_is_active, is_active),
          updated_at = now(),
          row_version = row_version + 1
      WHERE id = p_id RETURNING * INTO v_row;
    IF NOT FOUND THEN RAISE EXCEPTION 'template_not_found' USING ERRCODE = '42704'; END IF;
  END IF;
  RETURN v_row;
END; $$;

CREATE OR REPLACE FUNCTION public.notification_template_delete(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tenant uuid; v_ok boolean;
BEGIN
  SELECT tenant_id INTO v_tenant FROM public.notification_templates WHERE id = p_id;
  IF NOT FOUND THEN RETURN; END IF;
  IF v_tenant IS NULL THEN v_ok := public.has_permission('notification.template.manage');
  ELSE v_ok := public.has_permission_in_tenant('notification.template.manage', v_tenant); END IF;
  IF NOT v_ok THEN RAISE EXCEPTION 'permission_denied' USING ERRCODE = '42501'; END IF;
  DELETE FROM public.notification_templates WHERE id = p_id;
END; $$;

CREATE OR REPLACE FUNCTION public.notification_template_version_create(
  p_template_id uuid, p_locale text, p_subject text, p_title text, p_body text,
  p_short_body text, p_action_label text, p_action_url text,
  p_variable_schema jsonb, p_content_classification notification_classification, p_publish boolean
) RETURNS public.notification_template_versions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_tenant uuid; v_ok boolean; v_next int; v_hash text; v_row public.notification_template_versions; v_locale text;
BEGIN
  SELECT tenant_id INTO v_tenant FROM public.notification_templates WHERE id = p_template_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'template_not_found' USING ERRCODE = '42704'; END IF;
  IF v_tenant IS NULL THEN v_ok := public.has_permission('notification.template.manage');
  ELSE v_ok := public.has_permission_in_tenant('notification.template.manage', v_tenant); END IF;
  IF NOT v_ok THEN RAISE EXCEPTION 'permission_denied' USING ERRCODE = '42501'; END IF;

  v_locale := COALESCE(NULLIF(p_locale,''),'vi');
  SELECT COALESCE(MAX(version_number),0)+1 INTO v_next
    FROM public.notification_template_versions
    WHERE notification_template_id = p_template_id AND locale = v_locale;

  v_hash := encode(digest(
    COALESCE(p_subject,'') || '|' || COALESCE(p_title,'') || '|' || COALESCE(p_body,'') || '|' ||
    COALESCE(p_short_body,'') || '|' || COALESCE(p_action_label,'') || '|' || COALESCE(p_action_url,'') || '|' ||
    COALESCE(p_variable_schema::text,'{}'), 'sha256'), 'hex');

  INSERT INTO public.notification_template_versions (
    notification_template_id, tenant_id, version_number, locale,
    subject_template, title_template, body_template, short_body_template,
    action_label_template, action_url_template, variable_schema_json,
    template_hash, content_classification, is_published, published_at, created_by_user_id
  ) VALUES (
    p_template_id, v_tenant, v_next, v_locale,
    NULLIF(p_subject,''), COALESCE(NULLIF(p_title,''),''), COALESCE(NULLIF(p_body,''),''),
    NULLIF(p_short_body,''), NULLIF(p_action_label,''), NULLIF(p_action_url,''),
    COALESCE(p_variable_schema,'{}'::jsonb), v_hash,
    COALESCE(p_content_classification,'INTERNAL'::notification_classification),
    COALESCE(p_publish,false),
    CASE WHEN COALESCE(p_publish,false) THEN now() ELSE NULL END,
    auth.uid()
  ) RETURNING * INTO v_row;

  IF COALESCE(p_publish,false) THEN
    UPDATE public.notification_template_versions
      SET is_published = false, retired_at = COALESCE(retired_at, now())
      WHERE notification_template_id = p_template_id AND locale = v_locale AND id <> v_row.id AND is_published = true;
  END IF;
  RETURN v_row;
END; $$;

GRANT EXECUTE ON FUNCTION public.notification_template_upsert(uuid, uuid, uuid, text, notification_channel, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.notification_template_delete(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.notification_template_version_create(uuid, text, text, text, text, text, text, text, jsonb, notification_classification, boolean) TO authenticated;
