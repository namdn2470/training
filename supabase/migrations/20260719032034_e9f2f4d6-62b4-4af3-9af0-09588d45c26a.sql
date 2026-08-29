
CREATE TYPE public.training_class_mode   AS ENUM ('IN_PERSON','ONLINE','HYBRID');
CREATE TYPE public.training_class_status AS ENUM ('DRAFT','OPEN','IN_PROGRESS','COMPLETED','CANCELLED');
CREATE TYPE public.training_person_status AS ENUM ('ACTIVE','INACTIVE');
CREATE TYPE public.training_gender       AS ENUM ('MALE','FEMALE','OTHER','UNSPECIFIED');
CREATE TYPE public.training_enrollment_status AS ENUM ('ENROLLED','WITHDRAWN','COMPLETED','FAILED');
CREATE TYPE public.training_attendance_status AS ENUM ('PRESENT','ABSENT','LATE','EXCUSED');
CREATE TYPE public.training_result_grade AS ENUM ('EXCELLENT','GOOD','AVERAGE','PASS','FAIL');
CREATE TYPE public.training_certificate_status AS ENUM ('ISSUED','REVOKED','EXPIRED');
CREATE TYPE public.training_class_lecturer_role AS ENUM ('LEAD','ASSISTANT','GUEST');

CREATE TABLE public.training_lecturers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  facility_id uuid REFERENCES public.facilities(id) ON DELETE SET NULL,
  code text NOT NULL,
  full_name text NOT NULL,
  title text, specialty text, email text, phone text,
  status public.training_person_status NOT NULL DEFAULT 'ACTIVE',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT training_lecturers_code_format CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  CONSTRAINT training_lecturers_name_nonblank CHECK (btrim(full_name) <> ''),
  UNIQUE (tenant_id, code)
);
CREATE INDEX training_lecturers_tenant_status_idx ON public.training_lecturers(tenant_id, status);
CREATE INDEX training_lecturers_facility_idx ON public.training_lecturers(tenant_id, facility_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_lecturers TO authenticated;
GRANT ALL ON public.training_lecturers TO service_role;
ALTER TABLE public.training_lecturers ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.training_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  facility_id uuid REFERENCES public.facilities(id) ON DELETE SET NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  code text NOT NULL, full_name text NOT NULL,
  date_of_birth date,
  gender public.training_gender NOT NULL DEFAULT 'UNSPECIFIED',
  email text, phone text, job_title text,
  status public.training_person_status NOT NULL DEFAULT 'ACTIVE',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT training_students_code_format CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  CONSTRAINT training_students_name_nonblank CHECK (btrim(full_name) <> ''),
  UNIQUE (tenant_id, code)
);
CREATE INDEX training_students_tenant_status_idx ON public.training_students(tenant_id, status);
CREATE INDEX training_students_facility_idx ON public.training_students(tenant_id, facility_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_students TO authenticated;
GRANT ALL ON public.training_students TO service_role;
ALTER TABLE public.training_students ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.training_classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  facility_id uuid REFERENCES public.facilities(id) ON DELETE SET NULL,
  code text NOT NULL, name text NOT NULL, description text,
  mode public.training_class_mode NOT NULL DEFAULT 'IN_PERSON',
  total_hours numeric(6,2) NOT NULL DEFAULT 0 CHECK (total_hours >= 0),
  total_sessions integer NOT NULL DEFAULT 0 CHECK (total_sessions >= 0),
  quota integer NOT NULL DEFAULT 0 CHECK (quota >= 0),
  start_date date, end_date date, location text,
  status public.training_class_status NOT NULL DEFAULT 'DRAFT',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT training_classes_code_format CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  CONSTRAINT training_classes_name_nonblank CHECK (btrim(name) <> ''),
  CONSTRAINT training_classes_date_order CHECK (start_date IS NULL OR end_date IS NULL OR end_date >= start_date),
  UNIQUE (tenant_id, code)
);
CREATE INDEX training_classes_tenant_status_idx ON public.training_classes(tenant_id, status);
CREATE INDEX training_classes_facility_idx ON public.training_classes(tenant_id, facility_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_classes TO authenticated;
GRANT ALL ON public.training_classes TO service_role;
ALTER TABLE public.training_classes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.training_class_lecturers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.training_classes(id) ON DELETE CASCADE,
  lecturer_id uuid NOT NULL REFERENCES public.training_lecturers(id) ON DELETE RESTRICT,
  role public.training_class_lecturer_role NOT NULL DEFAULT 'LEAD',
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  UNIQUE (class_id, lecturer_id)
);
CREATE INDEX training_class_lecturers_tenant_idx ON public.training_class_lecturers(tenant_id, class_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_class_lecturers TO authenticated;
GRANT ALL ON public.training_class_lecturers TO service_role;
ALTER TABLE public.training_class_lecturers ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.training_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.training_classes(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.training_students(id) ON DELETE RESTRICT,
  status public.training_enrollment_status NOT NULL DEFAULT 'ENROLLED',
  enrolled_at timestamptz NOT NULL DEFAULT now(), withdrew_at timestamptz,
  note text, metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  UNIQUE (class_id, student_id)
);
CREATE INDEX training_enrollments_tenant_idx ON public.training_enrollments(tenant_id, class_id);
CREATE INDEX training_enrollments_student_idx ON public.training_enrollments(tenant_id, student_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_enrollments TO authenticated;
GRANT ALL ON public.training_enrollments TO service_role;
ALTER TABLE public.training_enrollments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.training_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  enrollment_id uuid NOT NULL REFERENCES public.training_enrollments(id) ON DELETE CASCADE,
  session_number integer NOT NULL CHECK (session_number >= 1),
  session_date date,
  status public.training_attendance_status NOT NULL DEFAULT 'PRESENT',
  note text,
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid,
  UNIQUE (enrollment_id, session_number)
);
CREATE INDEX training_attendance_tenant_idx ON public.training_attendance(tenant_id, enrollment_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_attendance TO authenticated;
GRANT ALL ON public.training_attendance TO service_role;
ALTER TABLE public.training_attendance ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.training_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  enrollment_id uuid NOT NULL UNIQUE REFERENCES public.training_enrollments(id) ON DELETE CASCADE,
  score numeric(5,2) CHECK (score IS NULL OR (score >= 0 AND score <= 100)),
  grade public.training_result_grade,
  passed boolean NOT NULL DEFAULT false,
  attendance_rate numeric(5,2) CHECK (attendance_rate IS NULL OR (attendance_rate >= 0 AND attendance_rate <= 100)),
  note text, finalized_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1
);
CREATE INDEX training_results_tenant_idx ON public.training_results(tenant_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_results TO authenticated;
GRANT ALL ON public.training_results TO service_role;
ALTER TABLE public.training_results ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.training_certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  enrollment_id uuid NOT NULL UNIQUE REFERENCES public.training_enrollments(id) ON DELETE CASCADE,
  code text NOT NULL, verification_hash text NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  expire_at timestamptz, revoked_at timestamptz, revoke_reason text,
  status public.training_certificate_status NOT NULL DEFAULT 'ISSUED',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid,
  UNIQUE (tenant_id, code)
);
CREATE INDEX training_certificates_tenant_status_idx ON public.training_certificates(tenant_id, status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_certificates TO authenticated;
GRANT ALL ON public.training_certificates TO service_role;
ALTER TABLE public.training_certificates ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER training_lecturers_touch     BEFORE UPDATE ON public.training_lecturers     FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER training_students_touch      BEFORE UPDATE ON public.training_students      FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER training_classes_touch       BEFORE UPDATE ON public.training_classes       FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER training_enrollments_touch   BEFORE UPDATE ON public.training_enrollments   FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER training_attendance_touch    BEFORE UPDATE ON public.training_attendance    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER training_results_touch       BEFORE UPDATE ON public.training_results       FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER training_certificates_touch  BEFORE UPDATE ON public.training_certificates  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- RLS policies
CREATE POLICY tr_lect_read ON public.training_lecturers FOR SELECT TO authenticated USING (public.has_permission_in_tenant('training.lecturer.read', tenant_id));
CREATE POLICY tr_lect_ins  ON public.training_lecturers FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('training.lecturer.manage', tenant_id));
CREATE POLICY tr_lect_upd  ON public.training_lecturers FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('training.lecturer.manage', tenant_id)) WITH CHECK (public.has_permission_in_tenant('training.lecturer.manage', tenant_id));
CREATE POLICY tr_lect_del  ON public.training_lecturers FOR DELETE TO authenticated USING (public.has_permission_in_tenant('training.lecturer.manage', tenant_id));

