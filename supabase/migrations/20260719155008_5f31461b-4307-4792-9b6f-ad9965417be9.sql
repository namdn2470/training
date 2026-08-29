
-- Activity change history table
CREATE TABLE public.referral_activity_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  activity_id UUID NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('CREATE','UPDATE','DELETE')),
  actor_id UUID,
  changes JSONB NOT NULL DEFAULT '{}'::jsonb,
  snapshot JSONB,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.referral_activity_history TO authenticated;
GRANT ALL ON public.referral_activity_history TO service_role;

ALTER TABLE public.referral_activity_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "history_select_tenant" ON public.referral_activity_history
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = auth.uid() AND om.tenant_id = referral_activity_history.tenant_id
  )
);

CREATE POLICY "history_insert_tenant" ON public.referral_activity_history
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = auth.uid() AND om.tenant_id = referral_activity_history.tenant_id
  )
);

CREATE INDEX idx_ref_act_history_activity ON public.referral_activity_history(activity_id, changed_at DESC);
CREATE INDEX idx_ref_act_history_tenant ON public.referral_activity_history(tenant_id, changed_at DESC);

-- Trigger to log activity mutations
CREATE OR REPLACE FUNCTION public.log_referral_activity_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_changes JSONB := '{}'::jsonb;
  v_actor UUID := auth.uid();
  v_fields TEXT[] := ARRAY['title','description','activity_type','activity_date','location','performer','status','plan_id','goal_id','unit_id'];
  v_field TEXT;
  v_old JSONB;
  v_new JSONB;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.referral_activity_history(tenant_id, activity_id, action, actor_id, changes, snapshot)
    VALUES (NEW.tenant_id, NEW.id, 'CREATE', COALESCE(NEW.created_by, v_actor), '{}'::jsonb, to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    v_old := to_jsonb(OLD);
    v_new := to_jsonb(NEW);
    FOREACH v_field IN ARRAY v_fields LOOP
      IF (v_old -> v_field) IS DISTINCT FROM (v_new -> v_field) THEN
        v_changes := v_changes || jsonb_build_object(v_field, jsonb_build_object('from', v_old -> v_field, 'to', v_new -> v_field));
      END IF;
    END LOOP;
    IF v_changes <> '{}'::jsonb THEN
      INSERT INTO public.referral_activity_history(tenant_id, activity_id, action, actor_id, changes)
      VALUES (NEW.tenant_id, NEW.id, 'UPDATE', COALESCE(NEW.updated_by, v_actor), v_changes);
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.referral_activity_history(tenant_id, activity_id, action, actor_id, changes, snapshot)
    VALUES (OLD.tenant_id, OLD.id, 'DELETE', v_actor, '{}'::jsonb, to_jsonb(OLD));
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_referral_activity_history
AFTER INSERT OR UPDATE OR DELETE ON public.referral_activities
FOR EACH ROW EXECUTE FUNCTION public.log_referral_activity_changes();

-- Log goal link changes
CREATE OR REPLACE FUNCTION public.log_referral_activity_goal_link()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.referral_activity_history(tenant_id, activity_id, action, actor_id, changes)
    VALUES (NEW.tenant_id, NEW.activity_id, 'UPDATE', v_actor,
      jsonb_build_object('goal_link', jsonb_build_object('added', NEW.goal_id)));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.referral_activity_history(tenant_id, activity_id, action, actor_id, changes)
    VALUES (OLD.tenant_id, OLD.activity_id, 'UPDATE', v_actor,
      jsonb_build_object('goal_link', jsonb_build_object('removed', OLD.goal_id)));
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_referral_activity_goal_history
AFTER INSERT OR DELETE ON public.referral_activity_goals
FOR EACH ROW EXECUTE FUNCTION public.log_referral_activity_goal_link();
