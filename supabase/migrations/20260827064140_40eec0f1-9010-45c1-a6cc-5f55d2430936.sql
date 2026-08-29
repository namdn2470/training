-- Migration: 20260827071500_training_create_registration_form_config_fees
-- Purpose: Cho phép cấu hình trường form đăng ký và biểu học phí theo nhóm đối tượng cho từng lớp.
-- Scope: training
-- Risk: MEDIUM
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-2.1
-- Related stage: BE-2.1
-- Verification: supabase/tests/sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

-- 1. Form field configuration (per tenant)
CREATE TABLE IF NOT EXISTS public.training_registration_fields (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  field_key text NOT NULL,
  label text,
  help_text text,
  visible boolean NOT NULL DEFAULT true,
  required boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, field_key)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_registration_fields TO authenticated;
GRANT ALL ON public.training_registration_fields TO service_role;
ALTER TABLE public.training_registration_fields ENABLE ROW LEVEL SECURITY;

CREATE POLICY "regfield_read_staff" ON public.training_registration_fields
  FOR SELECT TO authenticated
  USING (public.has_permission_in_tenant('training.enrollment.read', tenant_id));

CREATE POLICY "regfield_write_staff" ON public.training_registration_fields
  FOR ALL TO authenticated
  USING (public.has_permission_in_tenant('training.enrollment.manage', tenant_id))
  WITH CHECK (public.has_permission_in_tenant('training.enrollment.manage', tenant_id));

DROP TRIGGER IF EXISTS trg_training_registration_fields_touch ON public.training_registration_fields;
CREATE TRIGGER trg_training_registration_fields_touch BEFORE UPDATE ON public.training_registration_fields
FOR EACH ROW EXECUTE FUNCTION public.training_touch_updated_at();

-- 2. Fee tiers per class + applicant type
CREATE TABLE IF NOT EXISTS public.training_class_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.training_classes(id) ON DELETE CASCADE,
  applicant_type public.training_applicant_type NOT NULL,
  fee_amount numeric(14,2) NOT NULL DEFAULT 0,
  contract_required boolean NOT NULL DEFAULT false,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (class_id, applicant_type)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_class_fees TO authenticated;
GRANT ALL ON public.training_class_fees TO service_role;
ALTER TABLE public.training_class_fees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "classfee_read_staff" ON public.training_class_fees
  FOR SELECT TO authenticated
  USING (public.has_permission_in_tenant('training.enrollment.read', tenant_id));

CREATE POLICY "classfee_write_staff" ON public.training_class_fees
  FOR ALL TO authenticated
  USING (public.has_permission_in_tenant('training.enrollment.manage', tenant_id))
  WITH CHECK (public.has_permission_in_tenant('training.enrollment.manage', tenant_id));

CREATE INDEX IF NOT EXISTS idx_training_class_fees_class ON public.training_class_fees(class_id);

DROP TRIGGER IF EXISTS trg_training_class_fees_touch ON public.training_class_fees;
CREATE TRIGGER trg_training_class_fees_touch BEFORE UPDATE ON public.training_class_fees
FOR EACH ROW EXECUTE FUNCTION public.training_touch_updated_at();

-- 3. Public: form + fee configuration for one open class
CREATE OR REPLACE FUNCTION public.training_public_registration_config(_class_id uuid)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_tenant uuid;
  v_fee numeric;
  v_fields jsonb;
  v_fees jsonb;
BEGIN
  SELECT c.tenant_id, coalesce(c.tuition_fee,0) INTO v_tenant, v_fee
  FROM public.training_classes c
  WHERE c.id = _class_id AND c.public_registration = true;
  IF v_tenant IS NULL THEN
    RETURN jsonb_build_object('fields', '[]'::jsonb, 'fees', '[]'::jsonb);
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
           'fieldKey', f.field_key,
           'label', f.label,
           'helpText', f.help_text,
           'visible', f.visible,
           'required', f.required,
           'sortOrder', f.sort_order
         ) ORDER BY f.sort_order, f.field_key), '[]'::jsonb)
  INTO v_fields
  FROM public.training_registration_fields f
  WHERE f.tenant_id = v_tenant;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
           'applicantType', cf.applicant_type::text,
           'feeAmount', cf.fee_amount,
           'contractRequired', cf.contract_required,
           'note', cf.note
         ) ORDER BY cf.applicant_type), '[]'::jsonb)
  INTO v_fees
  FROM public.training_class_fees cf
  WHERE cf.class_id = _class_id;

  RETURN jsonb_build_object('fields', v_fields, 'fees', v_fees, 'defaultFee', v_fee);