CREATE POLICY tr_stud_read ON public.training_students FOR SELECT TO authenticated USING (public.has_permission_in_tenant('training.student.read', tenant_id));
CREATE POLICY tr_stud_ins  ON public.training_students FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('training.student.manage', tenant_id));
CREATE POLICY tr_stud_upd  ON public.training_students FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('training.student.manage', tenant_id)) WITH CHECK (public.has_permission_in_tenant('training.student.manage', tenant_id));
CREATE POLICY tr_stud_del  ON public.training_students FOR DELETE TO authenticated USING (public.has_permission_in_tenant('training.student.manage', tenant_id));

CREATE POLICY tr_cls_read ON public.training_classes FOR SELECT TO authenticated USING (public.has_permission_in_tenant('training.class.read', tenant_id));
CREATE POLICY tr_cls_ins  ON public.training_classes FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('training.class.manage', tenant_id));
CREATE POLICY tr_cls_upd  ON public.training_classes FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('training.class.manage', tenant_id)) WITH CHECK (public.has_permission_in_tenant('training.class.manage', tenant_id));
CREATE POLICY tr_cls_del  ON public.training_classes FOR DELETE TO authenticated USING (public.has_permission_in_tenant('training.class.manage', tenant_id));

CREATE POLICY tr_cl_read ON public.training_class_lecturers FOR SELECT TO authenticated USING (public.has_permission_in_tenant('training.class.read', tenant_id));
CREATE POLICY tr_cl_ins  ON public.training_class_lecturers FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('training.class.manage', tenant_id));
CREATE POLICY tr_cl_upd  ON public.training_class_lecturers FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('training.class.manage', tenant_id)) WITH CHECK (public.has_permission_in_tenant('training.class.manage', tenant_id));
CREATE POLICY tr_cl_del  ON public.training_class_lecturers FOR DELETE TO authenticated USING (public.has_permission_in_tenant('training.class.manage', tenant_id));

