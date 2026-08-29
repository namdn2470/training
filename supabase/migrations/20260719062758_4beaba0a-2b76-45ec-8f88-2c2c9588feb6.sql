
INSERT INTO public.permissions (code, module, resource, action, description, risk_level)
VALUES ('training.certificate.history.read','training','certificate','history.read','Read certificate history/audit trail','MEDIUM')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE p.code = 'training.certificate.history.read'
  AND r.code IN ('SYSTEM_ADMIN','TRAINING_MANAGER','AUDITOR')
ON CONFLICT DO NOTHING;

DROP POLICY IF EXISTS "tr_cert_hist_read" ON public.training_certificate_history;
CREATE POLICY "tr_cert_hist_read" ON public.training_certificate_history
  FOR SELECT TO authenticated
  USING (has_permission_in_tenant('training.certificate.history.read'::text, tenant_id));
