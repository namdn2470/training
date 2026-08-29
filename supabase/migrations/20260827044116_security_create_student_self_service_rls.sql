-- Migration: 20260827044116_security_create_student_self_service_rls
-- Purpose: Thêm hàm current_student_ids và chính sách RLS cho học viên tự xem dữ liệu của mình.
-- Scope: security
-- Risk: HIGH
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-2.0
-- Related stage: BE-2.0
-- Verification: supabase/tests/sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

-- Helper: các hồ sơ học viên gắn với tài khoản đang đăng nhập
CREATE OR REPLACE FUNCTION public.current_student_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.training_students WHERE auth_user_id = auth.uid()
$$;

REVOKE ALL ON FUNCTION public.current_student_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_student_ids() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.current_student_enrollment_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT e.id FROM public.training_enrollments e
  WHERE e.student_id IN (SELECT public.current_student_ids())
$$;

REVOKE ALL ON FUNCTION public.current_student_enrollment_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_student_enrollment_ids() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.current_student_class_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT DISTINCT e.class_id FROM public.training_enrollments e
  WHERE e.student_id IN (SELECT public.current_student_ids())
$$;

REVOKE ALL ON FUNCTION public.current_student_class_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_student_class_ids() TO authenticated, service_role;

-- Self-service read policies
DROP POLICY IF EXISTS tr_stud_self_read ON public.training_students;
CREATE POLICY tr_stud_self_read ON public.training_students
  FOR SELECT TO authenticated
  USING (auth_user_id = auth.uid());

DROP POLICY IF EXISTS tr_enr_self_read ON public.training_enrollments;
CREATE POLICY tr_enr_self_read ON public.training_enrollments
  FOR SELECT TO authenticated
  USING (student_id IN (SELECT public.current_student_ids()));

DROP POLICY IF EXISTS tr_att_self_read ON public.training_attendance;
CREATE POLICY tr_att_self_read ON public.training_attendance
  FOR SELECT TO authenticated
  USING (enrollment_id IN (SELECT public.current_student_enrollment_ids()));

DROP POLICY IF EXISTS tr_cert_self_read ON public.training_certificates;
CREATE POLICY tr_cert_self_read ON public.training_certificates
  FOR SELECT TO authenticated
  USING (enrollment_id IN (SELECT public.current_student_enrollment_ids()));

DROP POLICY IF EXISTS tr_cls_self_read ON public.training_classes;
CREATE POLICY tr_cls_self_read ON public.training_classes
  FOR SELECT TO authenticated
  USING (id IN (SELECT public.current_student_class_ids()));

DROP POLICY IF EXISTS tr_ses_self_read ON public.training_sessions;
CREATE POLICY tr_ses_self_read ON public.training_sessions
  FOR SELECT TO authenticated
  USING (class_id IN (SELECT public.current_student_class_ids()));

-- Hồ sơ + thành viên + vai trò cho tài khoản học viên
DO $$
DECLARE
  v_auth uuid;
  v_profile uuid;
  v_tenant uuid;
  v_role uuid;
BEGIN
  SELECT id INTO v_auth FROM auth.users WHERE email = 'hocvien@cdt.vn';
  IF v_auth IS NULL THEN RETURN; END IF;

  SELECT tenant_id INTO v_tenant FROM public.training_students WHERE auth_user_id = v_auth LIMIT 1;
  SELECT id INTO v_role FROM public.roles WHERE code = 'LEARNER' LIMIT 1;

  SELECT id INTO v_profile FROM public.user_profiles WHERE auth_user_id = v_auth;
  IF v_profile IS NULL THEN
    INSERT INTO public.user_profiles (auth_user_id, display_name, full_name, email_normalized, status)
    VALUES (v_auth, 'Nguyễn Văn Học Viên', 'Nguyễn Văn Học Viên', 'hocvien@cdt.vn', 'ACTIVE')
    RETURNING id INTO v_profile;
  END IF;

  IF v_tenant IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.organization_memberships WHERE user_id = v_profile AND tenant_id = v_tenant
  ) THEN
    INSERT INTO public.organization_memberships (tenant_id, user_id, membership_type, is_primary, status)
    VALUES (v_tenant, v_profile, 'TRAINEE', true, 'ACTIVE');
  END IF;

  IF v_tenant IS NOT NULL AND v_role IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.user_role_assignments WHERE user_id = v_profile AND role_id = v_role AND tenant_id = v_tenant
  ) THEN
    INSERT INTO public.user_role_assignments (tenant_id, user_id, role_id, scope_type, status, is_primary)
    VALUES (v_tenant, v_profile, v_role, 'TENANT', 'ACTIVE', true);
  END IF;
END $$;