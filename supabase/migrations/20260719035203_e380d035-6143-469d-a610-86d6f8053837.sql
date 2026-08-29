
CREATE TYPE public.document_share_subject_type AS ENUM ('ROLE', 'USER', 'FACILITY', 'DEPARTMENT');

CREATE TABLE public.document_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  subject_type public.document_share_subject_type NOT NULL,
  subject_id UUID NOT NULL,
  permission TEXT NOT NULL DEFAULT 'VIEW' CHECK (permission IN ('VIEW')),
  note TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID,
  UNIQUE (document_id, subject_type, subject_id)
);

CREATE INDEX document_shares_document_idx ON public.document_shares (document_id);
CREATE INDEX document_shares_subject_idx ON public.document_shares (subject_type, subject_id);
CREATE INDEX document_shares_tenant_idx ON public.document_shares (tenant_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.document_shares TO authenticated;
GRANT ALL ON public.document_shares TO service_role;

ALTER TABLE public.document_shares ENABLE ROW LEVEL SECURITY;

-- Helper: does auth.uid() have access to a specific document?
CREATE OR REPLACE FUNCTION public.can_view_document(_document_id UUID, _tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.has_permission_in_tenant('documents.read', _tenant_id)
    OR EXISTS (
      SELECT 1
      FROM public.document_shares s
      LEFT JOIN public.user_role_assignments ura
        ON ura.user_id = auth.uid()
       AND ura.status = 'ACTIVE'
       AND (ura.tenant_id = s.tenant_id OR ura.tenant_id IS NULL)
      WHERE s.document_id = _document_id
        AND (s.expires_at IS NULL OR s.expires_at > now())
        AND (
          (s.subject_type = 'USER'       AND s.subject_id = auth.uid())
          OR (s.subject_type = 'ROLE'       AND s.subject_id = ura.role_id)
          OR (s.subject_type = 'FACILITY'   AND s.subject_id = ura.facility_id)
          OR (s.subject_type = 'DEPARTMENT' AND s.subject_id = ura.department_id)
        )
    )
$$;

-- Replace documents read policy to also allow shared viewers
DROP POLICY IF EXISTS documents_read ON public.documents;
CREATE POLICY documents_read ON public.documents
  FOR SELECT
  TO authenticated
  USING (public.can_view_document(id, tenant_id));

-- Allow shared viewers to also see document_versions
DROP POLICY IF EXISTS document_versions_read ON public.document_versions;
CREATE POLICY document_versions_read ON public.document_versions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.id = document_versions.document_id
        AND public.can_view_document(d.id, d.tenant_id)
    )
  );

-- document_shares policies
CREATE POLICY document_shares_read ON public.document_shares
  FOR SELECT
  TO authenticated
  USING (public.can_view_document(document_id, tenant_id));

CREATE POLICY document_shares_insert ON public.document_shares
  FOR INSERT
  TO authenticated
  WITH CHECK (public.has_permission_in_tenant('documents.manage', tenant_id));

CREATE POLICY document_shares_update ON public.document_shares
  FOR UPDATE
  TO authenticated
  USING (public.has_permission_in_tenant('documents.manage', tenant_id))
  WITH CHECK (public.has_permission_in_tenant('documents.manage', tenant_id));

CREATE POLICY document_shares_delete ON public.document_shares
  FOR DELETE
  TO authenticated
  USING (public.has_permission_in_tenant('documents.manage', tenant_id));

CREATE TRIGGER trg_document_shares_updated_at
  BEFORE UPDATE ON public.document_shares
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
