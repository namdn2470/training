-- Migration: training_one_step_application_approval
-- Purpose: rút gọn luồng duyệt hồ sơ — tự động xác nhận hợp đồng và ghi nhận thanh toán khi duyệt & ghi danh
-- Scope: training_registration
-- Risk: LOW
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: platform-team
-- Related stage: BE-1.7
-- Verification: src/data/adapters/mock/mock-training-registration.repository.test.ts
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

CREATE OR REPLACE FUNCTION public.training_approve_application(_application_id uuid, _review_note text DEFAULT NULL)
RETURNS TABLE(student_id uuid, enrollment_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  -- Auto-confirm contract when required (one-step approval flow)
  IF v_app.contract_required AND NOT v_app.contract_signed THEN
    UPDATE public.training_applications
    SET contract_signed = true,
        contract_note = coalesce(nullif(contract_note, ''), 'Tự động xác nhận khi duyệt ghi danh'),
        updated_at = now()
    WHERE id = v_app.id;
  END IF;

  -- Auto-confirm payment when the class has a fee and nothing is paid yet
  IF coalesce(v_app.fee_amount, 0) > 0 THEN
    SELECT EXISTS(SELECT 1 FROM public.training_payments p WHERE p.application_id = v_app.id AND p.status = 'PAID') INTO v_paid;
    IF NOT v_paid THEN
      INSERT INTO public.training_payments(
        tenant_id, application_id, provider, amount, status, reference_code,
        external_id, payer_note, paid_at, confirmed_by
      ) VALUES (
        v_app.tenant_id, v_app.id, 'VIETQR', v_app.fee_amount, 'PAID',
        'AUTO-' || v_app.code,
        NULL, 'Tự động ghi nhận khi duyệt ghi danh', now(), auth.uid()
      );
    END IF;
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
END;
$$;