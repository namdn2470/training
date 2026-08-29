-- Migration: 20260827073401_8541912d-5478-48cb-835c-1e555e86bd9d
-- Purpose: chính sách lưu trữ giấy tờ hồ sơ đăng ký
-- Scope: training_application_documents_storage
-- Risk: LOW
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: platform-team
-- Related stage: BE-1.7
-- Verification: supabase/tests/sql/095_training_crud_flows.sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

DROP FUNCTION IF EXISTS public.training_submit_application(uuid, text, text, text, date, text, text, text, text, text, text);

CREATE POLICY "Staff can read application documents"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'application-documents'
  AND (
    public.has_permission('training.enrollment.intake')
    OR public.has_permission('training.enrollment.manage')
  )
);

CREATE POLICY "Staff can upload application documents"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'application-documents'
  AND (
    public.has_permission('training.enrollment.intake')
    OR public.has_permission('training.enrollment.manage')
  )
);

CREATE POLICY "Staff can update application documents"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'application-documents'
  AND (
    public.has_permission('training.enrollment.intake')
    OR public.has_permission('training.enrollment.manage')
  )
)
WITH CHECK (
  bucket_id = 'application-documents'
  AND (
    public.has_permission('training.enrollment.intake')
    OR public.has_permission('training.enrollment.manage')
  )
);

CREATE POLICY "Staff can delete application documents"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'application-documents'
  AND (
    public.has_permission('training.enrollment.intake')
    OR public.has_permission('training.enrollment.manage')
  )
);