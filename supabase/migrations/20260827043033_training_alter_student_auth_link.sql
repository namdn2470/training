-- Migration: 20260827043033_training_alter_student_auth_link
-- Purpose: Liên kết hồ sơ học viên với tài khoản đăng nhập (auth_user_id) và bổ sung chỉ mục tra cứu.
-- Scope: training
-- Risk: MEDIUM
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-2.0
-- Related stage: BE-2.0
-- Verification: supabase/tests/sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

-- 1. Link column
ALTER TABLE public.training_students
  ADD COLUMN IF NOT EXISTS auth_user_id uuid;

CREATE INDEX IF NOT EXISTS idx_training_students_auth_user_id
  ON public.training_students (auth_user_id);
CREATE INDEX IF NOT EXISTS idx_training_students_email_lower
  ON public.training_students (lower(email));

-- 2. Resolve the current caller's student rows (link by auth_user_id or e-mail)
CREATE OR REPLACE FUNCTION public.student_portal_my_student_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id
  FROM public.training_students s
  WHERE auth.uid() IS NOT NULL
    AND s.status <> 'INACTIVE'
    AND (
      s.auth_user_id = auth.uid()
      OR lower(s.email) = (
        SELECT lower(u.email) FROM auth.users u WHERE u.id = auth.uid()
      )
    );
$$;

-- 3. Profile (also self-heals the link on first visit)
CREATE OR REPLACE FUNCTION public.student_portal_me()
RETURNS TABLE (
  id uuid,
  tenant_id uuid,
  facility_id uuid,
  code text,
  full_name text,
  email text,
  phone text,
  job_title text,
  status text,
  date_of_birth date
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.training_students s
     SET auth_user_id = auth.uid()
   WHERE s.auth_user_id IS DISTINCT FROM auth.uid()
     AND s.id IN (SELECT public.student_portal_my_student_ids());

  RETURN QUERY
  SELECT s.id, s.tenant_id, s.facility_id, s.code, s.full_name, s.email, s.phone,
         s.job_title, s.status::text, s.date_of_birth
  FROM public.training_students s
  WHERE s.id IN (SELECT public.student_portal_my_student_ids())
  ORDER BY s.created_at
  LIMIT 1;
END;
$$;

-- 4. Classes with attendance + result
CREATE OR REPLACE FUNCTION public.student_portal_my_classes()
RETURNS TABLE (
  enrollment_id uuid,
  class_id uuid,
  class_code text,
  class_name text,
  mode text,
  class_status text,
  start_date date,
  end_date date,
  location text,
  total_sessions integer,
  total_hours numeric,
  enrollment_status text,
  enrolled_at timestamptz,
  attended_sessions integer,
  absent_sessions integer,
  recorded_sessions integer,
  attendance_rate numeric,
  score numeric,
  grade text,
  passed boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    e.id,
    c.id,
    c.code,
    c.name,
    c.mode::text,
    c.status::text,
    c.start_date,
    c.end_date,
    c.location,
    c.total_sessions,
    c.total_hours,
    e.status::text,
    e.enrolled_at,
    COALESCE(a.attended, 0)::integer,
    COALESCE(a.absent, 0)::integer,
    COALESCE(a.recorded, 0)::integer,
    COALESCE(r.attendance_rate,
      CASE WHEN COALESCE(a.recorded, 0) > 0
        THEN ROUND(COALESCE(a.attended, 0)::numeric * 100 / a.recorded, 1)
        ELSE NULL END),
    r.score,
    r.grade::text,
    r.passed
  FROM public.training_enrollments e
  JOIN public.training_classes c ON c.id = e.class_id
  LEFT JOIN LATERAL (
    SELECT
      COUNT(*) FILTER (WHERE t.status = 'PRESENT') AS attended,
      COUNT(*) FILTER (WHERE t.status = 'ABSENT') AS absent,
      COUNT(*) AS recorded
    FROM public.training_attendance t
    WHERE t.enrollment_id = e.id
  ) a ON TRUE
  LEFT JOIN public.training_results r ON r.enrollment_id = e.id
  WHERE e.student_id IN (SELECT public.student_portal_my_student_ids())
  ORDER BY c.start_date DESC NULLS LAST, c.name;
$$;

-- 5. Sessions of enrolled classes
CREATE OR REPLACE FUNCTION public.student_portal_my_sessions()
RETURNS TABLE (
  session_id uuid,
  class_id uuid,
  class_name text,
  session_no integer,
  title text,
  location text,
  start_at timestamptz,
  end_at timestamptz,
  status text,
  meeting_url text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    ts.id, ts.class_id, c.name, ts.session_no, ts.title, ts.location,
    ts.start_at, ts.end_at, ts.status::text,
    COALESCE(ts.metadata->>'meeting_url', ts.metadata->>'online_url', c.metadata->>'meeting_url')
  FROM public.training_sessions ts
  JOIN public.training_classes c ON c.id = ts.class_id
  WHERE ts.class_id IN (
    SELECT e.class_id FROM public.training_enrollments e
    WHERE e.student_id IN (SELECT public.student_portal_my_student_ids())
  )
  ORDER BY ts.start_at;
$$;

-- 6. Certificates
CREATE OR REPLACE FUNCTION public.student_portal_my_certificates()
RETURNS TABLE (
  id uuid,
  code text,
  class_name text,
  class_code text,
  issued_at timestamptz,
  expire_at timestamptz,
  status text,
  verification_hash text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT cert.id, cert.code, c.name, c.code, cert.issued_at, cert.expire_at,
         cert.status::text, cert.verification_hash
  FROM public.training_certificates cert
  JOIN public.training_enrollments e ON e.id = cert.enrollment_id
  JOIN public.training_classes c ON c.id = e.class_id
  WHERE e.student_id IN (SELECT public.student_portal_my_student_ids())
  ORDER BY cert.issued_at DESC;
$$;

-- 7. IDP of the signed-in user profile
CREATE OR REPLACE FUNCTION public.student_portal_my_idp()
RETURNS TABLE (
  assignment_id uuid,
  template_name text,
  assignment_status text,
  start_date date,
  due_date date,
  progress_pct integer,
  item_id uuid,
  item_label text,
  item_required boolean,
  item_status text,
  item_due_date date,
  item_completed_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    ia.id, tpl.name, ia.status::text, ia.start_date, ia.due_date, ia.progress_pct,
    it.id, ti.ref_label, ti.required, it.status::text, it.due_date, it.completed_at
  FROM public.idp_assignments ia
  JOIN public.idp_templates tpl ON tpl.id = ia.template_id
  LEFT JOIN public.idp_assignment_items it ON it.assignment_id = ia.id
  LEFT JOIN public.idp_template_items ti ON ti.id = it.template_item_id
  WHERE ia.user_id IN (
    SELECT up.id FROM public.user_profiles up WHERE up.auth_user_id = auth.uid()
  )
  ORDER BY ia.start_date DESC NULLS LAST, ti.order_index;
$$;

REVOKE ALL ON FUNCTION public.student_portal_my_student_ids() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.student_portal_me() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.student_portal_my_classes() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.student_portal_my_sessions() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.student_portal_my_certificates() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.student_portal_my_idp() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.student_portal_me() TO authenticated;
GRANT EXECUTE ON FUNCTION public.student_portal_my_classes() TO authenticated;
GRANT EXECUTE ON FUNCTION public.student_portal_my_sessions() TO authenticated;
GRANT EXECUTE ON FUNCTION public.student_portal_my_certificates() TO authenticated;
GRANT EXECUTE ON FUNCTION public.student_portal_my_idp() TO authenticated;