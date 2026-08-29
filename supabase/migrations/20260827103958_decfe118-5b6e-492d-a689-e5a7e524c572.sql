-- Migration: training_public_classes_include_in_progress
-- Purpose: cho phép lớp "Đang diễn ra" vẫn nhận đăng ký nếu bật đăng ký công khai
-- Scope: training_registration
-- Risk: LOW
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: platform-team
-- Related stage: BE-1.7
-- Verification: supabase/tests/sql/095_training_crud_flows.sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

CREATE OR REPLACE FUNCTION public.training_public_open_classes()
RETURNS TABLE(
  id uuid, code text, name text, description text, mode text,
  start_date date, end_date date, location text, total_hours numeric,
  quota integer, registered integer, tuition_fee numeric,
  registration_deadline date, tenant_name text,
  specialty_code text, min_quota integer, schedule_note text, required_documents text[]
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT c.id, c.code, c.name, c.description, c.mode::text,
         c.start_date, c.end_date, c.location, c.total_hours,
         c.quota,
         (SELECT count(*)::int FROM public.training_enrollments e WHERE e.class_id = c.id),
         c.tuition_fee, c.registration_deadline, t.name,
         c.specialty_code, c.min_quota, c.schedule_note, c.required_documents
  FROM public.training_classes c
  JOIN public.tenants t ON t.id = c.tenant_id
  WHERE c.public_registration = true
    AND c.status::text IN ('OPEN', 'IN_PROGRESS')
    AND (c.registration_deadline IS NULL OR c.registration_deadline >= current_date)
  ORDER BY c.start_date NULLS LAST, c.name
  LIMIT 100;
$function$;

REVOKE ALL ON FUNCTION public.training_public_open_classes() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_public_open_classes() TO anon, authenticated, service_role;