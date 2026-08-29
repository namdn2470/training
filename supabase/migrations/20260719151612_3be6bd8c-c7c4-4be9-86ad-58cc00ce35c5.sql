CREATE TABLE public.referral_plan_goals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.referral_plans(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_value NUMERIC,
  actual_value NUMERIC,
  unit_of_measure TEXT,
  deadline DATE,
  assignee TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','IN_PROGRESS','COMPLETED','CANCELLED')),
  progress_override_percent SMALLINT CHECK (progress_override_percent BETWEEN 0 AND 100),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.referral_plan_goals TO authenticated;
GRANT ALL ON public.referral_plan_goals TO service_role;

ALTER TABLE public.referral_plan_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ref_plan_goal_read" ON public.referral_plan_goals
  FOR SELECT TO authenticated
  USING (public.has_permission_in_tenant('referral.plan.read', tenant_id));

CREATE POLICY "ref_plan_goal_ins" ON public.referral_plan_goals
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission_in_tenant('referral.plan.manage', tenant_id));

CREATE POLICY "ref_plan_goal_upd" ON public.referral_plan_goals
  FOR UPDATE TO authenticated
  USING (public.has_permission_in_tenant('referral.plan.manage', tenant_id))
  WITH CHECK (public.has_permission_in_tenant('referral.plan.manage', tenant_id));

CREATE POLICY "ref_plan_goal_del" ON public.referral_plan_goals
  FOR DELETE TO authenticated
  USING (public.has_permission_in_tenant('referral.plan.manage', tenant_id));

CREATE INDEX idx_plan_goals_plan ON public.referral_plan_goals(plan_id);
CREATE INDEX idx_plan_goals_tenant ON public.referral_plan_goals(tenant_id);

CREATE TRIGGER update_referral_plan_goals_updated_at
  BEFORE UPDATE ON public.referral_plan_goals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.referral_plans
  ADD COLUMN IF NOT EXISTS progress_override_percent SMALLINT
  CHECK (progress_override_percent BETWEEN 0 AND 100);