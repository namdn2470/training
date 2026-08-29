
CREATE TABLE public.referral_progress_overrides (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  plan_id UUID NOT NULL REFERENCES public.referral_plans(id) ON DELETE CASCADE,
  goal_id UUID NULL REFERENCES public.referral_plan_goals(id) ON DELETE CASCADE,
  scope TEXT NOT NULL CHECK (scope IN ('PLAN','GOAL')),
  previous_value NUMERIC NULL,
  new_value NUMERIC NULL,
  auto_value NUMERIC NULL,
  note TEXT NULL,
  actor_id UUID NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ref_prog_override_plan ON public.referral_progress_overrides(plan_id, changed_at DESC);
CREATE INDEX idx_ref_prog_override_tenant ON public.referral_progress_overrides(tenant_id);

GRANT SELECT, INSERT ON public.referral_progress_overrides TO authenticated;
GRANT ALL ON public.referral_progress_overrides TO service_role;

ALTER TABLE public.referral_progress_overrides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant read progress overrides"
ON public.referral_progress_overrides
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = auth.uid() AND om.tenant_id = referral_progress_overrides.tenant_id
  )
);

CREATE POLICY "tenant insert progress overrides"
ON public.referral_progress_overrides
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = auth.uid() AND om.tenant_id = referral_progress_overrides.tenant_id
  )
);
