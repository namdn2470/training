-- Migration: 20260827054747_training_repair_certificate_search_normalize
-- Purpose: Chuẩn hóa tiếng Việt không dấu và cho phép tìm kiếm một phần trong RPC tra cứu chứng nhận.
-- Scope: training
-- Risk: HIGH
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-2.0
-- Related stage: BE-2.0
-- Verification: supabase/tests/sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

CREATE OR REPLACE FUNCTION public.vn_normalize_text(_t text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT lower(translate(
    coalesce(_t, ''),
    'ÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠàáâãèéêìíòóôõùúăđĩũơƯĂẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼỀỀỂưăạảấầẩẫậắằẳẵặẹẻẽềềểỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪễệỉịọỏốồổỗộớờởỡợụủứừỬỮỰỲỴÝỶỹửữựỳỵýỷ',
    'AAAAEEEIIOOOOUUADIUOaaaaeeeiioooouuadiuoUAAAAAAAAAAAAAEEEEEEuaaaaaaaaaaaaaeeeeeeEEIIOOOOOOOOOOOOUUUUeeiioooooooooooouuuuUUUYYYYyuuuyyyy'
  ));
$$;

CREATE OR REPLACE FUNCTION public.training_search_certificates(_q text)
RETURNS TABLE(code text, status text, issued_at timestamp with time zone, expire_at timestamp with time zone, revoked_at timestamp with time zone, verification_hash text, student_name text, student_code text, class_code text, class_name text, tenant_name text)
LANGUAGE sql
STABLE SECURITY DEFINER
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
  WHERE length(btrim(coalesce(_q, ''))) >= 2
    AND (
      public.vn_normalize_text(c.code) LIKE '%' || public.vn_normalize_text(btrim(_q)) || '%'
      OR regexp_replace(coalesce(s.citizen_id, ''), '\s', '', 'g') = regexp_replace(btrim(_q), '\s', '', 'g')
      OR public.vn_normalize_text(s.full_name) LIKE '%' || public.vn_normalize_text(btrim(_q)) || '%'
      OR public.vn_normalize_text(s.code) = public.vn_normalize_text(btrim(_q))
    )
  ORDER BY c.issued_at DESC
  LIMIT 20;
$$;

REVOKE ALL ON FUNCTION public.training_search_certificates(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_search_certificates(text) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.vn_normalize_text(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.vn_normalize_text(text) TO anon, authenticated, service_role;