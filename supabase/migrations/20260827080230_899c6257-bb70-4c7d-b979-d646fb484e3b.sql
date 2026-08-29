-- Migration: training_applications_optional_citizen_id
-- Purpose: cho phép hồ sơ đăng ký không bắt buộc CCCD; tra cứu bằng số điện thoại
-- Scope: training_registration
-- Risk: LOW
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: platform-team
-- Related stage: BE-1.7
-- Verification: src/data/adapters/mock/mock-training-registration.repository.test.ts
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

-- Allow applications without a citizen ID; phone becomes the lookup credential
ALTER TABLE public.training_applications ALTER COLUMN citizen_id DROP NOT NULL;

CREATE OR REPLACE FUNCTION public.training_submit_application(_class_id uuid, _applicant_type text, _full_name text, _citizen_id text, _date_of_birth date, _gender text, _email text, _phone text, _organization text, _job_title text, _note text, _address text DEFAULT NULL::text, _internal_note text DEFAULT NULL::text, _attachments jsonb DEFAULT '[]'::jsonb)
 RETURNS TABLE(application_code text, status text, fee_amount numeric, payment_reference text, provider text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_class public.training_classes%ROWTYPE;
  v_type public.training_applicant_type;
  v_code text;
  v_app_id uuid;
  v_status public.training_application_status;
  v_ref text;
  v_fee numeric;
  v_contract boolean;
  v_tier public.training_class_fees%ROWTYPE;
  v_cid text := nullif(regexp_replace(coalesce(_citizen_id,''), '\s', '', 'g'), '');
  v_phone text := regexp_replace(coalesce(_phone,''), '\s', '', 'g');
BEGIN
  IF length(btrim(coalesce(_full_name,''))) < 2 THEN
    RAISE EXCEPTION 'INVALID_NAME';
  END IF;
  IF v_cid IS NOT NULL AND v_cid !~ '^[0-9]{9,12}$' THEN
    RAISE EXCEPTION 'INVALID_CITIZEN_ID';
  END IF;
  IF v_phone !~ '^\+?[0-9]{8,15}$' THEN
    RAISE EXCEPTION 'INVALID_PHONE';
  END IF;

  SELECT * INTO v_class FROM public.training_classes WHERE id = _class_id;
  IF NOT FOUND OR v_class.public_registration = false OR v_class.status::text <> 'OPEN' THEN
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
    WHERE a.class_id = _class_id
      AND a.status NOT IN ('REJECTED','CANCELLED')
      AND (
        regexp_replace(coalesce(a.phone,''), '\s', '', 'g') = v_phone
        OR (v_cid IS NOT NULL AND a.citizen_id = v_cid)
      )
  ) THEN
    RAISE EXCEPTION 'DUPLICATE_APPLICATION';
  END IF;

  SELECT * INTO v_tier FROM public.training_class_fees cf
  WHERE cf.class_id = _class_id AND cf.applicant_type = v_type;

  IF FOUND THEN
    v_fee := coalesce(v_tier.fee_amount, 0);
    v_contract := v_tier.contract_required;
  ELSE
    v_fee := coalesce(v_class.tuition_fee, 0);
    v_contract := (v_type = 'STAFF_FEE');
  END IF;

  v_code := 'APP-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''), 1, 6));
  v_status := CASE WHEN v_fee > 0 THEN 'PENDING_PAYMENT' ELSE 'SUBMITTED' END;

  INSERT INTO public.training_applications(
    tenant_id, class_id, code, applicant_type, full_name, citizen_id, date_of_birth,
    gender, email, phone, organization, job_title, note,
    contract_required, fee_amount, status, address, internal_note, attachments,
    missing_documents
  ) VALUES (
    v_class.tenant_id, _class_id, v_code, v_type, btrim(_full_name), v_cid, _date_of_birth,
    nullif(_gender,'')::public.training_gender, nullif(_email,''), v_phone,
    nullif(_organization,''), nullif(_job_title,''), nullif(_note,''),
    v_contract, v_fee, v_status, nullif(_address,''), nullif(_internal_note,''),
    coalesce(_attachments, '[]'::jsonb),
    coalesce(v_class.required_documents, '{}'::text[])
  ) RETURNING id INTO v_app_id;

  IF v_fee > 0 THEN
    v_ref := replace(v_code, 'APP-', 'HP');
    INSERT INTO public.training_payments(tenant_id, application_id, provider, amount, reference_code, status)
    VALUES (v_class.tenant_id, v_app_id, 'VIETQR', v_fee, v_ref, 'PENDING');
  END IF;

  RETURN QUERY SELECT v_code, v_status::text, v_fee, v_ref, 'VIETQR'::text;
END; $function$;

CREATE OR REPLACE FUNCTION public.training_track_application(_code text, _citizen_id text)
 RETURNS TABLE(code text, status text, full_name text, class_code text, class_name text, fee_amount numeric, contract_required boolean, contract_signed boolean, payment_status text, payment_reference text, paid_at timestamptz, review_note text, created_at timestamptz, tenant_name text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_key text := regexp_replace(coalesce(_citizen_id,''), '\s', '', 'g');
BEGIN
  RETURN QUERY
  SELECT a.code, a.status::text, a.full_name, c.code, c.name, a.fee_amount,
         a.contract_required, a.contract_signed,
         p.status::text, p.reference_code, p.paid_at,
         a.review_note, a.created_at, t.name
  FROM public.training_applications a
  JOIN public.training_classes c ON c.id = a.class_id
  JOIN public.tenants t ON t.id = a.tenant_id
  LEFT JOIN LATERAL (
    SELECT * FROM public.training_payments p
    WHERE p.application_id = a.id ORDER BY p.created_at DESC LIMIT 1
  ) p ON true
  WHERE upper(a.code) = upper(btrim(coalesce(_code,'')))
    AND (
      a.citizen_id = v_key
      OR regexp_replace(coalesce(a.phone,''), '\s', '', 'g') = v_key
    );
END; $function$;

CREATE OR REPLACE FUNCTION public.training_declare_payment(_code text, _citizen_id text, _payer_note text)
 RETURNS TABLE(payment_status text, reference_code text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_app public.training_applications%ROWTYPE;
  v_key text := regexp_replace(coalesce(_citizen_id,''), '\s', '', 'g');
BEGIN
  SELECT * INTO v_app FROM public.training_applications a
  WHERE upper(a.code) = upper(btrim(coalesce(_code,'')))
    AND (
      a.citizen_id = v_key
      OR regexp_replace(coalesce(a.phone,''), '\s', '', 'g') = v_key
    );
  IF NOT FOUND THEN RAISE EXCEPTION 'APPLICATION_NOT_FOUND'; END IF;

  UPDATE public.training_payments p
  SET payer_note = left(coalesce(_payer_note,''), 300)
  WHERE p.application_id = v_app.id AND p.status = 'PENDING';

  RETURN QUERY
  SELECT p.status::text, p.reference_code FROM public.training_payments p
  WHERE p.application_id = v_app.id ORDER BY p.created_at DESC LIMIT 1;
END; $function$;