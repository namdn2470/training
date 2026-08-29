
-- BE-1.1 Tenant/Organization Foundation
-- Migration: be-1.1_organization_foundation
-- Scope: tenant, facility, department, identity, security
-- Risk: LOW
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-1.1
-- Related stage: BE-1.1
-- Verification: SELECT count(*) FROM public.tenants; SELECT count(*) FROM public.facilities; SELECT count(*) FROM public.departments; SELECT count(*) FROM public.organization_memberships;
-- Rollback strategy: Forward-fix only per BE-0.4 governance.

-- Enums
CREATE TYPE public.tenant_status AS ENUM ('ACTIVE', 'SUSPENDED', 'INACTIVE');
CREATE TYPE public.facility_status AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE public.facility_type AS ENUM ('HOSPITAL','CLINIC','TRAINING_CENTER','ADMINISTRATIVE_UNIT','OTHER');
CREATE TYPE public.department_status AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE public.department_type AS ENUM ('CLINICAL','PARACLINICAL','ADMINISTRATIVE','TRAINING','REFERRAL_SUPPORT','OTHER');
CREATE TYPE public.membership_status AS ENUM ('ACTIVE','SUSPENDED','EXPIRED','REVOKED');
CREATE TYPE public.membership_type AS ENUM ('STAFF','MANAGER','TRAINEE','LECTURER','REFERRAL_LEAD','OBSERVER','OTHER');

-- ============================== TENANTS ==============================
CREATE TABLE public.tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  short_name text,
  status public.tenant_status NOT NULL DEFAULT 'ACTIVE',
  default_locale text NOT NULL DEFAULT 'vi',
  timezone text NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT tenants_code_format CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  CONSTRAINT tenants_name_nonblank CHECK (btrim(name) <> ''),
  CONSTRAINT tenants_locale_format CHECK (default_locale ~ '^[a-z]{2}(-[A-Z]{2})?$')
);
CREATE UNIQUE INDEX tenants_code_key ON public.tenants (code);
GRANT SELECT ON public.tenants TO authenticated;
GRANT ALL ON public.tenants TO service_role;
CREATE TRIGGER tenants_set_updated_at BEFORE UPDATE ON public.tenants
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenants FORCE ROW LEVEL SECURITY;

-- ============================== FACILITIES ==============================
CREATE TABLE public.facilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  code text NOT NULL,
  name text NOT NULL,
  short_name text,
  facility_type public.facility_type NOT NULL DEFAULT 'HOSPITAL',
  status public.facility_status NOT NULL DEFAULT 'ACTIVE',
  address jsonb,
  province_code text,
  phone text,
  email text,
  timezone text NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT facilities_code_format CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  CONSTRAINT facilities_name_nonblank CHECK (btrim(name) <> ''),
  CONSTRAINT facilities_tenant_fk FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX facilities_tenant_code_key ON public.facilities (tenant_id, code);
CREATE UNIQUE INDEX facilities_tenant_id_id_key ON public.facilities (tenant_id, id);
CREATE INDEX facilities_tenant_status_idx ON public.facilities (tenant_id, status);
GRANT SELECT ON public.facilities TO authenticated;
GRANT ALL ON public.facilities TO service_role;
CREATE TRIGGER facilities_set_updated_at BEFORE UPDATE ON public.facilities
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
ALTER TABLE public.facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facilities FORCE ROW LEVEL SECURITY;

-- ============================== DEPARTMENTS ==============================
CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  facility_id uuid NOT NULL,
  parent_department_id uuid,
  code text NOT NULL,
  name text NOT NULL,
  short_name text,
  department_type public.department_type NOT NULL DEFAULT 'CLINICAL',
  status public.department_status NOT NULL DEFAULT 'ACTIVE',
  path text NOT NULL DEFAULT '',
  depth integer NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 0,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT departments_code_format CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  CONSTRAINT departments_name_nonblank CHECK (btrim(name) <> ''),
  CONSTRAINT departments_no_self_parent CHECK (parent_department_id IS NULL OR parent_department_id <> id),
  CONSTRAINT departments_depth_range CHECK (depth >= 0 AND depth <= 10),
  CONSTRAINT departments_facility_fk FOREIGN KEY (tenant_id, facility_id)
    REFERENCES public.facilities (tenant_id, id) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX departments_facility_code_key ON public.departments (tenant_id, facility_id, code);
