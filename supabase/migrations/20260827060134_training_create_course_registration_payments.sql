-- Migration: 20260827060134_training_create_course_registration_payments
-- Purpose: Thêm nghiệp vụ đăng ký khóa học trực tuyến: hồ sơ đăng ký, hợp đồng, thanh toán và RPC công khai/quản trị.
-- Scope: training
-- Risk: HIGH
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-2.0
-- Related stage: BE-2.0
-- Verification: supabase/tests/sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

-- 1. Class registration fields
ALTER TABLE public.training_classes
  ADD COLUMN IF NOT EXISTS tuition_fee numeric(14,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS public_registration boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS registration_deadline date;

-- 2. Enums
DO $$ BEGIN
  CREATE TYPE public.training_applicant_type AS ENUM ('STAFF_FEE','FINAL_YEAR_STUDENT','INTERN','OTHER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.training_application_status AS ENUM ('SUBMITTED','PENDING_PAYMENT','PAID','APPROVED','REJECTED','CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.training_payment_provider AS ENUM ('VIETQR','STRIPE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.training_payment_status AS ENUM ('PENDING','PAID','FAILED','REFUNDED','CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. Applications
CREATE TABLE IF NOT EXISTS public.training_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.training_classes(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  applicant_type public.training_applicant_type NOT NULL DEFAULT 'OTHER',
  full_name text NOT NULL,
  citizen_id text NOT NULL,
  date_of_birth date,
  gender public.training_gender,
  email text,
  phone text,
  organization text,
  job_title text,
  note text,
  contract_required boolean NOT NULL DEFAULT false,
  contract_signed boolean NOT NULL DEFAULT false,
  contract_note text,
  fee_amount numeric(14,2) NOT NULL DEFAULT 0,
  status public.training_application_status NOT NULL DEFAULT 'SUBMITTED',
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_note text,
  student_id uuid REFERENCES public.training_students(id) ON DELETE SET NULL,
  enrollment_id uuid REFERENCES public.training_enrollments(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_applications TO authenticated;
GRANT ALL ON public.training_applications TO service_role;
ALTER TABLE public.training_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "app_read_staff" ON public.training_applications
  FOR SELECT TO authenticated
  USING (public.has_permission_in_tenant('training.enrollment.read', tenant_id));

CREATE POLICY "app_write_staff" ON public.training_applications
  FOR ALL TO authenticated
  USING (public.has_permission_in_tenant('training.enrollment.manage', tenant_id))
  WITH CHECK (public.has_permission_in_tenant('training.enrollment.manage', tenant_id));

CREATE INDEX IF NOT EXISTS idx_training_applications_tenant ON public.training_applications(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_training_applications_class ON public.training_applications(class_id);

-- 4. Payments
CREATE TABLE IF NOT EXISTS public.training_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES public.training_applications(id) ON DELETE CASCADE,
  provider public.training_payment_provider NOT NULL DEFAULT 'VIETQR',
  amount numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'VND',
  status public.training_payment_status NOT NULL DEFAULT 'PENDING',
  reference_code text NOT NULL,
  external_id text,
  payer_note text,
  paid_at timestamptz,
  confirmed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_payments TO authenticated;
GRANT ALL ON public.training_payments TO service_role;
ALTER TABLE public.training_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pay_read_staff" ON public.training_payments
  FOR SELECT TO authenticated
  USING (public.has_permission_in_tenant('training.enrollment.read', tenant_id));

CREATE POLICY "pay_write_staff" ON public.training_payments
  FOR ALL TO authenticated
  USING (public.has_permission_in_tenant('training.enrollment.manage', tenant_id))
  WITH CHECK (public.has_permission_in_tenant('training.enrollment.manage', tenant_id));

CREATE INDEX IF NOT EXISTS idx_training_payments_app ON public.training_payments(application_id);

-- 5. updated_at triggers
CREATE OR REPLACE FUNCTION public.training_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS trg_training_applications_touch ON public.training_applications;
CREATE TRIGGER trg_training_applications_touch BEFORE UPDATE ON public.training_applications
FOR EACH ROW EXECUTE FUNCTION public.training_touch_updated_at();

DROP TRIGGER IF EXISTS trg_training_payments_touch ON public.training_payments;
CREATE TRIGGER trg_training_payments_touch BEFORE UPDATE ON public.training_payments
FOR EACH ROW EXECUTE FUNCTION public.training_touch_updated_at();

-- 6. Public: open classes
CREATE OR REPLACE FUNCTION public.training_public_open_classes()
RETURNS TABLE(
  id uuid, code text, name text, description text, mode text,
  start_date date, end_date date, location text, total_hours numeric,
  quota integer, registered integer, tuition_fee numeric,
  registration_deadline date, tenant_name text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.code, c.name, c.description, c.mode::text,
         c.start_date, c.end_date, c.location, c.total_hours,
         c.quota,
         (SELECT count(*)::int FROM public.training_enrollments e WHERE e.class_id = c.id),
         c.tuition_fee, c.registration_deadline, t.name
  FROM public.training_classes c
  JOIN public.tenants t ON t.id = c.tenant_id
  WHERE c.public_registration = true
    AND c.status IN ('DRAFT','OPEN')
    AND (c.registration_deadline IS NULL OR c.registration_deadline >= current_date)
  ORDER BY c.start_date NULLS LAST, c.name
  LIMIT 100;
$$;

REVOKE ALL ON FUNCTION public.training_public_open_classes() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_public_open_classes() TO anon, authenticated;

-- 7. Public: submit application
CREATE OR REPLACE FUNCTION public.training_submit_application(
  _class_id uuid,
  _applicant_type text,
  _full_name text,
  _citizen_id text,
  _date_of_birth date,
  _gender text,
  _email text,
  _phone text,
  _organization text,
  _job_title text,
  _note text
)
RETURNS TABLE(application_code text, status text, fee_amount numeric, payment_reference text, provider text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_class public.training_classes%ROWTYPE;
  v_type public.training_applicant_type;
  v_code text;
  v_app_id uuid;
  v_status public.training_application_status;
  v_ref text;
  v_cid text := regexp_replace(coalesce(_citizen_id,''), '\s', '', 'g');
BEGIN
  IF length(btrim(coalesce(_full_name,''))) < 2 THEN
    RAISE EXCEPTION 'INVALID_NAME';
  END IF;
  IF v_cid !~ '^[0-9]{9,12}$' THEN
    RAISE EXCEPTION 'INVALID_CITIZEN_ID';
  END IF;

  SELECT * INTO v_class FROM public.training_classes WHERE id = _class_id;
  IF NOT FOUND OR v_class.public_registration = false THEN
    RAISE EXCEPTION 'CLASS_NOT_OPEN';
  END IF;
  IF v_class.registration_deadline IS NOT NULL AND v_class.registration_deadline < current_date THEN
    RAISE EXCEPTION 'REGISTRATION_CLOSED';
  END IF;
  IF v_class.quota > 0 AND (SELECT count(*) FROM public.training_enrollments e WHERE e.class_id = v_class.id) >= v_class.quota THEN
    RAISE EXCEPTION 'CLASS_FULL';
  END IF;

  v_type := coalesce(nullif(_applicant_type,''), 'OTHER')::public.training_applicant_type;

  IF EXISTS (
    SELECT 1 FROM public.training_applications a
    WHERE a.class_id = _class_id AND a.citizen_id = v_cid
      AND a.status NOT IN ('REJECTED','CANCELLED')
  ) THEN
    RAISE EXCEPTION 'DUPLICATE_APPLICATION';
  END IF;

  v_code := 'APP-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''), 1, 6));
  v_status := CASE WHEN coalesce(v_class.tuition_fee,0) > 0 THEN 'PENDING_PAYMENT' ELSE 'SUBMITTED' END;

  INSERT INTO public.training_applications(
    tenant_id, class_id, code, applicant_type, full_name, citizen_id, date_of_birth,
    gender, email, phone, organization, job_title, note,
    contract_required, fee_amount, status
  ) VALUES (
    v_class.tenant_id, _class_id, v_code, v_type, btrim(_full_name), v_cid, _date_of_birth,
    nullif(_gender,'')::public.training_gender, nullif(_email,''), nullif(_phone,''),
    nullif(_organization,''), nullif(_job_title,''), nullif(_note,''),
    (v_type = 'STAFF_FEE'), coalesce(v_class.tuition_fee,0), v_status
  ) RETURNING id INTO v_app_id;

  IF coalesce(v_class.tuition_fee,0) > 0 THEN
    v_ref := replace(v_code, 'APP-', 'HP');
    INSERT INTO public.training_payments(tenant_id, application_id, provider, amount, reference_code, status)
    VALUES (v_class.tenant_id, v_app_id, 'VIETQR', v_class.tuition_fee, v_ref, 'PENDING');
  END IF;

  RETURN QUERY SELECT v_code, v_status::text, coalesce(v_class.tuition_fee,0), v_ref, 'VIETQR'::text;
END; $$;

REVOKE ALL ON FUNCTION public.training_submit_application(uuid,text,text,text,date,text,text,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_submit_application(uuid,text,text,text,date,text,text,text,text,text,text) TO anon, authenticated;

-- 8. Public: track application by code + citizen id
CREATE OR REPLACE FUNCTION public.training_track_application(_code text, _citizen_id text)
RETURNS TABLE(
  code text, status text, full_name text, class_code text, class_name text,
  fee_amount numeric, contract_required boolean, contract_signed boolean,
  payment_status text, payment_reference text, paid_at timestamptz,
  review_note text, created_at timestamptz, tenant_name text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.code, a.status::text, a.full_name, c.code, c.name,
         a.fee_amount, a.contract_required, a.contract_signed,
         p.status::text, p.reference_code, p.paid_at,
         a.review_note, a.created_at, t.name
  FROM public.training_applications a
  JOIN public.training_classes c ON c.id = a.class_id
  JOIN public.tenants t ON t.id = a.tenant_id
  LEFT JOIN public.training_payments p ON p.application_id = a.id
  WHERE upper(btrim(coalesce(_code,''))) = upper(a.code)
    AND regexp_replace(coalesce(_citizen_id,''), '\s', '', 'g') = a.citizen_id
  ORDER BY p.created_at DESC NULLS LAST
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.training_track_application(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_track_application(text,text) TO anon, authenticated;

-- 9. Public: declare a VietQR transfer (marks payer note, stays PENDING until staff confirms)
CREATE OR REPLACE FUNCTION public.training_declare_payment(_code text, _citizen_id text, _payer_note text)
RETURNS TABLE(payment_status text, reference_code text)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_app public.training_applications%ROWTYPE;
BEGIN
  SELECT * INTO v_app FROM public.training_applications a
  WHERE upper(a.code) = upper(btrim(coalesce(_code,'')))
    AND a.citizen_id = regexp_replace(coalesce(_citizen_id,''), '\s', '', 'g');
  IF NOT FOUND THEN RAISE EXCEPTION 'APPLICATION_NOT_FOUND'; END IF;

  UPDATE public.training_payments p
  SET payer_note = left(coalesce(_payer_note,''), 300)
  WHERE p.application_id = v_app.id AND p.status = 'PENDING';

  RETURN QUERY
  SELECT p.status::text, p.reference_code FROM public.training_payments p
  WHERE p.application_id = v_app.id ORDER BY p.created_at DESC LIMIT 1;
END; $$;

REVOKE ALL ON FUNCTION public.training_declare_payment(text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_declare_payment(text,text,text) TO anon, authenticated;

-- 10. Staff: confirm payment
CREATE OR REPLACE FUNCTION public.training_confirm_payment(_application_id uuid, _external_id text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_app public.training_applications%ROWTYPE;
BEGIN
  SELECT * INTO v_app FROM public.training_applications WHERE id = _application_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'APPLICATION_NOT_FOUND'; END IF;
  IF NOT public.has_permission_in_tenant('training.enrollment.manage', v_app.tenant_id) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  UPDATE public.training_payments
  SET status = 'PAID', paid_at = now(), confirmed_by = auth.uid(),
      external_id = coalesce(_external_id, external_id)
  WHERE application_id = _application_id AND status <> 'PAID';

  UPDATE public.training_applications
  SET status = 'PAID'
  WHERE id = _application_id AND status IN ('SUBMITTED','PENDING_PAYMENT');
END; $$;

REVOKE ALL ON FUNCTION public.training_confirm_payment(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_confirm_payment(uuid,text) TO authenticated;

-- 11. Staff: approve application -> create/match student + enrollment
CREATE OR REPLACE FUNCTION public.training_approve_application(_application_id uuid, _review_note text DEFAULT NULL)
RETURNS TABLE(student_id uuid, enrollment_id uuid)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_app public.training_applications%ROWTYPE;
  v_student uuid;
  v_enroll uuid;
  v_paid boolean;
BEGIN
  SELECT * INTO v_app FROM public.training_applications WHERE id = _application_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'APPLICATION_NOT_FOUND'; END IF;
  IF NOT public.has_permission_in_tenant('training.enrollment.manage', v_app.tenant_id) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF v_app.status IN ('APPROVED','REJECTED','CANCELLED') THEN
    RAISE EXCEPTION 'INVALID_STATUS';
  END IF;
  IF v_app.contract_required AND NOT v_app.contract_signed THEN
    RAISE EXCEPTION 'CONTRACT_REQUIRED';
  END IF;

  IF coalesce(v_app.fee_amount,0) > 0 THEN
    SELECT EXISTS(SELECT 1 FROM public.training_payments p WHERE p.application_id = v_app.id AND p.status = 'PAID') INTO v_paid;
    IF NOT v_paid THEN RAISE EXCEPTION 'PAYMENT_REQUIRED'; END IF;
  END IF;

  SELECT s.id INTO v_student FROM public.training_students s
  WHERE s.tenant_id = v_app.tenant_id AND s.citizen_id = v_app.citizen_id LIMIT 1;

  IF v_student IS NULL THEN
    INSERT INTO public.training_students(
      tenant_id, code, full_name, citizen_id, date_of_birth, gender, email, phone, job_title, status
    ) VALUES (
      v_app.tenant_id,
      'HV-' || to_char(now(),'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,5)),
      v_app.full_name, v_app.citizen_id, v_app.date_of_birth, v_app.gender,
      v_app.email, v_app.phone, v_app.job_title, 'ACTIVE'
    ) RETURNING id INTO v_student;
  END IF;

  SELECT e.id INTO v_enroll FROM public.training_enrollments e
  WHERE e.class_id = v_app.class_id AND e.student_id = v_student LIMIT 1;

  IF v_enroll IS NULL THEN
    INSERT INTO public.training_enrollments(tenant_id, class_id, student_id, status, enrolled_at)
    VALUES (v_app.tenant_id, v_app.class_id, v_student, 'ENROLLED', now())
    RETURNING id INTO v_enroll;
  END IF;

  UPDATE public.training_applications
  SET status = 'APPROVED', student_id = v_student, enrollment_id = v_enroll,
      reviewed_at = now(), reviewed_by = auth.uid(), review_note = coalesce(_review_note, review_note)
  WHERE id = _application_id;

  RETURN QUERY SELECT v_student, v_enroll;
END; $$;

REVOKE ALL ON FUNCTION public.training_approve_application(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_approve_application(uuid,text) TO authenticated;

-- 12. Staff: reject
CREATE OR REPLACE FUNCTION public.training_reject_application(_application_id uuid, _review_note text)
RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tenant uuid;
BEGIN
  SELECT tenant_id INTO v_tenant FROM public.training_applications WHERE id = _application_id;
  IF v_tenant IS NULL THEN RAISE EXCEPTION 'APPLICATION_NOT_FOUND'; END IF;
  IF NOT public.has_permission_in_tenant('training.enrollment.manage', v_tenant) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  UPDATE public.training_applications
  SET status = 'REJECTED', reviewed_at = now(), reviewed_by = auth.uid(), review_note = _review_note
  WHERE id = _application_id;
END; $$;

REVOKE ALL ON FUNCTION public.training_reject_application(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_reject_application(uuid,text) TO authenticated;