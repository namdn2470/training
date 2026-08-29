
-- Documents module
CREATE TABLE public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'other',
  file_type text NOT NULL,
  size_bytes bigint NOT NULL DEFAULT 0,
  storage_path text,
  current_version text NOT NULL DEFAULT '1.0',
  issued_date date,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT documents_name_nonblank CHECK (btrim(name) <> '')
);
CREATE INDEX documents_tenant_idx ON public.documents(tenant_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.documents TO authenticated;
GRANT ALL ON public.documents TO service_role;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY documents_read ON public.documents FOR SELECT TO authenticated
  USING (public.has_permission_in_tenant('documents.read', tenant_id));
CREATE POLICY documents_insert ON public.documents FOR INSERT TO authenticated
  WITH CHECK (public.has_permission_in_tenant('documents.manage', tenant_id));
CREATE POLICY documents_update ON public.documents FOR UPDATE TO authenticated
  USING (public.has_permission_in_tenant('documents.manage', tenant_id))
  WITH CHECK (public.has_permission_in_tenant('documents.manage', tenant_id));
CREATE POLICY documents_delete ON public.documents FOR DELETE TO authenticated
  USING (public.has_permission_in_tenant('documents.manage', tenant_id));

CREATE TRIGGER documents_updated_at BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Version history
CREATE TABLE public.document_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  version text NOT NULL,
  action text NOT NULL CHECK (action IN ('created','updated','versioned','restored')),
  note text,
  storage_path text,
  size_bytes bigint NOT NULL DEFAULT 0,
  file_type text NOT NULL,
  actor uuid,
  actor_email text,
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX document_versions_doc_idx ON public.document_versions(document_id, created_at DESC);

GRANT SELECT, INSERT ON public.document_versions TO authenticated;
GRANT ALL ON public.document_versions TO service_role;
ALTER TABLE public.document_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY document_versions_read ON public.document_versions FOR SELECT TO authenticated
  USING (public.has_permission_in_tenant('documents.read', tenant_id));
CREATE POLICY document_versions_insert ON public.document_versions FOR INSERT TO authenticated
  WITH CHECK (public.has_permission_in_tenant('documents.manage', tenant_id));

-- Permissions
INSERT INTO public.permissions (code, module, resource, action, description, risk_level) VALUES
  ('documents.read',   'documents', 'document', 'read',   'Read documents',    'LOW'),
  ('documents.manage', 'documents', 'document', 'manage', 'Manage documents',  'MEDIUM')
ON CONFLICT (code) DO NOTHING;

-- Role -> permissions
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r, public.permissions p
WHERE p.code IN ('documents.manage')
  AND r.code IN ('SYSTEM_ADMIN','TENANT_ADMIN','FACILITY_ADMIN','DEPARTMENT_MANAGER','TRAINING_MANAGER','REFERRAL_MANAGER')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r, public.permissions p
WHERE p.code = 'documents.read'
  AND r.code IN ('SYSTEM_ADMIN','TENANT_ADMIN','FACILITY_ADMIN','DEPARTMENT_MANAGER','TRAINING_MANAGER','TRAINING_COORDINATOR','INSTRUCTOR','LEARNER','REFERRAL_MANAGER','REPORT_VIEWER','AUDITOR')
ON CONFLICT DO NOTHING;

-- Storage policies for bucket 'documents' — path prefix must be tenant_id/
CREATE POLICY "documents_bucket_read" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'documents'
    AND public.has_permission_in_tenant(
      'documents.read',
      NULLIF((storage.foldername(name))[1], '')::uuid
    )
  );

CREATE POLICY "documents_bucket_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'documents'
    AND public.has_permission_in_tenant(
      'documents.manage',
      NULLIF((storage.foldername(name))[1], '')::uuid
    )
  );

CREATE POLICY "documents_bucket_update" ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'documents'
    AND public.has_permission_in_tenant(
      'documents.manage',
      NULLIF((storage.foldername(name))[1], '')::uuid
    )
  );

CREATE POLICY "documents_bucket_delete" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'documents'
    AND public.has_permission_in_tenant(
      'documents.manage',
      NULLIF((storage.foldername(name))[1], '')::uuid
    )
  );
