-- Migration: 20260813050000_training_repair_results_history_rls
-- Purpose: Align training_results_history RLS with catalog permission codes (training.result.*) and make certificate issue idempotent per enrollment.
-- Scope: training
-- Risk: HIGH
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-1.7
-- Related stage: BE-1.7
-- Verification: supabase/tests/sql/096_training_results_certificate.sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

BEGIN;

DROP POLICY IF EXISTS "tr_res_hist_read" ON public.training_results_history;
DROP POLICY IF EXISTS "tr_res_hist_ins" ON public.training_results_history;

CREATE POLICY tr_res_hist_read ON public.training_results_history
  FOR SELECT TO authenticated
  USING (public.has_permission_in_tenant('training.result.read', tenant_id));

CREATE POLICY tr_res_hist_ins ON public.training_results_history
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission_in_tenant('training.result.manage', tenant_id));

CREATE OR REPLACE FUNCTION public.training_issue_certificate(
  p_enrollment_id uuid, p_expire_at timestamptz DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions
AS $$
DECLARE
  v_tenant uuid;
  v_code text;
  v_hash text;
  v_cert_id uuid;
  v_passed boolean;
  v_finalized timestamptz;
BEGIN
  SELECT tenant_id INTO v_tenant FROM public.training_enrollments WHERE id = p_enrollment_id;
  IF v_tenant IS NULL THEN
    RAISE EXCEPTION 'ENROLLMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;
  IF NOT public.has_permission_in_tenant('training.certificate.issue', v_tenant) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED' USING ERRCODE = '42501';
  END IF;

  SELECT passed, finalized_at INTO v_passed, v_finalized
  FROM public.training_results
  WHERE enrollment_id = p_enrollment_id;
  IF v_passed IS NOT TRUE OR v_finalized IS NULL THEN
    RAISE EXCEPTION 'RESULT_NOT_ELIGIBLE' USING ERRCODE = 'P0001';
  END IF;

  SELECT id INTO v_cert_id
  FROM public.training_certificates
  WHERE enrollment_id = p_enrollment_id
    AND status = 'ISSUED';
  IF v_cert_id IS NOT NULL THEN
    RETURN v_cert_id;
  END IF;

  v_code := 'CERT-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  v_hash := encode(extensions.digest(v_code || ':' || p_enrollment_id::text || ':' || v_tenant::text, 'sha256'), 'hex');
  INSERT INTO public.training_certificates (
    tenant_id, enrollment_id, code, verification_hash, expire_at, created_by, updated_by
  )
  VALUES (v_tenant, p_enrollment_id, v_code, v_hash, p_expire_at, auth.uid(), auth.uid())
  ON CONFLICT (enrollment_id) DO UPDATE
    SET expire_at = COALESCE(EXCLUDED.expire_at, public.training_certificates.expire_at)
  RETURNING id INTO v_cert_id;
  RETURN v_cert_id;
END;
$$;

COMMIT;
