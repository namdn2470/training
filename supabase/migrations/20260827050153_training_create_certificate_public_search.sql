-- Migration: 20260827050153_training_create_certificate_public_search
-- Purpose: Bổ sung citizen_id cho học viên và RPC tra cứu chứng nhận công khai theo mã/họ tên/CCCD.
-- Scope: training
-- Risk: MEDIUM
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-2.0
-- Related stage: BE-2.0
-- Verification: supabase/tests/sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

ALTER TABLE public.training_students ADD COLUMN IF NOT EXISTS citizen_id text;

CREATE OR REPLACE FUNCTION public.training_search_certificates(_q text)
RETURNS TABLE (
  code text,
  status text,
  issued_at timestamptz,
  expire_at timestamptz,
  revoked_at timestamptz,
  verification_hash text,
  student_name text,
  student_code text,
  class_code text,
  class_name text,
  tenant_name text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.code, c.status::text, c.issued_at, c.expire_at, c.revoked_at, c.verification_hash,
    s.full_name, s.code, cls.code, cls.name, t.name
  FROM public.training_certificates c
  JOIN public.training_enrollments e ON e.id = c.enrollment_id
  JOIN public.training_students s ON s.id = e.student_id
  JOIN public.training_classes cls ON cls.id = e.class_id
  JOIN public.tenants t ON t.id = c.tenant_id
  WHERE
    c.code = _q
    OR s.citizen_id = _q
    OR s.full_name ILIKE '%' || _q || '%'
  ORDER BY c.issued_at DESC
  LIMIT 20;
$$;

REVOKE ALL ON FUNCTION public.training_search_certificates(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_search_certificates(text) TO anon, authenticated;