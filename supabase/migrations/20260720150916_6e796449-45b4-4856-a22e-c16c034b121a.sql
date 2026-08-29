
ALTER TABLE public.idp_assignments
  ADD COLUMN IF NOT EXISTS approved_by uuid,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejected_by uuid,
  ADD COLUMN IF NOT EXISTS rejected_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejection_reason text;

ALTER TABLE public.idp_assignments
  ALTER COLUMN status SET DEFAULT 'PENDING_APPROVAL'::public.idp_assignment_status;

CREATE OR REPLACE FUNCTION public.idp_recalc_progress(p_assignment_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_total int; v_done int; v_pct int; v_status public.idp_assignment_status;
BEGIN
  SELECT status INTO v_status FROM public.idp_assignments WHERE id = p_assignment_id;
  SELECT count(*), count(*) FILTER (WHERE status = 'COMPLETED') INTO v_total, v_done
    FROM public.idp_assignment_items WHERE assignment_id = p_assignment_id;
  IF v_total = 0 THEN v_pct := 0; ELSE v_pct := (v_done * 100) / v_total; END IF;

  IF v_status IN ('PENDING_APPROVAL','REJECTED','CANCELLED') THEN
    UPDATE public.idp_assignments SET progress_pct = v_pct WHERE id = p_assignment_id;
    RETURN;
  END IF;

  UPDATE public.idp_assignments
     SET progress_pct = v_pct,
         status = CASE
           WHEN v_pct >= 100 THEN 'COMPLETED'::public.idp_assignment_status
           WHEN due_date IS NOT NULL AND due_date < now()::date AND v_pct < 100 THEN 'OVERDUE'::public.idp_assignment_status
           ELSE 'IN_PROGRESS'::public.idp_assignment_status
         END
   WHERE id = p_assignment_id;
END $$;
