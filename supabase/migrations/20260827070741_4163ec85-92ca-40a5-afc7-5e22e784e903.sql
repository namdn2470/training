-- Migration: 20260827070741_4163ec85-92ca-40a5-afc7-5e22e784e903
-- Purpose: tách luồng tiếp nhận và duyệt hồ sơ đăng ký
-- Scope: training_intake_handover_documents
-- Risk: LOW
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: platform-team
-- Related stage: BE-1.7
-- Verification: supabase/tests/sql/095_training_crud_flows.sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

ALTER TABLE public.training_applications
  ADD COLUMN IF NOT EXISTS handed_over_at timestamptz,
  ADD COLUMN IF NOT EXISTS handed_over_by uuid,
  ADD COLUMN IF NOT EXISTS missing_documents text[] NOT NULL DEFAULT '{}'::text[];

CREATE INDEX IF NOT EXISTS idx_training_applications_handover
  ON public.training_applications(tenant_id, handed_over_at);

-- Existing records already in the internal pipeline are considered handed over.
UPDATE public.training_applications
SET handed_over_at = COALESCE(handed_over_at, reviewed_at, updated_at)
WHERE handed_over_at IS NULL
  AND (status IN ('APPROVED','REJECTED')
       OR id IN (SELECT application_id FROM public.training_payments WHERE status = 'PAID'));

INSERT INTO public.permissions (code, module, resource, action, description, risk_level) VALUES
  ('training.enrollment.intake', 'training','enrollment','intake', 'Receive and complete course applications before handover','LOW')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r CROSS JOIN public.permissions p
WHERE r.code IN ('SYSTEM_ADMIN','TENANT_ADMIN','TRAINING_MANAGER','TRAINING_COORDINATOR')
  AND p.code IN ('training.enrollment.intake')
ON CONFLICT DO NOTHING;

DROP POLICY IF EXISTS "app_read_intake" ON public.training_applications;
CREATE POLICY "app_read_intake" ON public.training_applications
  FOR SELECT TO authenticated
  USING (public.has_permission_in_tenant('training.enrollment.intake', tenant_id));

DROP POLICY IF EXISTS "app_update_intake" ON public.training_applications;
CREATE POLICY "app_update_intake" ON public.training_applications
  FOR UPDATE TO authenticated
  USING (
    public.has_permission_in_tenant('training.enrollment.intake', tenant_id)
    AND handed_over_at IS NULL
  )
  WITH CHECK (public.has_permission_in_tenant('training.enrollment.intake', tenant_id));

CREATE OR REPLACE FUNCTION public.training_handover_application(_application_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_app public.training_applications%ROWTYPE;
BEGIN
  SELECT * INTO v_app FROM public.training_applications WHERE id = _application_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'APPLICATION_NOT_FOUND'; END IF;

  IF NOT (public.has_permission_in_tenant('training.enrollment.intake', v_app.tenant_id)
          OR public.has_permission_in_tenant('training.enrollment.manage', v_app.tenant_id)) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED';
  END IF;

  IF v_app.status = 'CANCELLED' THEN RAISE EXCEPTION 'APPLICATION_CANCELLED'; END IF;
  IF v_app.handed_over_at IS NOT NULL THEN RETURN; END IF;

  UPDATE public.training_applications
  SET handed_over_at = now(), handed_over_by = auth.uid()
  WHERE id = _application_id;
END $$;

REVOKE ALL ON FUNCTION public.training_handover_application(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.training_handover_application(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.training_set_missing_documents(_application_id uuid, _documents text[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_app public.training_applications%ROWTYPE;
BEGIN
  SELECT * INTO v_app FROM public.training_applications WHERE id = _application_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'APPLICATION_NOT_FOUND'; END IF;

  IF NOT (public.has_permission_in_tenant('training.enrollment.intake', v_app.tenant_id)
          OR public.has_permission_in_tenant('training.enrollment.manage', v_app.tenant_id)) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED';
  END IF;

  UPDATE public.training_applications
  SET missing_documents = COALESCE(_documents, '{}'::text[])
  WHERE id = _application_id;
END $$;

REVOKE ALL ON FUNCTION public.training_set_missing_documents(uuid, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.training_set_missing_documents(uuid, text[]) TO authenticated;