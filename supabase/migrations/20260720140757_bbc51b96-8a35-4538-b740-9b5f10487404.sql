
DO $$ BEGIN CREATE TYPE public.idp_status AS ENUM ('ACTIVE','INACTIVE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.idp_item_ref_kind AS ENUM ('COURSE','CERTIFICATE','REFERENCE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.idp_assignment_status AS ENUM ('IN_PROGRESS','COMPLETED','OVERDUE','CANCELLED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.idp_item_status AS ENUM ('PENDING','IN_PROGRESS','COMPLETED','OVERDUE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.idp_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  specialty text,
  position text,
  description text,
  status public.idp_status NOT NULL DEFAULT 'ACTIVE',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, code)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.idp_templates TO authenticated;
GRANT ALL ON public.idp_templates TO service_role;
ALTER TABLE public.idp_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "idp_templates_read" ON public.idp_templates FOR SELECT TO authenticated
  USING (public.has_tenant_membership(tenant_id));
CREATE POLICY "idp_templates_manage" ON public.idp_templates FOR ALL TO authenticated
  USING (public.has_tenant_membership(tenant_id) AND public.has_permission('administration.users.manage'))
  WITH CHECK (public.has_tenant_membership(tenant_id) AND public.has_permission('administration.users.manage'));

CREATE TABLE IF NOT EXISTS public.idp_template_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.idp_templates(id) ON DELETE CASCADE,
  ref_kind public.idp_item_ref_kind NOT NULL,
  ref_id uuid,
  ref_label text NOT NULL,
  required boolean NOT NULL DEFAULT true,
  due_months int NOT NULL DEFAULT 6,
  order_index int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_idp_template_items_template ON public.idp_template_items(template_id, order_index);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.idp_template_items TO authenticated;
GRANT ALL ON public.idp_template_items TO service_role;
ALTER TABLE public.idp_template_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "idp_template_items_read" ON public.idp_template_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.idp_templates t WHERE t.id = template_id AND public.has_tenant_membership(t.tenant_id)));
CREATE POLICY "idp_template_items_manage" ON public.idp_template_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.idp_templates t WHERE t.id = template_id AND public.has_tenant_membership(t.tenant_id) AND public.has_permission('administration.users.manage')))
  WITH CHECK (EXISTS (SELECT 1 FROM public.idp_templates t WHERE t.id = template_id AND public.has_tenant_membership(t.tenant_id) AND public.has_permission('administration.users.manage')));

CREATE TABLE IF NOT EXISTS public.idp_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  template_id uuid NOT NULL REFERENCES public.idp_templates(id) ON DELETE RESTRICT,
  start_date date NOT NULL DEFAULT (now()::date),
  due_date date,
  status public.idp_assignment_status NOT NULL DEFAULT 'IN_PROGRESS',
  notes text,
  progress_pct int NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id, template_id)
);
CREATE INDEX IF NOT EXISTS idx_idp_assignments_tenant ON public.idp_assignments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_idp_assignments_user ON public.idp_assignments(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.idp_assignments TO authenticated;
GRANT ALL ON public.idp_assignments TO service_role;
ALTER TABLE public.idp_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "idp_assignments_self_read" ON public.idp_assignments FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "idp_assignments_manager_read" ON public.idp_assignments FOR SELECT TO authenticated
  USING (public.has_tenant_membership(tenant_id) AND public.has_permission('administration.users.manage'));
CREATE POLICY "idp_assignments_manage" ON public.idp_assignments FOR ALL TO authenticated
  USING (public.has_tenant_membership(tenant_id) AND public.has_permission('administration.users.manage'))
  WITH CHECK (public.has_tenant_membership(tenant_id) AND public.has_permission('administration.users.manage'));

CREATE TABLE IF NOT EXISTS public.idp_assignment_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.idp_assignments(id) ON DELETE CASCADE,
  template_item_id uuid NOT NULL REFERENCES public.idp_template_items(id) ON DELETE CASCADE,
  status public.idp_item_status NOT NULL DEFAULT 'PENDING',
  due_date date,
  completed_at timestamptz,
  source_enrollment_id uuid,
  source_certificate_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (assignment_id, template_item_id)
);
CREATE INDEX IF NOT EXISTS idx_idp_assignment_items_assignment ON public.idp_assignment_items(assignment_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.idp_assignment_items TO authenticated;
GRANT ALL ON public.idp_assignment_items TO service_role;
ALTER TABLE public.idp_assignment_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "idp_assignment_items_read" ON public.idp_assignment_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.idp_assignments a WHERE a.id = assignment_id
    AND (a.user_id = auth.uid() OR (public.has_tenant_membership(a.tenant_id) AND public.has_permission('administration.users.manage')))));
CREATE POLICY "idp_assignment_items_manage" ON public.idp_assignment_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.idp_assignments a WHERE a.id = assignment_id AND public.has_tenant_membership(a.tenant_id) AND public.has_permission('administration.users.manage')))
  WITH CHECK (EXISTS (SELECT 1 FROM public.idp_assignments a WHERE a.id = assignment_id AND public.has_tenant_membership(a.tenant_id) AND public.has_permission('administration.users.manage')));

DROP TRIGGER IF EXISTS trg_idp_templates_updated ON public.idp_templates;
CREATE TRIGGER trg_idp_templates_updated BEFORE UPDATE ON public.idp_templates FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS trg_idp_template_items_updated ON public.idp_template_items;
CREATE TRIGGER trg_idp_template_items_updated BEFORE UPDATE ON public.idp_template_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS trg_idp_assignments_updated ON public.idp_assignments;
CREATE TRIGGER trg_idp_assignments_updated BEFORE UPDATE ON public.idp_assignments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS trg_idp_assignment_items_updated ON public.idp_assignment_items;
CREATE TRIGGER trg_idp_assignment_items_updated BEFORE UPDATE ON public.idp_assignment_items FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.idp_recalc_progress(p_assignment_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total int; v_done int; v_pct int;
BEGIN
  SELECT count(*), count(*) FILTER (WHERE status = 'COMPLETED') INTO v_total, v_done
    FROM public.idp_assignment_items WHERE assignment_id = p_assignment_id;
  IF v_total = 0 THEN v_pct := 0; ELSE v_pct := (v_done * 100) / v_total; END IF;
  UPDATE public.idp_assignments
     SET progress_pct = v_pct,
         status = CASE
           WHEN v_pct >= 100 THEN 'COMPLETED'::public.idp_assignment_status
           WHEN due_date IS NOT NULL AND due_date < now()::date AND v_pct < 100 THEN 'OVERDUE'::public.idp_assignment_status
           ELSE 'IN_PROGRESS'::public.idp_assignment_status
         END
   WHERE id = p_assignment_id;
END $$;
REVOKE ALL ON FUNCTION public.idp_recalc_progress(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.idp_recalc_progress(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.idp_assignment_items_after_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.idp_recalc_progress(COALESCE(NEW.assignment_id, OLD.assignment_id));
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.idp_assignment_items_after_change() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_idp_items_progress ON public.idp_assignment_items;
CREATE TRIGGER trg_idp_items_progress AFTER INSERT OR UPDATE OR DELETE ON public.idp_assignment_items
  FOR EACH ROW EXECUTE FUNCTION public.idp_assignment_items_after_change();
