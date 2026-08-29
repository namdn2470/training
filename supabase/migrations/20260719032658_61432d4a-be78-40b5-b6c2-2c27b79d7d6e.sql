
CREATE TABLE public.training_attendance_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  attendance_id UUID REFERENCES public.training_attendance(id) ON DELETE SET NULL,
  enrollment_id UUID NOT NULL REFERENCES public.training_enrollments(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.training_classes(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.training_students(id) ON DELETE CASCADE,
  session_number INTEGER NOT NULL,
  session_date DATE,
  action TEXT NOT NULL CHECK (action IN ('created','updated','deleted')),
  previous_status public.training_attendance_status,
  new_status public.training_attendance_status,
  previous_note TEXT,
  new_note TEXT,
  actor_id UUID,
  actor_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX training_attendance_history_class_idx ON public.training_attendance_history (tenant_id, class_id, session_number, created_at DESC);
CREATE INDEX training_attendance_history_enroll_idx ON public.training_attendance_history (enrollment_id, created_at DESC);

GRANT SELECT, INSERT ON public.training_attendance_history TO authenticated;
GRANT ALL ON public.training_attendance_history TO service_role;

ALTER TABLE public.training_attendance_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tr_att_hist_read" ON public.training_attendance_history
  FOR SELECT TO authenticated
  USING (public.has_permission_in_tenant('training.attendance.read', tenant_id));

CREATE POLICY "tr_att_hist_ins" ON public.training_attendance_history
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission_in_tenant('training.attendance.manage', tenant_id));
