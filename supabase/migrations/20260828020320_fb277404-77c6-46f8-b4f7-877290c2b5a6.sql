ALTER TABLE public.training_applications
  ADD COLUMN IF NOT EXISTS citizen_issued_on date,
  ADD COLUMN IF NOT EXISTS citizen_issued_at text;

CREATE OR REPLACE FUNCTION public.training_submit_application(_class_id uuid, _applicant_type text, _full_name text, _citizen_id text, _date_of_birth date, _gender text, _email text, _phone text, _organization text, _job_title text, _note text, _address text DEFAULT NULL::text, _internal_note text DEFAULT NULL::text, _attachments jsonb DEFAULT '[]'::jsonb, _citizen_issued_on date DEFAULT NULL::date, _citizen_issued_at text DEFAULT NULL::text)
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
  IF NOT FOUND OR v_class.public_registration = false OR v_class.status::text NOT IN ('OPEN','IN_PROGRESS') THEN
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
    missing_documents, citizen_issued_on, citizen_issued_at
  ) VALUES (
    v_class.tenant_id, _class_id, v_code, v_type, btrim(_full_name), v_cid, _date_of_birth,
    nullif(_gender,'')::public.training_gender, nullif(_email,''), v_phone,
    nullif(_organization,''), nullif(_job_title,''), nullif(_note,''),
    v_contract, v_fee, v_status, nullif(_address,''), nullif(_internal_note,''),
    coalesce(_attachments, '[]'::jsonb),
    coalesce(v_class.required_documents, '{}'::text[]),
    _citizen_issued_on, nullif(_citizen_issued_at,'')
  ) RETURNING id INTO v_app_id;

  IF v_fee > 0 THEN
    v_ref := 'HP' || replace(v_code, 'APP-', '');
    INSERT INTO public.training_payments(tenant_id, application_id, provider, status, amount, reference_code)
    VALUES (v_class.tenant_id, v_app_id, 'VIETQR', 'PENDING', v_fee, v_ref);
  END IF;

  RETURN QUERY SELECT v_code, v_status::text, v_fee, v_ref, 'VIETQR'::text;
END;
$function$;

REVOKE ALL ON FUNCTION public.training_submit_application(uuid, text, text, text, date, text, text, text, text, text, text, text, text, jsonb, date, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_submit_application(uuid, text, text, text, date, text, text, text, text, text, text, text, text, jsonb, date, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.training_public_attach_document(_code text, _phone text, _name text, _path text, _size bigint, _document_key text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_app public.training_applications%ROWTYPE;
  v_phone text := regexp_replace(coalesce(_phone,''), '\s', '', 'g');
BEGIN
  SELECT * INTO v_app FROM public.training_applications a
   WHERE upper(a.code) = upper(btrim(coalesce(_code,'')))
     AND regexp_replace(coalesce(a.phone,''), '\s', '', 'g') = v_phone;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'APPLICATION_NOT_FOUND';
  END IF;
  IF _path IS NULL OR _path NOT LIKE ('public-intake/' || v_app.code || '/%') THEN
    RAISE EXCEPTION 'INVALID_PATH';
  END IF;

  UPDATE public.training_applications
     SET attachments = coalesce(attachments, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
           'name', coalesce(nullif(btrim(_name),''), 'tai-lieu'),
           'path', _path,
           'size', coalesce(_size, 0),
           'uploadedAt', to_char(now() AT TIME ZONE 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
           'documentKey', nullif(_document_key,'')
         ))
   WHERE id = v_app.id;
END;
$function$;

REVOKE ALL ON FUNCTION public.training_public_attach_document(text, text, text, text, bigint, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.training_public_attach_document(text, text, text, text, bigint, text) TO anon, authenticated;

DROP POLICY IF EXISTS "Public intake uploads" ON storage.objects;
CREATE POLICY "Public intake uploads"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    bucket_id = 'application-documents'
    AND (storage.foldername(name))[1] = 'public-intake'
  );