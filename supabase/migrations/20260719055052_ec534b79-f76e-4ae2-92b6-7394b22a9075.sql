
CREATE TABLE public.training_results_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  result_id uuid,
  enrollment_id uuid NOT NULL,
  class_id uuid NOT NULL,
  student_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('created','updated','deleted','finalized','unfinalized')),
  previous_score numeric(5,2),
  new_score numeric(5,2),
  previous_grade training_result_grade,
  new_grade training_result_grade,
  previous_attendance_rate numeric(5,2),
  new_attendance_rate numeric(5,2),
  previous_passed boolean,
  new_passed boolean,
  previous_finalized_at timestamptz,
  new_finalized_at timestamptz,
  previous_note text,
  new_note text,
  actor_id uuid,
  actor_email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.training_results_history TO authenticated;
GRANT ALL ON public.training_results_history TO service_role;

ALTER TABLE public.training_results_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tr_res_hist_read" ON public.training_results_history
  FOR SELECT TO authenticated
  USING (has_permission_in_tenant('training.results.read', tenant_id));

CREATE POLICY "tr_res_hist_ins" ON public.training_results_history
  FOR INSERT TO authenticated
  WITH CHECK (has_permission_in_tenant('training.results.manage', tenant_id));

CREATE INDEX tr_res_hist_class_idx ON public.training_results_history(class_id, created_at DESC);
CREATE INDEX tr_res_hist_enroll_idx ON public.training_results_history(enrollment_id, created_at DESC);