END; $$;

REVOKE ALL ON FUNCTION public.training_public_registration_config(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_public_registration_config(uuid) TO anon, authenticated;

-- 4. Submit application honours fee tiers per applicant type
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
    contract_required, fee_amount, status
  ) VALUES (
    v_class.tenant_id, _class_id, v_code, v_type, btrim(_full_name), v_cid, _date_of_birth,
    nullif(_gender,'')::public.training_gender, nullif(_email,''), nullif(_phone,''),
    nullif(_organization,''), nullif(_job_title,''), nullif(_note,''),
    v_contract, v_fee, v_status
  ) RETURNING id INTO v_app_id;

  IF v_fee > 0 THEN
    v_ref := replace(v_code, 'APP-', 'HP');
    INSERT INTO public.training_payments(tenant_id, application_id, provider, amount, reference_code, status)
    VALUES (v_class.tenant_id, v_app_id, 'VIETQR', v_fee, v_ref, 'PENDING');
  END IF;

  RETURN QUERY SELECT v_code, v_status::text, v_fee, v_ref, 'VIETQR'::text;
END; $$;

REVOKE ALL ON FUNCTION public.training_submit_application(uuid,text,text,text,date,text,text,text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_submit_application(uuid,text,text,text,date,text,text,text,text,text,text) TO anon, authenticated;

-- 5. Staff: adjust application fee before payment (review form)
CREATE OR REPLACE FUNCTION public.training_update_application_review(
  _application_id uuid,
  _fee_amount numeric DEFAULT NULL,
  _contract_required boolean DEFAULT NULL,
  _contract_note text DEFAULT NULL,
  _review_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_app public.training_applications%ROWTYPE; v_fee numeric;
BEGIN
  SELECT * INTO v_app FROM public.training_applications WHERE id = _application_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'APPLICATION_NOT_FOUND'; END IF;
  IF NOT public.has_permission_in_tenant('training.enrollment.manage', v_app.tenant_id) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF v_app.status IN ('APPROVED','REJECTED','CANCELLED') THEN
    RAISE EXCEPTION 'INVALID_STATUS';
  END IF;

  v_fee := coalesce(_fee_amount, v_app.fee_amount);
  IF v_fee < 0 THEN RAISE EXCEPTION 'INVALID_FEE'; END IF;

  UPDATE public.training_applications
  SET fee_amount = v_fee,
      contract_required = coalesce(_contract_required, contract_required),
      contract_note = coalesce(_contract_note, contract_note),
      review_note = coalesce(_review_note, review_note),
      status = CASE WHEN v_fee > 0 AND status = 'SUBMITTED' THEN 'PENDING_PAYMENT'
                    WHEN v_fee = 0 AND status = 'PENDING_PAYMENT' THEN 'SUBMITTED'
                    ELSE status END
  WHERE id = _application_id;

  IF v_fee > 0 THEN
    IF EXISTS (SELECT 1 FROM public.training_payments p WHERE p.application_id = _application_id AND p.status = 'PENDING') THEN
      UPDATE public.training_payments SET amount = v_fee
      WHERE application_id = _application_id AND status = 'PENDING';
    ELSIF NOT EXISTS (SELECT 1 FROM public.training_payments p WHERE p.application_id = _application_id AND p.status = 'PAID') THEN
      INSERT INTO public.training_payments(tenant_id, application_id, provider, amount, reference_code, status)
      VALUES (v_app.tenant_id, _application_id, 'VIETQR', v_fee, replace(v_app.code, 'APP-', 'HP'), 'PENDING');
    END IF;
  ELSE
    UPDATE public.training_payments SET status = 'CANCELLED'
    WHERE application_id = _application_id AND status = 'PENDING';
  END IF;
END; $$;

REVOKE ALL ON FUNCTION public.training_update_application_review(uuid,numeric,boolean,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_update_application_review(uuid,numeric,boolean,text,text) TO authenticated;