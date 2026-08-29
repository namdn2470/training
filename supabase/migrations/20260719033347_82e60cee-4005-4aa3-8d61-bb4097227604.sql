
-- BE-3.1: Referral domain schema

CREATE TYPE public.referral_unit_level    AS ENUM ('PROVINCIAL','DISTRICT','COMMUNE','HOSPITAL','OTHER');
CREATE TYPE public.referral_unit_status   AS ENUM ('ACTIVE','INACTIVE');
CREATE TYPE public.referral_plan_status   AS ENUM ('DRAFT','UPCOMING','ONGOING','COMPLETED','CANCELLED');
CREATE TYPE public.referral_activity_status AS ENUM ('PLANNED','IN_PROGRESS','COMPLETED','CANCELLED');
CREATE TYPE public.referral_activity_type AS ENUM ('SUPERVISION','TRAINING','CONSULTATION','TRANSFER','MEETING','OTHER');
CREATE TYPE public.referral_recommendation_status AS ENUM ('PENDING','PROCESSING','RESOLVED','OVERDUE','REJECTED');
CREATE TYPE public.referral_recommendation_priority AS ENUM ('LOW','MEDIUM','HIGH','URGENT');

-- 1. UNITS
CREATE TABLE public.referral_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  facility_id uuid REFERENCES public.facilities(id) ON DELETE SET NULL,
  code text NOT NULL,
  name text NOT NULL,
  short_name text,
  level public.referral_unit_level NOT NULL DEFAULT 'HOSPITAL',
  status public.referral_unit_status NOT NULL DEFAULT 'ACTIVE',
  parent_id uuid REFERENCES public.referral_units(id) ON DELETE SET NULL,
  address text, province_code text, contact_person text, phone text, email text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT referral_units_code_format CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  CONSTRAINT referral_units_name_nonblank CHECK (btrim(name) <> ''),
  UNIQUE (tenant_id, code),
  UNIQUE (tenant_id, id)
);
CREATE INDEX referral_units_tenant_status_idx ON public.referral_units(tenant_id, status);
CREATE INDEX referral_units_tenant_level_idx  ON public.referral_units(tenant_id, level);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.referral_units TO authenticated;
GRANT ALL ON public.referral_units TO service_role;
ALTER TABLE public.referral_units ENABLE ROW LEVEL SECURITY;

-- 2. PLANS
CREATE TABLE public.referral_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  unit_id uuid REFERENCES public.referral_units(id) ON DELETE SET NULL,
  code text NOT NULL,
  title text NOT NULL,
  description text,
  start_date date, end_date date,
  status public.referral_plan_status NOT NULL DEFAULT 'DRAFT',
  owner_user_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT referral_plans_code_format CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  CONSTRAINT referral_plans_title_nonblank CHECK (btrim(title) <> ''),
  CONSTRAINT referral_plans_date_order CHECK (start_date IS NULL OR end_date IS NULL OR end_date >= start_date),
  UNIQUE (tenant_id, code)
);
CREATE INDEX referral_plans_tenant_status_idx ON public.referral_plans(tenant_id, status);
CREATE INDEX referral_plans_tenant_unit_idx   ON public.referral_plans(tenant_id, unit_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.referral_plans TO authenticated;
GRANT ALL ON public.referral_plans TO service_role;
ALTER TABLE public.referral_plans ENABLE ROW LEVEL SECURITY;

-- 3. ACTIVITIES
CREATE TABLE public.referral_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES public.referral_plans(id) ON DELETE SET NULL,
  unit_id uuid REFERENCES public.referral_units(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  activity_type public.referral_activity_type NOT NULL DEFAULT 'SUPERVISION',
  activity_date date,
  location text,
  performer text,
  status public.referral_activity_status NOT NULL DEFAULT 'PLANNED',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT referral_activities_title_nonblank CHECK (btrim(title) <> '')
);
CREATE INDEX referral_activities_tenant_date_idx ON public.referral_activities(tenant_id, activity_date DESC);
CREATE INDEX referral_activities_tenant_plan_idx ON public.referral_activities(tenant_id, plan_id);
CREATE INDEX referral_activities_tenant_unit_idx ON public.referral_activities(tenant_id, unit_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.referral_activities TO authenticated;
GRANT ALL ON public.referral_activities TO service_role;
ALTER TABLE public.referral_activities ENABLE ROW LEVEL SECURITY;

-- 4. RECOMMENDATIONS
CREATE TABLE public.referral_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  unit_id uuid REFERENCES public.referral_units(id) ON DELETE SET NULL,
  plan_id uuid REFERENCES public.referral_plans(id) ON DELETE SET NULL,
  code text NOT NULL,
  title text NOT NULL,
  description text,
  priority public.referral_recommendation_priority NOT NULL DEFAULT 'MEDIUM',
  status public.referral_recommendation_status NOT NULL DEFAULT 'PENDING',
  issued_at date NOT NULL DEFAULT CURRENT_DATE,
  due_at date,
  resolved_at date,
  resolution_note text,
  assignee_user_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT referral_recs_code_format CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  CONSTRAINT referral_recs_title_nonblank CHECK (btrim(title) <> ''),
  CONSTRAINT referral_recs_date_order CHECK (due_at IS NULL OR due_at >= issued_at),
  UNIQUE (tenant_id, code)
);
CREATE INDEX referral_recs_tenant_status_idx ON public.referral_recommendations(tenant_id, status);
CREATE INDEX referral_recs_tenant_unit_idx   ON public.referral_recommendations(tenant_id, unit_id);
CREATE INDEX referral_recs_tenant_due_idx    ON public.referral_recommendations(tenant_id, due_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.referral_recommendations TO authenticated;
GRANT ALL ON public.referral_recommendations TO service_role;
ALTER TABLE public.referral_recommendations ENABLE ROW LEVEL SECURITY;

-- 5. WORKFLOW HISTORY (state transitions across plan/activity/recommendation)
CREATE TABLE public.referral_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  entity_type text NOT NULL CHECK (entity_type IN ('plan','activity','recommendation')),
  entity_id uuid NOT NULL,
  previous_status text,
  new_status text NOT NULL,
  note text,
  actor_id uuid,
  changed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX referral_status_history_entity_idx ON public.referral_status_history(tenant_id, entity_type, entity_id, changed_at DESC);
GRANT SELECT, INSERT ON public.referral_status_history TO authenticated;
GRANT ALL ON public.referral_status_history TO service_role;
ALTER TABLE public.referral_status_history ENABLE ROW LEVEL SECURITY;

-- ==================== RLS Policies ====================

-- units
CREATE POLICY ref_unit_read ON public.referral_units FOR SELECT TO authenticated USING (public.has_permission_in_tenant('referral.unit.read', tenant_id));
CREATE POLICY ref_unit_ins  ON public.referral_units FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('referral.unit.manage', tenant_id));
CREATE POLICY ref_unit_upd  ON public.referral_units FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('referral.unit.manage', tenant_id)) WITH CHECK (public.has_permission_in_tenant('referral.unit.manage', tenant_id));
CREATE POLICY ref_unit_del  ON public.referral_units FOR DELETE TO authenticated USING (public.has_permission_in_tenant('referral.unit.manage', tenant_id));

