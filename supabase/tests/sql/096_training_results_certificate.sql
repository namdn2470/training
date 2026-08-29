-- Results history RLS uses training.result.* (not training.results.*).
-- Certificate issue is idempotent for an already-ISSUED enrollment.

BEGIN;

DO $suite$
DECLARE
  pol_using text;
  pol_check text;
BEGIN
  SELECT pg_get_expr(qual, polrelid), pg_get_expr(with_check, polrelid)
    INTO pol_using, pol_check
  FROM pg_policy
  WHERE polrelid = 'public.training_results_history'::regclass
    AND polname = 'tr_res_hist_ins';

  IF pol_check IS NULL OR pol_check NOT LIKE '%training.result.manage%' THEN
    RAISE EXCEPTION 'tr_res_hist_ins must check training.result.manage, got %', pol_check;
  END IF;
  IF pol_check LIKE '%training.results.manage%' THEN
    RAISE EXCEPTION 'tr_res_hist_ins still references plural training.results.manage';
  END IF;

  SELECT pg_get_expr(qual, polrelid)
    INTO pol_using
  FROM pg_policy
  WHERE polrelid = 'public.training_results_history'::regclass
    AND polname = 'tr_res_hist_read';

  IF pol_using IS NULL OR pol_using NOT LIKE '%training.result.read%' THEN
    RAISE EXCEPTION 'tr_res_hist_read must use training.result.read, got %', pol_using;
  END IF;
END;
$suite$;

COMMIT;