CREATE UNIQUE INDEX departments_tenant_facility_id_key ON public.departments (tenant_id, facility_id, id);
CREATE INDEX departments_parent_idx ON public.departments (parent_department_id);
CREATE INDEX departments_facility_status_idx ON public.departments (tenant_id, facility_id, status);
ALTER TABLE public.departments
  ADD CONSTRAINT departments_parent_same_facility_fk
  FOREIGN KEY (tenant_id, facility_id, parent_department_id)
  REFERENCES public.departments (tenant_id, facility_id, id) ON DELETE RESTRICT
  DEFERRABLE INITIALLY IMMEDIATE;

CREATE OR REPLACE FUNCTION public.departments_enforce_tree()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_parent_path text;
  v_parent_depth int;
  v_cursor uuid;
  v_guard int := 0;
BEGIN
  IF NEW.parent_department_id IS NULL THEN
    NEW.path := NEW.id::text;
    NEW.depth := 0;
    RETURN NEW;
  END IF;
  IF NEW.parent_department_id = NEW.id THEN
    RAISE EXCEPTION 'departments_self_parent';
  END IF;
  SELECT path, depth INTO v_parent_path, v_parent_depth
    FROM public.departments WHERE id = NEW.parent_department_id;
  IF v_parent_path IS NULL THEN
    RAISE EXCEPTION 'departments_parent_missing';
  END IF;
  v_cursor := NEW.parent_department_id;
  WHILE v_cursor IS NOT NULL LOOP
    v_guard := v_guard + 1;
    IF v_guard > 32 THEN
      RAISE EXCEPTION 'departments_cycle_guard_exceeded';
    END IF;
    IF v_cursor = NEW.id THEN
      RAISE EXCEPTION 'departments_cycle_detected';
    END IF;
    SELECT parent_department_id INTO v_cursor FROM public.departments WHERE id = v_cursor;
  END LOOP;
  NEW.depth := v_parent_depth + 1;
  IF NEW.depth > 10 THEN
    RAISE EXCEPTION 'departments_depth_exceeded';
  END IF;
  NEW.path := v_parent_path || '/' || NEW.id::text;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.departments_enforce_tree() FROM PUBLIC;

CREATE TRIGGER departments_enforce_tree_ins BEFORE INSERT ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.departments_enforce_tree();
CREATE TRIGGER departments_enforce_tree_upd BEFORE UPDATE OF parent_department_id ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.departments_enforce_tree();
CREATE TRIGGER departments_set_updated_at BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
GRANT SELECT ON public.departments TO authenticated;
GRANT ALL ON public.departments TO service_role;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments FORCE ROW LEVEL SECURITY;

-- ============================== ORGANIZATION MEMBERSHIPS ==============================
CREATE TABLE public.organization_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  user_id uuid NOT NULL,
  facility_id uuid,
  department_id uuid,
  membership_type public.membership_type NOT NULL DEFAULT 'STAFF',
  is_primary boolean NOT NULL DEFAULT false,
  status public.membership_status NOT NULL DEFAULT 'ACTIVE',
  valid_from timestamptz,
  valid_to timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT memberships_validity CHECK (valid_from IS NULL OR valid_to IS NULL OR valid_to >= valid_from),
  CONSTRAINT memberships_dept_requires_facility CHECK (department_id IS NULL OR facility_id IS NOT NULL),
  CONSTRAINT memberships_tenant_fk FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON DELETE RESTRICT,
  CONSTRAINT memberships_facility_fk FOREIGN KEY (tenant_id, facility_id)
    REFERENCES public.facilities (tenant_id, id) ON DELETE RESTRICT,
  CONSTRAINT memberships_department_fk FOREIGN KEY (tenant_id, facility_id, department_id)
    REFERENCES public.departments (tenant_id, facility_id, id) ON DELETE RESTRICT
);
CREATE INDEX memberships_user_status_idx ON public.organization_memberships (user_id, status);
CREATE INDEX memberships_tenant_user_idx ON public.organization_memberships (tenant_id, user_id);
CREATE INDEX memberships_facility_idx ON public.organization_memberships (facility_id);
CREATE INDEX memberships_department_idx ON public.organization_memberships (department_id);
CREATE UNIQUE INDEX memberships_one_primary_per_tenant
  ON public.organization_memberships (tenant_id, user_id)
  WHERE is_primary = true;
