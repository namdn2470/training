-- Migration: 20260827072423_7737b614-bbf7-4bb2-b099-b6033a8b3b8f
-- Purpose: mở rộng cấu hình lớp học và hồ sơ học viên
-- Scope: training_class_tier1_configuration
-- Risk: LOW
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: platform-team
-- Related stage: BE-1.7
-- Verification: supabase/tests/sql/095_training_crud_flows.sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

ALTER TYPE public.training_class_status ADD VALUE IF NOT EXISTS 'CLOSED';

ALTER TABLE public.training_classes
  ADD COLUMN IF NOT EXISTS specialty_code text,
  ADD COLUMN IF NOT EXISTS min_quota integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS schedule_note text,
  ADD COLUMN IF NOT EXISTS required_documents text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS lead_lecturer_id uuid REFERENCES public.training_lecturers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS contract_template_id uuid REFERENCES public.training_certificate_templates(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS certificate_template_id uuid REFERENCES public.training_certificate_templates(id) ON DELETE SET NULL;

ALTER TABLE public.training_applications
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS internal_note text,
  ADD COLUMN IF NOT EXISTS attachments jsonb NOT NULL DEFAULT '[]'::jsonb;

DROP FUNCTION IF EXISTS public.training_public_open_classes();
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
    AND c.status::text = 'OPEN'
    AND (c.registration_deadline IS NULL OR c.registration_deadline >= current_date)
  ORDER BY c.start_date NULLS LAST, c.name
  LIMIT 100;
$function$;

REVOKE ALL ON FUNCTION public.training_public_open_classes() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_public_open_classes() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.training_submit_application(
  _class_id uuid, _applicant_type text, _full_name text, _citizen_id text,
  _date_of_birth date, _gender text, _email text, _phone text,
  _organization text, _job_title text, _note text,
  _address text DEFAULT NULL, _internal_note text DEFAULT NULL,
  _attachments jsonb DEFAULT '[]'::jsonb
)
RETURNS TABLE(application_code text, status text, fee_amount numeric, payment_reference text, provider text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
  v_cid text := regexp_replace(coalesce(_citizen_id,''), '\s', '', 'g');
BEGIN
  IF length(btrim(coalesce(_full_name,''))) < 2 THEN
    RAISE EXCEPTION 'INVALID_NAME';
  END IF;
  IF v_cid !~ '^[0-9]{9,12}$' THEN
    RAISE EXCEPTION 'INVALID_CITIZEN_ID';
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
    WHERE a.class_id = _class_id AND a.citizen_id = v_cid
      AND a.status NOT IN ('REJECTED','CANCELLED')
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
    nullif(_gender,'')::public.training_gender, nullif(_email,''), nullif(_phone,''),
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

REVOKE ALL ON FUNCTION public.training_submit_application(uuid, text, text, text, date, text, text, text, text, text, text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_submit_application(uuid, text, text, text, date, text, text, text, text, text, text, text, text, jsonb) TO anon, authenticated, service_role;