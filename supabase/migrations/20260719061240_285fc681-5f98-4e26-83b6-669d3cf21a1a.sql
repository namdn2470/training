
-- Certificate history: track ISSUED / UPDATED / REVOKED / EXPIRED / RESTORED events
CREATE TABLE public.training_certificate_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  certificate_id uuid NOT NULL REFERENCES public.training_certificates(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('ISSUED','UPDATED','REVOKED','RESTORED','EXPIRED')),
  from_status text,
  to_status text,
  reason text,
  changed_by uuid,
  changed_at timestamptz NOT NULL DEFAULT now(),
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX training_cert_hist_cert_idx ON public.training_certificate_history (certificate_id, changed_at DESC);
CREATE INDEX training_cert_hist_tenant_idx ON public.training_certificate_history (tenant_id, changed_at DESC);

GRANT SELECT, INSERT ON public.training_certificate_history TO authenticated;
GRANT ALL ON public.training_certificate_history TO service_role;

ALTER TABLE public.training_certificate_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tr_cert_hist_read" ON public.training_certificate_history
  FOR SELECT TO authenticated
  USING (has_permission_in_tenant('training.certificate.read'::text, tenant_id));

CREATE POLICY "tr_cert_hist_ins" ON public.training_certificate_history
  FOR INSERT TO authenticated
  WITH CHECK (has_permission_in_tenant('training.certificate.issue'::text, tenant_id));

-- Trigger: record history whenever a certificate is created or its status/revoke fields change
CREATE OR REPLACE FUNCTION public.log_training_certificate_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event text;
  v_actor uuid := NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.training_certificate_history
      (tenant_id, certificate_id, event_type, from_status, to_status, reason, changed_by, snapshot)
    VALUES
      (NEW.tenant_id, NEW.id, 'ISSUED', NULL, NEW.status::text, NULL, COALESCE(NEW.created_by, v_actor),
       jsonb_build_object('code', NEW.code, 'issued_at', NEW.issued_at, 'expire_at', NEW.expire_at, 'hash', NEW.verification_hash));
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF NEW.status::text = 'REVOKED' THEN v_event := 'REVOKED';
      ELSIF OLD.status::text = 'REVOKED' AND NEW.status::text = 'ISSUED' THEN v_event := 'RESTORED';
      ELSIF NEW.status::text = 'EXPIRED' THEN v_event := 'EXPIRED';
      ELSE v_event := 'UPDATED';
      END IF;
      INSERT INTO public.training_certificate_history
        (tenant_id, certificate_id, event_type, from_status, to_status, reason, changed_by, snapshot)
      VALUES
        (NEW.tenant_id, NEW.id, v_event, OLD.status::text, NEW.status::text, NEW.revoke_reason,
         COALESCE(NEW.updated_by, v_actor),
         jsonb_build_object('revoked_at', NEW.revoked_at, 'expire_at', NEW.expire_at));
    ELSIF NEW.expire_at IS DISTINCT FROM OLD.expire_at
       OR NEW.revoke_reason IS DISTINCT FROM OLD.revoke_reason THEN
      INSERT INTO public.training_certificate_history
        (tenant_id, certificate_id, event_type, from_status, to_status, reason, changed_by, snapshot)
      VALUES
        (NEW.tenant_id, NEW.id, 'UPDATED', OLD.status::text, NEW.status::text, NEW.revoke_reason,
         COALESCE(NEW.updated_by, v_actor),
         jsonb_build_object(
           'expire_at_old', OLD.expire_at, 'expire_at_new', NEW.expire_at,
           'reason_old', OLD.revoke_reason, 'reason_new', NEW.revoke_reason
         ));
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_training_cert_history ON public.training_certificates;
CREATE TRIGGER trg_training_cert_history
  AFTER INSERT OR UPDATE ON public.training_certificates
  FOR EACH ROW EXECUTE FUNCTION public.log_training_certificate_history();

-- Backfill: seed one ISSUED entry per existing certificate + REVOKED if applicable
INSERT INTO public.training_certificate_history
  (tenant_id, certificate_id, event_type, from_status, to_status, reason, changed_by, changed_at, snapshot)
SELECT tenant_id, id, 'ISSUED', NULL, 'ISSUED', NULL, created_by, issued_at,
       jsonb_build_object('code', code, 'issued_at', issued_at, 'expire_at', expire_at, 'hash', verification_hash, 'backfill', true)
FROM public.training_certificates
WHERE NOT EXISTS (SELECT 1 FROM public.training_certificate_history h WHERE h.certificate_id = training_certificates.id);

INSERT INTO public.training_certificate_history
  (tenant_id, certificate_id, event_type, from_status, to_status, reason, changed_by, changed_at, snapshot)
SELECT tenant_id, id, 'REVOKED', 'ISSUED', 'REVOKED', revoke_reason, updated_by, COALESCE(revoked_at, updated_at),
       jsonb_build_object('backfill', true)
FROM public.training_certificates
WHERE status::text = 'REVOKED'
  AND NOT EXISTS (
    SELECT 1 FROM public.training_certificate_history h
    WHERE h.certificate_id = training_certificates.id AND h.event_type = 'REVOKED'
  );
