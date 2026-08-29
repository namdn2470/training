
-- Auto-complete IDP items when training outcomes are recorded.

CREATE OR REPLACE FUNCTION public.idp_autocomplete_from_training_result()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_class_id uuid;
  v_student_id uuid;
  v_email text;
  v_user_id uuid;
BEGIN
  IF NEW.passed IS DISTINCT FROM true THEN
    RETURN NEW;
  END IF;

  SELECT class_id, student_id INTO v_class_id, v_student_id
  FROM public.training_enrollments WHERE id = NEW.enrollment_id;
  IF v_class_id IS NULL THEN RETURN NEW; END IF;

  SELECT email INTO v_email FROM public.training_students WHERE id = v_student_id;
  IF v_email IS NULL THEN RETURN NEW; END IF;

  SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(v_email) LIMIT 1;
  IF v_user_id IS NULL THEN RETURN NEW; END IF;

  UPDATE public.idp_assignment_items ai
  SET status = 'COMPLETED',
      completed_at = COALESCE(ai.completed_at, now()),
      source_enrollment_id = NEW.enrollment_id
  FROM public.idp_template_items ti,
       public.idp_assignments a
  WHERE ai.template_item_id = ti.id
    AND ai.assignment_id = a.id
    AND a.user_id = v_user_id
    AND ti.ref_kind = 'COURSE'
    AND ti.ref_id = v_class_id
    AND ai.status <> 'COMPLETED';

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_idp_autocomplete_from_result ON public.training_results;
CREATE TRIGGER trg_idp_autocomplete_from_result
AFTER INSERT OR UPDATE OF passed ON public.training_results
FOR EACH ROW EXECUTE FUNCTION public.idp_autocomplete_from_training_result();


CREATE OR REPLACE FUNCTION public.idp_autocomplete_from_certificate()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_class_id uuid;
  v_student_id uuid;
  v_email text;
  v_user_id uuid;
BEGIN
  IF NEW.revoked_at IS NOT NULL THEN
    RETURN NEW;
  END IF;

  SELECT class_id, student_id INTO v_class_id, v_student_id
  FROM public.training_enrollments WHERE id = NEW.enrollment_id;
  IF v_class_id IS NULL THEN RETURN NEW; END IF;

  SELECT email INTO v_email FROM public.training_students WHERE id = v_student_id;
  IF v_email IS NULL THEN RETURN NEW; END IF;

  SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(v_email) LIMIT 1;
  IF v_user_id IS NULL THEN RETURN NEW; END IF;

  UPDATE public.idp_assignment_items ai
  SET status = 'COMPLETED',
      completed_at = COALESCE(ai.completed_at, NEW.issued_at, now()),
      source_certificate_id = NEW.id,
      source_enrollment_id = COALESCE(ai.source_enrollment_id, NEW.enrollment_id)
  FROM public.idp_template_items ti,
       public.idp_assignments a
  WHERE ai.template_item_id = ti.id
    AND ai.assignment_id = a.id
    AND a.user_id = v_user_id
    AND ti.ref_kind IN ('COURSE','CERTIFICATE')
    AND ti.ref_id = v_class_id
    AND ai.status <> 'COMPLETED';

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_idp_autocomplete_from_cert ON public.training_certificates;
CREATE TRIGGER trg_idp_autocomplete_from_cert
AFTER INSERT OR UPDATE ON public.training_certificates
FOR EACH ROW EXECUTE FUNCTION public.idp_autocomplete_from_certificate();


-- Backfill for existing passed results and issued certificates.
INSERT INTO public.idp_assignment_items (assignment_id, template_item_id, status, completed_at, source_enrollment_id)
SELECT ai.assignment_id, ai.template_item_id, 'COMPLETED', now(), r.enrollment_id
FROM public.training_results r
JOIN public.training_enrollments e ON e.id = r.enrollment_id
JOIN public.training_students s ON s.id = e.student_id
JOIN auth.users u ON lower(u.email) = lower(s.email)
JOIN public.idp_assignments a ON a.user_id = u.id
JOIN public.idp_template_items ti ON ti.template_id = a.template_id
  AND ti.ref_kind = 'COURSE' AND ti.ref_id = e.class_id
JOIN public.idp_assignment_items ai ON ai.assignment_id = a.id AND ai.template_item_id = ti.id
WHERE r.passed = true AND ai.status <> 'COMPLETED'
ON CONFLICT DO NOTHING;

UPDATE public.idp_assignment_items ai
SET status = 'COMPLETED',
    completed_at = COALESCE(ai.completed_at, now()),
    source_enrollment_id = COALESCE(ai.source_enrollment_id, r.enrollment_id)
FROM public.training_results r
JOIN public.training_enrollments e ON e.id = r.enrollment_id
JOIN public.training_students s ON s.id = e.student_id
JOIN auth.users u ON lower(u.email) = lower(s.email)
JOIN public.idp_assignments a ON a.user_id = u.id
JOIN public.idp_template_items ti ON ti.template_id = a.template_id
  AND ti.ref_kind = 'COURSE' AND ti.ref_id = e.class_id
WHERE ai.assignment_id = a.id
  AND ai.template_item_id = ti.id
  AND r.passed = true
  AND ai.status <> 'COMPLETED';