CREATE TRIGGER memberships_set_updated_at BEFORE UPDATE ON public.organization_memberships
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
GRANT SELECT ON public.organization_memberships TO authenticated;
GRANT ALL ON public.organization_memberships TO service_role;
ALTER TABLE public.organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_memberships FORCE ROW LEVEL SECURITY;

-- ============================== CONTEXT HELPERS ==============================
CREATE OR REPLACE FUNCTION public.current_application_user_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$ SELECT auth.uid(); $$;

CREATE OR REPLACE FUNCTION public.membership_is_valid(
  p_status public.membership_status, p_valid_from timestamptz, p_valid_to timestamptz
) RETURNS boolean LANGUAGE sql IMMUTABLE SECURITY INVOKER SET search_path = public
AS $$
  SELECT p_status = 'ACTIVE'
     AND (p_valid_from IS NULL OR p_valid_from <= now())
     AND (p_valid_to   IS NULL OR p_valid_to   >= now());
$$;

CREATE OR REPLACE FUNCTION public.current_tenant_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT DISTINCT m.tenant_id FROM public.organization_memberships m
  WHERE m.user_id = auth.uid()
    AND public.membership_is_valid(m.status, m.valid_from, m.valid_to);
$$;

CREATE OR REPLACE FUNCTION public.current_primary_tenant_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT m.tenant_id FROM public.organization_memberships m
  WHERE m.user_id = auth.uid() AND m.is_primary = true
    AND public.membership_is_valid(m.status, m.valid_from, m.valid_to)
  ORDER BY m.tenant_id LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_tenant_membership(p_tenant_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organization_memberships m
    WHERE m.user_id = auth.uid() AND m.tenant_id = p_tenant_id
      AND public.membership_is_valid(m.status, m.valid_from, m.valid_to)
  );
$$;

CREATE OR REPLACE FUNCTION public.has_facility_membership(p_facility_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organization_memberships m
    JOIN public.facilities f ON f.id = p_facility_id AND f.tenant_id = m.tenant_id
    WHERE m.user_id = auth.uid()
      AND public.membership_is_valid(m.status, m.valid_from, m.valid_to)
  );
$$;

CREATE OR REPLACE FUNCTION public.has_department_membership(p_department_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organization_memberships m
    JOIN public.departments d ON d.id = p_department_id AND d.tenant_id = m.tenant_id
    WHERE m.user_id = auth.uid()
      AND public.membership_is_valid(m.status, m.valid_from, m.valid_to)
  );
$$;

REVOKE ALL ON FUNCTION public.current_application_user_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.membership_is_valid(public.membership_status, timestamptz, timestamptz) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_tenant_ids() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_primary_tenant_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_tenant_membership(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_facility_membership(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_department_membership(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.current_application_user_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.membership_is_valid(public.membership_status, timestamptz, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_tenant_ids() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_primary_tenant_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_tenant_membership(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_facility_membership(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_department_membership(uuid) TO authenticated;

-- ============================== POLICIES ==============================
CREATE POLICY tenants_select_own_membership ON public.tenants
  FOR SELECT TO authenticated
  USING (public.has_tenant_membership(id));

CREATE POLICY facilities_select_own_tenant ON public.facilities
  FOR SELECT TO authenticated
  USING (public.has_tenant_membership(tenant_id));

CREATE POLICY departments_select_own_tenant ON public.departments
  FOR SELECT TO authenticated
  USING (public.has_tenant_membership(tenant_id));

CREATE POLICY memberships_select_self ON public.organization_memberships
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());
