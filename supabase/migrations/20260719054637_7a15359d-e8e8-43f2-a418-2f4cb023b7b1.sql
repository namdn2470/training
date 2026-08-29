-- Enum for session status
DO $$ BEGIN
  CREATE TYPE public.training_session_status AS ENUM ('DRAFT','SCHEDULED','COMPLETED','CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE public.training_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.training_classes(id) ON DELETE CASCADE,
  lecturer_id UUID REFERENCES public.training_lecturers(id) ON DELETE SET NULL,
  facility_id UUID REFERENCES public.facilities(id) ON DELETE SET NULL,
  session_no INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  location TEXT,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  status public.training_session_status NOT NULL DEFAULT 'SCHEDULED',
  notes TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID,
  CONSTRAINT training_sessions_title_nonblank CHECK (btrim(title) <> ''),
  CONSTRAINT training_sessions_time_order CHECK (end_at > start_at),
  CONSTRAINT training_sessions_session_no_pos CHECK (session_no >= 1)
);

CREATE INDEX training_sessions_class_idx ON public.training_sessions (tenant_id, class_id, start_at);
CREATE INDEX training_sessions_lecturer_idx ON public.training_sessions (tenant_id, lecturer_id, start_at);
CREATE INDEX training_sessions_status_idx ON public.training_sessions (tenant_id, status, start_at);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_sessions TO authenticated;
GRANT ALL ON public.training_sessions TO service_role;

ALTER TABLE public.training_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tr_ses_read" ON public.training_sessions FOR SELECT TO authenticated
  USING (public.has_permission_in_tenant('training.class.read', tenant_id));
CREATE POLICY "tr_ses_ins" ON public.training_sessions FOR INSERT TO authenticated
  WITH CHECK (public.has_permission_in_tenant('training.class.manage', tenant_id));
CREATE POLICY "tr_ses_upd" ON public.training_sessions FOR UPDATE TO authenticated
  USING (public.has_permission_in_tenant('training.class.manage', tenant_id))
  WITH CHECK (public.has_permission_in_tenant('training.class.manage', tenant_id));
CREATE POLICY "tr_ses_del" ON public.training_sessions FOR DELETE TO authenticated
  USING (public.has_permission_in_tenant('training.class.manage', tenant_id));

CREATE TRIGGER training_sessions_touch BEFORE UPDATE ON public.training_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
