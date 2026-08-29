
DO $$
DECLARE
  tbl text;
  perm text;
  pairs text[][] := ARRAY[
    ['notification_types','notification.type.read'],
    ['notification_templates','notification.template.read'],
    ['notification_template_versions','notification.template.read'],
    ['notification_tenant_policies','notification.policy.read'],
    ['notifications','notification.delivery.read'],
    ['notification_deliveries','notification.delivery.read'],
    ['notification_delivery_attempts','notification.delivery.read'],
    ['notification_suppressions','notification.suppression.read'],
    ['notification_recipients','notification.delivery.read'],
    ['notification_preferences','notification.preference.read'],
    ['notification_event_bindings','notification.type.read']
  ];
  i int;
BEGIN
  FOR i IN 1..array_length(pairs,1) LOOP
    tbl := pairs[i][1];
    perm := pairs[i][2];
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', tbl||'_admin_read', tbl);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.has_permission(%L))', tbl||'_admin_read', tbl, perm);
  END LOOP;
END $$;