CREATE POLICY tr_enr_read ON public.training_enrollments FOR SELECT TO authenticated USING (public.has_permission_in_tenant('training.enrollment.read', tenant_id));
CREATE POLICY tr_enr_ins  ON public.training_enrollments FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('training.enrollment.manage', tenant_id));
CREATE POLICY tr_enr_upd  ON public.training_enrollments FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('training.enrollment.manage', tenant_id)) WITH CHECK (public.has_permission_in_tenant('training.enrollment.manage', tenant_id));
CREATE POLICY tr_enr_del  ON public.training_enrollments FOR DELETE TO authenticated USING (public.has_permission_in_tenant('training.enrollment.manage', tenant_id));

CREATE POLICY tr_att_read ON public.training_attendance FOR SELECT TO authenticated USING (public.has_permission_in_tenant('training.attendance.read', tenant_id));
CREATE POLICY tr_att_ins  ON public.training_attendance FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('training.attendance.manage', tenant_id));
CREATE POLICY tr_att_upd  ON public.training_attendance FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('training.attendance.manage', tenant_id)) WITH CHECK (public.has_permission_in_tenant('training.attendance.manage', tenant_id));
CREATE POLICY tr_att_del  ON public.training_attendance FOR DELETE TO authenticated USING (public.has_permission_in_tenant('training.attendance.manage', tenant_id));

