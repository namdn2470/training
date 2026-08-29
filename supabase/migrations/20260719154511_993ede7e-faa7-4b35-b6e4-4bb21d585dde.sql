-- Junction table for many-to-many activity <-> goal relationship
CREATE TABLE IF NOT EXISTS public.referral_activity_goals (
  activity_id UUID NOT NULL REFERENCES public.referral_activities(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES public.referral_plan_goals(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (activity_id, goal_id)
);

CREATE INDEX IF NOT EXISTS referral_activity_goals_goal_idx
  ON public.referral_activity_goals(goal_id);
CREATE INDEX IF NOT EXISTS referral_activity_goals_tenant_idx
  ON public.referral_activity_goals(tenant_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.referral_activity_goals TO authenticated;
GRANT ALL ON public.referral_activity_goals TO service_role;

ALTER TABLE public.referral_activity_goals ENABLE ROW LEVEL SECURITY;

-- Mirror the parent activity table's tenant scoping.
CREATE POLICY "activity_goals_select_same_tenant" ON public.referral_activity_goals
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.referral_activities a
      WHERE a.id = referral_activity_goals.activity_id
        AND a.tenant_id = referral_activity_goals.tenant_id
    )
  );

CREATE POLICY "activity_goals_write_same_tenant" ON public.referral_activity_goals
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.referral_activities a
      WHERE a.id = referral_activity_goals.activity_id
        AND a.tenant_id = referral_activity_goals.tenant_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.referral_activities a
      WHERE a.id = referral_activity_goals.activity_id
        AND a.tenant_id = referral_activity_goals.tenant_id
    )
  );

-- Backfill: migrate existing single goal_id links into the junction table.
INSERT INTO public.referral_activity_goals (activity_id, goal_id, tenant_id)
SELECT a.id, a.goal_id, a.tenant_id
FROM public.referral_activities a
WHERE a.goal_id IS NOT NULL
ON CONFLICT DO NOTHING;