-- plans
CREATE POLICY ref_plan_read ON public.referral_plans FOR SELECT TO authenticated USING (public.has_permission_in_tenant('referral.plan.read', tenant_id));
CREATE POLICY ref_plan_ins  ON public.referral_plans FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('referral.plan.manage', tenant_id));
CREATE POLICY ref_plan_upd  ON public.referral_plans FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('referral.plan.manage', tenant_id)) WITH CHECK (public.has_permission_in_tenant('referral.plan.manage', tenant_id));
CREATE POLICY ref_plan_del  ON public.referral_plans FOR DELETE TO authenticated USING (public.has_permission_in_tenant('referral.plan.manage', tenant_id));

-- activities
CREATE POLICY ref_act_read ON public.referral_activities FOR SELECT TO authenticated USING (public.has_permission_in_tenant('referral.activity.read', tenant_id));
CREATE POLICY ref_act_ins  ON public.referral_activities FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('referral.activity.manage', tenant_id));
CREATE POLICY ref_act_upd  ON public.referral_activities FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('referral.activity.manage', tenant_id)) WITH CHECK (public.has_permission_in_tenant('referral.activity.manage', tenant_id));
CREATE POLICY ref_act_del  ON public.referral_activities FOR DELETE TO authenticated USING (public.has_permission_in_tenant('referral.activity.manage', tenant_id));

-- recommendations
CREATE POLICY ref_rec_read ON public.referral_recommendations FOR SELECT TO authenticated USING (public.has_permission_in_tenant('referral.recommendation.read', tenant_id));
CREATE POLICY ref_rec_ins  ON public.referral_recommendations FOR INSERT TO authenticated WITH CHECK (public.has_permission_in_tenant('referral.recommendation.manage', tenant_id));
CREATE POLICY ref_rec_upd  ON public.referral_recommendations FOR UPDATE TO authenticated USING (public.has_permission_in_tenant('referral.recommendation.manage', tenant_id)) WITH CHECK (public.has_permission_in_tenant('referral.recommendation.manage', tenant_id));
CREATE POLICY ref_rec_del  ON public.referral_recommendations FOR DELETE TO authenticated USING (public.has_permission_in_tenant('referral.recommendation.manage', tenant_id));