CREATE POLICY tr_res_read ON public.training_results FOR SELECT TO authenticated USING (public.has_permission_in_tenant('training.result.read', tenant_id));
CREATE POLICY tr_res_ins  ON public.training_results FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('training.result.manage', tenant_id));
CREATE POLICY tr_res_upd  ON public.training_results FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('training.result.manage', tenant_id)) WITH CHECK (public.has_permission_in_tenant('training.result.manage', tenant_id));
CREATE POLICY tr_res_del  ON public.training_results FOR DELETE TO authenticated USING (public.has_permission_in_tenant('training.result.manage', tenant_id));

CREATE POLICY tr_cert_read ON public.training_certificates FOR SELECT TO authenticated USING (public.has_permission_in_tenant('training.certificate.read', tenant_id));
CREATE POLICY tr_cert_ins  ON public.training_certificates FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('training.certificate.issue', tenant_id));
CREATE POLICY tr_cert_upd  ON public.training_certificates FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('training.certificate.issue', tenant_id)) WITH CHECK (public.has_permission_in_tenant('training.certificate.issue', tenant_id));
CREATE POLICY tr_cert_del  ON public.training_certificates FOR DELETE TO authenticated USING (public.has_permission_in_tenant('training.certificate.issue', tenant_id));

-- New permission codes
INSERT INTO public.permissions (code, module, resource, action, description, risk_level) VALUES
  ('training.student.read',      'training','student',   'read',   'Read training students',    'LOW'),
  ('training.student.manage',    'training','student',   'manage', 'Manage training students',  'MEDIUM'),
  ('training.lecturer.read',     'training','lecturer',  'read',   'Read training lecturers',   'LOW'),
  ('training.lecturer.manage',   'training','lecturer',  'manage', 'Manage training lecturers', 'MEDIUM'),
  ('training.enrollment.read',   'training','enrollment','read',   'Read training enrollments', 'LOW'),
  ('training.enrollment.manage', 'training','enrollment','manage', 'Manage training enrollments','MEDIUM')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r CROSS JOIN public.permissions p
WHERE r.code IN ('SYSTEM_ADMIN','TENANT_ADMIN','TRAINING_MANAGER')
  AND p.code IN ('training.student.read','training.student.manage','training.lecturer.read','training.lecturer.manage','training.enrollment.read','training.enrollment.manage')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r CROSS JOIN public.permissions p
WHERE r.code IN ('TRAINING_COORDINATOR','INSTRUCTOR')
  AND p.code IN ('training.student.read','training.lecturer.read','training.enrollment.read')
ON CONFLICT DO NOTHING;

-- RPC to issue certificate
CREATE OR REPLACE FUNCTION public.training_issue_certificate(
  p_enrollment_id uuid, p_expire_at timestamptz DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions
AS $$
DECLARE v_tenant uuid; v_code text; v_hash text; v_cert_id uuid;
BEGIN
  SELECT tenant_id INTO v_tenant FROM public.training_enrollments WHERE id = p_enrollment_id;
  IF v_tenant IS NULL THEN
    RAISE EXCEPTION 'ENROLLMENT_NOT_FOUND' USING ERRCODE='P0002';
  END IF;
  IF NOT public.has_permission_in_tenant('training.certificate.issue', v_tenant) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;
  v_code := 'CERT-' || to_char(now(),'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
  v_hash := encode(extensions.digest(v_code || ':' || p_enrollment_id::text || ':' || v_tenant::text, 'sha256'), 'hex');
  INSERT INTO public.training_certificates (tenant_id, enrollment_id, code, verification_hash, expire_at, created_by, updated_by)
  VALUES (v_tenant, p_enrollment_id, v_code, v_hash, p_expire_at, auth.uid(), auth.uid())
  RETURNING id INTO v_cert_id;
  RETURN v_cert_id;
END;
$$;
REVOKE ALL ON FUNCTION public.training_issue_certificate(uuid, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_issue_certificate(uuid, timestamptz) TO authenticated;
