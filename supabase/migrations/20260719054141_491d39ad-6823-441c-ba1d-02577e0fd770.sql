
CREATE TABLE public.reference_groups (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE,
  key text NOT NULL,
  name text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  updated_by uuid
);

CREATE UNIQUE INDEX reference_groups_unique_key ON public.reference_groups
  (COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid), key);
CREATE INDEX reference_groups_sort_idx ON public.reference_groups (sort_order, key);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reference_groups TO authenticated;
GRANT ALL ON public.reference_groups TO service_role;

ALTER TABLE public.reference_groups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reference_groups_select" ON public.reference_groups
  FOR SELECT TO authenticated
  USING (public.has_permission('reference.item.read'));

CREATE POLICY "reference_groups_insert" ON public.reference_groups
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission('reference.group.manage'));

CREATE POLICY "reference_groups_update" ON public.reference_groups
  FOR UPDATE TO authenticated
  USING (public.has_permission('reference.group.manage'))
  WITH CHECK (public.has_permission('reference.group.manage'));

CREATE POLICY "reference_groups_delete" ON public.reference_groups
  FOR DELETE TO authenticated
  USING (public.has_permission('reference.group.manage'));

CREATE TRIGGER reference_groups_set_updated_at
  BEFORE UPDATE ON public.reference_groups
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.permissions (code, module, resource, action, description, risk_level, status)
VALUES ('reference.group.manage', 'reference', 'group', 'manage',
        'Tạo, cập nhật và xóa nhóm danh mục', 'MEDIUM', 'ACTIVE')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.code IN ('SYSTEM_ADMIN','TENANT_ADMIN')
  AND p.code = 'reference.group.manage'
ON CONFLICT DO NOTHING;

INSERT INTO public.reference_groups (tenant_id, key, name, sort_order)
SELECT DISTINCT ri.tenant_id, ri.group_key, ri.group_key, 0
FROM public.reference_items ri
ON CONFLICT DO NOTHING;
