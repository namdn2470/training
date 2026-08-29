
INSERT INTO public.permissions (code, module, resource, action, description, risk_level, is_system, status) VALUES
  ('reference.item.read',   'reference', 'reference.item', 'read',   'Read reference catalog items.', 'LOW',    true, 'ACTIVE'),
  ('reference.item.manage', 'reference', 'reference.item', 'manage', 'Manage reference catalog items.', 'MEDIUM', true, 'ACTIVE')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.code IN ('SYSTEM_ADMIN','TENANT_ADMIN','TRAINING_MANAGER')
  AND p.code IN ('reference.item.read','reference.item.manage')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS public.reference_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  group_key TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID,
  updated_by UUID
);

CREATE UNIQUE INDEX IF NOT EXISTS reference_items_unique_code
  ON public.reference_items (COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid), group_key, code);
CREATE INDEX IF NOT EXISTS reference_items_group_idx ON public.reference_items (group_key, sort_order);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reference_items TO authenticated;
GRANT ALL ON public.reference_items TO service_role;

ALTER TABLE public.reference_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY reference_items_read ON public.reference_items FOR SELECT TO authenticated
  USING (public.has_permission('reference.item.read'));
CREATE POLICY reference_items_insert ON public.reference_items FOR INSERT TO authenticated
  WITH CHECK (public.has_permission('reference.item.manage'));
CREATE POLICY reference_items_update ON public.reference_items FOR UPDATE TO authenticated
  USING (public.has_permission('reference.item.manage'))
  WITH CHECK (public.has_permission('reference.item.manage'));
CREATE POLICY reference_items_delete ON public.reference_items FOR DELETE TO authenticated
  USING (public.has_permission('reference.item.manage'));

CREATE TRIGGER reference_items_touch BEFORE UPDATE ON public.reference_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.reference_items (group_key, code, name, sort_order) VALUES
  ('specialty','NOI','Nội tổng quát',1),
  ('specialty','NGO','Ngoại tổng quát',2),
  ('specialty','SAN','Sản phụ khoa',3),
  ('specialty','NHI','Nhi khoa',4),
  ('specialty','CDHA','Chẩn đoán hình ảnh',5),
  ('specialty','XN','Xét nghiệm',6),
  ('role','BSCK1','Bác sĩ CKI',1),
  ('role','BSCK2','Bác sĩ CKII',2),
  ('role','BSDK','Bác sĩ đa khoa',3),
  ('role','DD','Điều dưỡng',4),
  ('role','KTV','Kỹ thuật viên',5),
  ('trainingType','CME','Đào tạo liên tục',1),
  ('trainingType','TAP','Tập huấn',2),
  ('trainingType','HN','Hội nghị',3),
  ('trainingType','CGKT','Chuyển giao kỹ thuật',4),
  ('classMode','OFFLINE','Trực tiếp',1),
  ('classMode','ONLINE','Trực tuyến',2),
  ('classMode','HYBRID','Kết hợp',3),
  ('facilityLevel','TW','Tuyến trung ương',1),
  ('facilityLevel','T','Tuyến tỉnh',2),
  ('facilityLevel','H','Tuyến huyện',3),
  ('facilityLevel','X','Tuyến xã',4)
ON CONFLICT DO NOTHING;
