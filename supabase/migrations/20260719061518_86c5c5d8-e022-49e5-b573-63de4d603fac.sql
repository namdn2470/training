
CREATE TABLE public.training_certificate_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  is_default boolean NOT NULL DEFAULT false,

  -- Header
  logo_url text,
  header_title text NOT NULL DEFAULT 'CHỨNG NHẬN',
  subtitle text NOT NULL DEFAULT 'HOÀN THÀNH CHƯƠNG TRÌNH ĐÀO TẠO',

  -- Body
  intro_text text NOT NULL DEFAULT 'Chứng nhận này được cấp cho',
  body_text text NOT NULL DEFAULT 'đã hoàn thành lớp',
  footer_note text,

  -- Issuer / signer
  issuer_name text,
  issuer_title text,
  signer_name text,
  signer_title text DEFAULT 'Đại diện đơn vị',
  signer_location text,

  -- Styling
  primary_color text NOT NULL DEFAULT '#0f4c81',

  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);

CREATE UNIQUE INDEX tr_cert_tpl_default_uniq
  ON public.training_certificate_templates (tenant_id)
  WHERE is_default = true;
CREATE INDEX tr_cert_tpl_tenant_idx
  ON public.training_certificate_templates (tenant_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_certificate_templates TO authenticated;
GRANT ALL ON public.training_certificate_templates TO service_role;

ALTER TABLE public.training_certificate_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tr_cert_tpl_read" ON public.training_certificate_templates
  FOR SELECT TO authenticated
  USING (has_permission_in_tenant('training.certificate.read'::text, tenant_id));
CREATE POLICY "tr_cert_tpl_ins" ON public.training_certificate_templates
  FOR INSERT TO authenticated
  WITH CHECK (has_permission_in_tenant('training.certificate.issue'::text, tenant_id));
CREATE POLICY "tr_cert_tpl_upd" ON public.training_certificate_templates
  FOR UPDATE TO authenticated
  USING (has_permission_in_tenant('training.certificate.issue'::text, tenant_id))
  WITH CHECK (has_permission_in_tenant('training.certificate.issue'::text, tenant_id));
CREATE POLICY "tr_cert_tpl_del" ON public.training_certificate_templates
  FOR DELETE TO authenticated
  USING (has_permission_in_tenant('training.certificate.issue'::text, tenant_id));

CREATE OR REPLACE FUNCTION public.tr_cert_tpl_touch()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_tr_cert_tpl_touch BEFORE UPDATE ON public.training_certificate_templates
  FOR EACH ROW EXECUTE FUNCTION public.tr_cert_tpl_touch();

-- Enforce single default per tenant: when a row is set default, unset others
CREATE OR REPLACE FUNCTION public.tr_cert_tpl_single_default()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.is_default THEN
    UPDATE public.training_certificate_templates
    SET is_default = false
    WHERE tenant_id = NEW.tenant_id
      AND id <> NEW.id
      AND is_default = true;
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_tr_cert_tpl_single_default
  AFTER INSERT OR UPDATE OF is_default ON public.training_certificate_templates
  FOR EACH ROW EXECUTE FUNCTION public.tr_cert_tpl_single_default();