-- status history
CREATE POLICY ref_hist_read ON public.referral_status_history FOR SELECT TO authenticated USING (
  public.has_permission_in_tenant('referral.plan.read', tenant_id)
  OR public.has_permission_in_tenant('referral.activity.read', tenant_id)
  OR public.has_permission_in_tenant('referral.recommendation.read', tenant_id)
);
CREATE POLICY ref_hist_ins ON public.referral_status_history FOR INSERT TO authenticated WITH CHECK (
  public.has_permission_in_tenant('referral.plan.manage', tenant_id)
  OR public.has_permission_in_tenant('referral.activity.manage', tenant_id)
  OR public.has_permission_in_tenant('referral.recommendation.manage', tenant_id)
);

-- ==================== Permissions ====================
INSERT INTO public.permissions (code, module, resource, action, description, risk_level) VALUES
  ('referral.unit.read',            'referral','unit',          'read',   'Read referral units',        'LOW'),
  ('referral.unit.manage',          'referral','unit',          'manage', 'Manage referral units',      'MEDIUM'),
  ('referral.plan.read',            'referral','plan',          'read',   'Read referral plans',        'LOW'),
  ('referral.plan.manage',          'referral','plan',          'manage', 'Manage referral plans',      'MEDIUM'),
  ('referral.activity.read',        'referral','activity',      'read',   'Read referral activities',   'LOW'),
  ('referral.activity.manage',      'referral','activity',      'manage', 'Manage referral activities', 'MEDIUM'),
  ('referral.recommendation.read',  'referral','recommendation','read',   'Read recommendations',       'LOW'),
  ('referral.recommendation.manage','referral','recommendation','manage', 'Manage recommendations',     'MEDIUM')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r CROSS JOIN public.permissions p
WHERE r.code IN ('SYSTEM_ADMIN','TENANT_ADMIN','REFERRAL_MANAGER')
  AND p.code IN ('referral.unit.read','referral.unit.manage','referral.plan.read','referral.plan.manage','referral.activity.read','referral.activity.manage','referral.recommendation.read','referral.recommendation.manage')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r CROSS JOIN public.permissions p
WHERE r.code IN ('REPORT_VIEWER','AUDITOR')
  AND p.code IN ('referral.unit.read','referral.plan.read','referral.activity.read','referral.recommendation.read')
ON CONFLICT DO NOTHING;

-- ==================== Workflow RPC ====================
CREATE OR REPLACE FUNCTION public.referral_transition_status(
  p_entity_type text,
  p_entity_id uuid,
  p_new_status text,
  p_note text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_tenant uuid; v_prev text; v_perm text;
BEGIN
  IF p_entity_type NOT IN ('plan','activity','recommendation') THEN
    RAISE EXCEPTION 'INVALID_ENTITY_TYPE' USING ERRCODE='22023';
  END IF;

  IF p_entity_type = 'plan' THEN
    SELECT tenant_id, status::text INTO v_tenant, v_prev FROM public.referral_plans WHERE id = p_entity_id;
    v_perm := 'referral.plan.manage';
  ELSIF p_entity_type = 'activity' THEN
    SELECT tenant_id, status::text INTO v_tenant, v_prev FROM public.referral_activities WHERE id = p_entity_id;
    v_perm := 'referral.activity.manage';
  ELSE
    SELECT tenant_id, status::text INTO v_tenant, v_prev FROM public.referral_recommendations WHERE id = p_entity_id;
    v_perm := 'referral.recommendation.manage';
  END IF;

  IF v_tenant IS NULL THEN
    RAISE EXCEPTION 'ENTITY_NOT_FOUND' USING ERRCODE='P0002';
  END IF;
  IF NOT public.has_permission_in_tenant(v_perm, v_tenant) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED' USING ERRCODE='42501';
  END IF;

  IF p_entity_type = 'plan' THEN
    UPDATE public.referral_plans SET status = p_new_status::public.referral_plan_status,
      updated_at = now(), updated_by = auth.uid(), row_version = row_version + 1 WHERE id = p_entity_id;
  ELSIF p_entity_type = 'activity' THEN
    UPDATE public.referral_activities SET status = p_new_status::public.referral_activity_status,
      updated_at = now(), updated_by = auth.uid(), row_version = row_version + 1 WHERE id = p_entity_id;
  ELSE
    UPDATE public.referral_recommendations SET status = p_new_status::public.referral_recommendation_status,
      resolved_at = CASE WHEN p_new_status = 'RESOLVED' THEN CURRENT_DATE ELSE resolved_at END,
      resolution_note = COALESCE(p_note, resolution_note),
      updated_at = now(), updated_by = auth.uid(), row_version = row_version + 1 WHERE id = p_entity_id;
  END IF;

  INSERT INTO public.referral_status_history(tenant_id, entity_type, entity_id, previous_status, new_status, note, actor_id)
  VALUES (v_tenant, p_entity_type, p_entity_id, v_prev, p_new_status, p_note, auth.uid());
END;
$$;
REVOKE ALL ON FUNCTION public.referral_transition_status(text, uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.referral_transition_status(text, uuid, text, text) TO authenticated;
