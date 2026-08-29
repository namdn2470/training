CREATE TABLE public.document_audit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  document_id UUID,
  action TEXT NOT NULL CHECK (action IN (
    'CREATE','UPDATE','DELETE',
    'VERSION_CREATE','VERSION_RESTORE',
    'SHARE_GRANT','SHARE_REVOKE','SHARE_UPDATE'
  )),
  actor_id UUID,
  actor_email TEXT,
  target_name TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_document_audit_logs_doc ON public.document_audit_logs(document_id, created_at DESC);
CREATE INDEX idx_document_audit_logs_tenant ON public.document_audit_logs(tenant_id, created_at DESC);

GRANT SELECT, INSERT ON public.document_audit_logs TO authenticated;
GRANT ALL ON public.document_audit_logs TO service_role;

ALTER TABLE public.document_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "document_audit_logs_read"
ON public.document_audit_logs FOR SELECT
TO authenticated
USING (
  actor_id = auth.uid()
  OR (
    document_id IS NOT NULL
    AND public.can_view_document(document_id, tenant_id)
  )
  OR public.has_permission('documents.read'::text)
);

CREATE POLICY "document_audit_logs_insert"
ON public.document_audit_logs FOR INSERT
TO authenticated
WITH CHECK (
  (actor_id IS NULL OR actor_id = auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = auth.uid()
      AND om.tenant_id = document_audit_logs.tenant_id
      AND om.status = 'ACTIVE'
  )
);
