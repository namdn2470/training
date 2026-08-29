-- Migration: 20260813040758_security_alter_immutable_tenant_id
-- Purpose: Block UPDATE of tenant_id and id on tenant-scoped training and document_shares rows so weakly typed client patches cannot move data across tenants.
-- Scope: security
-- Risk: LOW
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-1.7
-- Related stage: BE-1.7
-- Verification: supabase/tests/sql/095_training_crud_flows.sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

BEGIN;

CREATE OR REPLACE FUNCTION public.prevent_tenant_id_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'id is immutable'
      USING ERRCODE = '42501';
  END IF;
  IF NEW.tenant_id IS DISTINCT FROM OLD.tenant_id THEN
    RAISE EXCEPTION 'tenant_id is immutable'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.prevent_tenant_id_mutation() IS
  'BEFORE UPDATE guard: primary key and tenant_id must not change on tenant-scoped rows.';

CREATE TRIGGER training_classes_protect_tenant
  BEFORE UPDATE ON public.training_classes
  FOR EACH ROW EXECUTE FUNCTION public.prevent_tenant_id_mutation();

CREATE TRIGGER training_students_protect_tenant
  BEFORE UPDATE ON public.training_students
  FOR EACH ROW EXECUTE FUNCTION public.prevent_tenant_id_mutation();

CREATE TRIGGER training_lecturers_protect_tenant
  BEFORE UPDATE ON public.training_lecturers
  FOR EACH ROW EXECUTE FUNCTION public.prevent_tenant_id_mutation();

CREATE TRIGGER training_class_lecturers_protect_tenant
  BEFORE UPDATE ON public.training_class_lecturers
  FOR EACH ROW EXECUTE FUNCTION public.prevent_tenant_id_mutation();

CREATE TRIGGER training_enrollments_protect_tenant
  BEFORE UPDATE ON public.training_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.prevent_tenant_id_mutation();

CREATE TRIGGER training_sessions_protect_tenant
  BEFORE UPDATE ON public.training_sessions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_tenant_id_mutation();

CREATE TRIGGER training_attendance_protect_tenant
  BEFORE UPDATE ON public.training_attendance
  FOR EACH ROW EXECUTE FUNCTION public.prevent_tenant_id_mutation();

CREATE TRIGGER training_results_protect_tenant
  BEFORE UPDATE ON public.training_results
  FOR EACH ROW EXECUTE FUNCTION public.prevent_tenant_id_mutation();

CREATE TRIGGER training_certificates_protect_tenant
  BEFORE UPDATE ON public.training_certificates
  FOR EACH ROW EXECUTE FUNCTION public.prevent_tenant_id_mutation();

CREATE TRIGGER document_shares_protect_tenant
  BEFORE UPDATE ON public.document_shares
  FOR EACH ROW EXECUTE FUNCTION public.prevent_tenant_id_mutation();

COMMIT;
