-- Migration: training_auto_approve_on_payment
-- Purpose: tự động ghi danh & duyệt hồ sơ khi thanh toán online thành công
-- Scope: training_registration
-- Risk: MEDIUM
-- Backward compatible: YES
-- Author: platform-team
-- Rollback strategy: forward-fix migration

CREATE OR REPLACE FUNCTION public.training_auto_enroll_application(_application_id uuid, _note text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_app public.training_applications%ROWTYPE;
  v_student uuid;
  v_enroll uuid;
BEGIN
  SELECT * INTO v_app FROM public.training_applications WHERE id = _application_id FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  IF v_app.status IN ('APPROVED','REJECTED','CANCELLED') THEN RETURN; END IF;

  IF v_app.contract_required AND NOT v_app.contract_signed THEN
    UPDATE public.training_applications
       SET contract_signed = true,
           contract_note = coalesce(nullif(contract_note, ''), 'Tự động xác nhận khi thanh toán online'),
           updated_at = now()
     WHERE id = v_app.id;
  END IF;

  SELECT s.id INTO v_student FROM public.training_students s
   WHERE s.tenant_id = v_app.tenant_id
     AND (
       (v_app.citizen_id IS NOT NULL AND s.citizen_id = v_app.citizen_id)
       OR (v_app.citizen_id IS NULL AND v_app.phone IS NOT NULL AND s.phone = v_app.phone)
     )
   LIMIT 1;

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
     SET status = 'APPROVED',
         student_id = v_student,
         enrollment_id = v_enroll,
         reviewed_at = now(),
         review_note = coalesce(nullif(review_note,''), coalesce(_note, 'Tự động duyệt sau khi thanh toán trực tuyến')),
         updated_at = now()
   WHERE id = v_app.id;
END;
$$;

REVOKE ALL ON FUNCTION public.training_auto_enroll_application(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_auto_enroll_application(uuid, text) TO service_role;

-- Trigger: mọi khoản thanh toán chuyển sang PAID sẽ tự động duyệt hồ sơ
CREATE OR REPLACE FUNCTION public.training_payment_auto_approve()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'PAID' AND (TG_OP = 'INSERT' OR coalesce(OLD.status::text,'') <> 'PAID') THEN
    PERFORM public.training_auto_enroll_application(NEW.application_id, NULL);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_training_payment_auto_approve ON public.training_payments;
CREATE TRIGGER trg_training_payment_auto_approve
AFTER INSERT OR UPDATE OF status ON public.training_payments
FOR EACH ROW EXECUTE FUNCTION public.training_payment_auto_approve();

-- Hồ sơ miễn phí: tự duyệt ngay khi nộp
CREATE OR REPLACE FUNCTION public.training_application_auto_approve_free()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF coalesce(NEW.fee_amount, 0) <= 0 AND NEW.status = 'SUBMITTED' THEN
    PERFORM public.training_auto_enroll_application(NEW.id, 'Tự động duyệt (khóa học miễn phí)');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_training_application_auto_approve_free ON public.training_applications;
CREATE TRIGGER trg_training_application_auto_approve_free
AFTER INSERT ON public.training_applications
FOR EACH ROW EXECUTE FUNCTION public.training_application_auto_approve_free();

-- Cổng ghi nhận thanh toán trực tuyến (gọi từ webhook đã xác thực chữ ký)
CREATE OR REPLACE FUNCTION public.training_payment_mark_paid(
  _reference_code text,
  _external_id text DEFAULT NULL,
  _amount numeric DEFAULT NULL,
  _provider text DEFAULT NULL
)
RETURNS TABLE(application_code text, status text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pay public.training_payments%ROWTYPE;
  v_app public.training_applications%ROWTYPE;
BEGIN
  SELECT * INTO v_pay FROM public.training_payments p
   WHERE upper(p.reference_code) = upper(btrim(coalesce(_reference_code,'')))
   ORDER BY p.created_at DESC LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'PAYMENT_NOT_FOUND'; END IF;

  IF _amount IS NOT NULL AND v_pay.amount IS NOT NULL AND _amount < v_pay.amount THEN
    RAISE EXCEPTION 'AMOUNT_MISMATCH';
  END IF;

  IF v_pay.status <> 'PAID' THEN
    UPDATE public.training_payments
       SET status = 'PAID',
           paid_at = now(),
           external_id = coalesce(_external_id, external_id),
           provider = coalesce(nullif(_provider,'')::public.training_payment_provider, provider),
           updated_at = now()
     WHERE id = v_pay.id;
  END IF;

  SELECT * INTO v_app FROM public.training_applications WHERE id = v_pay.application_id;
  RETURN QUERY SELECT v_app.code, (SELECT a.status::text FROM public.training_applications a WHERE a.id = v_app.id);
END;
$$;

REVOKE ALL ON FUNCTION public.training_payment_mark_paid(text, text, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_payment_mark_paid(text, text, numeric, text) TO service_role;