-- Migration: 20260813080900_security_repair_membership_user_id
-- Purpose: Treat organization_memberships.user_id as user_profiles.id (current_application_user_id), not only auth.uid(), so tenant context and lists load for seeded/admin memberships.
-- Scope: security
-- Risk: HIGH
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-1.7
-- Related stage: BE-1.7
-- Verification: supabase/tests/sql/097_membership_user_id.sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

BEGIN;

CREATE OR REPLACE FUNCTION public.current_tenant_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT DISTINCT m.tenant_id
  FROM public.organization_memberships m
  WHERE m.user_id IN (auth.uid(), public.current_application_user_id())
    AND public.membership_is_valid(m.status, m.valid_from, m.valid_to);
$$;

CREATE OR REPLACE FUNCTION public.current_primary_tenant_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.tenant_id
  FROM public.organization_memberships m
  WHERE m.user_id IN (auth.uid(), public.current_application_user_id())
    AND m.is_primary = true
    AND public.membership_is_valid(m.status, m.valid_from, m.valid_to)
  ORDER BY m.tenant_id
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_tenant_membership(p_tenant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_memberships m
    WHERE m.user_id IN (auth.uid(), public.current_application_user_id())
      AND m.tenant_id = p_tenant_id
      AND public.membership_is_valid(m.status, m.valid_from, m.valid_to)
  );
$$;

CREATE OR REPLACE FUNCTION public.has_facility_membership(p_facility_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_memberships m
    JOIN public.facilities f ON f.id = p_facility_id AND f.tenant_id = m.tenant_id
    WHERE m.user_id IN (auth.uid(), public.current_application_user_id())
      AND public.membership_is_valid(m.status, m.valid_from, m.valid_to)
  );
$$;

CREATE OR REPLACE FUNCTION public.has_department_membership(p_department_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_memberships m
    JOIN public.departments d ON d.id = p_department_id AND d.tenant_id = m.tenant_id
    WHERE m.user_id IN (auth.uid(), public.current_application_user_id())
      AND public.membership_is_valid(m.status, m.valid_from, m.valid_to)
  );
$$;

DROP POLICY IF EXISTS memberships_select_self ON public.organization_memberships;
CREATE POLICY memberships_select_self ON public.organization_memberships
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR user_id = public.current_application_user_id()
  );

COMMIT;
