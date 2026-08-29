
-- BE-1.2 User Profile & RBAC Foundation
-- Migration: be-1.2_user_profile_rbac_foundation
-- Scope: identity, security, authorization
-- Risk: MEDIUM
-- Backward compatible: YES
-- Data migration: YES (seed permission catalog + system roles)
-- Requires downtime: NO
-- Author: BE-1.2
-- Related stage: BE-1.2
-- Verification: SELECT count(*) FROM public.permissions; SELECT count(*) FROM public.roles WHERE is_system;
-- Rollback strategy: Forward-fix only per BE-0.4 governance.

-- =========================================================================
-- ENUMS
-- =========================================================================
CREATE TYPE public.user_profile_status AS ENUM ('ACTIVE','SUSPENDED','INACTIVE');
CREATE TYPE public.role_type            AS ENUM ('SYSTEM','TENANT','FACILITY','DEPARTMENT');
CREATE TYPE public.permission_scope     AS ENUM ('GLOBAL','TENANT','FACILITY','DEPARTMENT');
CREATE TYPE public.role_status          AS ENUM ('ACTIVE','INACTIVE');
CREATE TYPE public.permission_risk      AS ENUM ('LOW','MEDIUM','HIGH','CRITICAL');
CREATE TYPE public.permission_status    AS ENUM ('ACTIVE','INACTIVE');
CREATE TYPE public.assignment_status    AS ENUM ('ACTIVE','SUSPENDED','EXPIRED','REVOKED');

-- =========================================================================
-- user_profiles
-- =========================================================================
CREATE TABLE public.user_profiles (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id     uuid NOT NULL UNIQUE,
  employee_code    text,
  display_name     text NOT NULL,
  full_name        text,
  email_normalized text,
  phone            text,
  job_title        text,
  professional_title text,
  default_locale   text NOT NULL DEFAULT 'vi',
  timezone         text NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  status           public.user_profile_status NOT NULL DEFAULT 'ACTIVE',
  metadata         jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at       timestamptz NOT NULL DEFAULT now(),
  created_by       uuid,
  updated_at       timestamptz NOT NULL DEFAULT now(),
  updated_by       uuid,
  row_version      bigint NOT NULL DEFAULT 1,
  CONSTRAINT user_profiles_display_name_nonblank CHECK (btrim(display_name) <> ''),
  CONSTRAINT user_profiles_locale_format CHECK (default_locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  CONSTRAINT user_profiles_email_lower CHECK (
    email_normalized IS NULL OR email_normalized = lower(email_normalized)
  )
);
CREATE UNIQUE INDEX user_profiles_email_key ON public.user_profiles (email_normalized)
  WHERE email_normalized IS NOT NULL;
CREATE UNIQUE INDEX user_profiles_employee_code_key ON public.user_profiles (employee_code)
  WHERE employee_code IS NOT NULL;
CREATE INDEX user_profiles_status_idx ON public.user_profiles (status);

GRANT SELECT ON public.user_profiles TO authenticated;
GRANT ALL    ON public.user_profiles TO service_role;

CREATE TRIGGER user_profiles_set_updated_at BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles FORCE  ROW LEVEL SECURITY;

-- =========================================================================
-- permissions
-- =========================================================================
CREATE TABLE public.permissions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code        text NOT NULL,
  module      text NOT NULL,
  resource    text NOT NULL,
  action      text NOT NULL,
  description text,
  risk_level  public.permission_risk   NOT NULL DEFAULT 'LOW',
  is_system   boolean NOT NULL DEFAULT true,
  status      public.permission_status NOT NULL DEFAULT 'ACTIVE',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT permissions_code_format CHECK (code ~ '^[a-z][a-z0-9_.-]+$'),
  CONSTRAINT permissions_code_not_wildcard CHECK (code <> '*' AND position('*' in code) = 0)
);
CREATE UNIQUE INDEX permissions_code_key ON public.permissions (code);
CREATE INDEX permissions_module_idx ON public.permissions (module);

GRANT SELECT ON public.permissions TO authenticated;
GRANT ALL    ON public.permissions TO service_role;

CREATE TRIGGER permissions_set_updated_at BEFORE UPDATE ON public.permissions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions FORCE  ROW LEVEL SECURITY;

-- =========================================================================
-- roles
-- =========================================================================
CREATE TABLE public.roles (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid,
  code        text NOT NULL,
  name        text NOT NULL,
  description text,
  role_type   public.role_type          NOT NULL,
  scope_type  public.permission_scope   NOT NULL,
  is_system   boolean NOT NULL DEFAULT false,
  status      public.role_status        NOT NULL DEFAULT 'ACTIVE',
  created_at  timestamptz NOT NULL DEFAULT now(),
  created_by  uuid,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  updated_by  uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT roles_code_format CHECK (code ~ '^[A-Z][A-Z0-9_]+$'),
  CONSTRAINT roles_system_no_tenant CHECK (
    (is_system = true  AND tenant_id IS NULL) OR
    (is_system = false)
  ),
  CONSTRAINT roles_tenant_fk FOREIGN KEY (tenant_id)
    REFERENCES public.tenants(id) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX roles_system_code_key ON public.roles (code) WHERE is_system = true;
CREATE UNIQUE INDEX roles_tenant_code_key ON public.roles (tenant_id, code) WHERE is_system = false;
CREATE INDEX roles_tenant_idx ON public.roles (tenant_id);

GRANT SELECT ON public.roles TO authenticated;
GRANT ALL    ON public.roles TO service_role;

CREATE TRIGGER roles_set_updated_at BEFORE UPDATE ON public.roles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles FORCE  ROW LEVEL SECURITY;

-- =========================================================================
-- role_permissions
-- =========================================================================
CREATE TABLE public.role_permissions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id       uuid NOT NULL REFERENCES public.roles(id)       ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES public.permissions(id) ON DELETE RESTRICT,
  created_at    timestamptz NOT NULL DEFAULT now(),
  created_by    uuid,
  CONSTRAINT role_permissions_unique UNIQUE (role_id, permission_id)
);
CREATE INDEX role_permissions_permission_idx ON public.role_permissions (permission_id);

GRANT SELECT ON public.role_permissions TO authenticated;
GRANT ALL    ON public.role_permissions TO service_role;

ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions FORCE  ROW LEVEL SECURITY;

-- =========================================================================
-- user_role_assignments
-- =========================================================================
CREATE TABLE public.user_role_assignments (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid,
  user_id       uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE RESTRICT,
  role_id       uuid NOT NULL REFERENCES public.roles(id)         ON DELETE RESTRICT,
  facility_id   uuid,
  department_id uuid,
  scope_type    public.permission_scope    NOT NULL,
  status        public.assignment_status   NOT NULL DEFAULT 'ACTIVE',
  valid_from    timestamptz,
  valid_to      timestamptz,
  is_primary    boolean NOT NULL DEFAULT false,
  granted_by    uuid,
  grant_reason  text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  created_by    uuid,
  updated_at    timestamptz NOT NULL DEFAULT now(),
  updated_by    uuid,
  row_version   bigint NOT NULL DEFAULT 1,
  CONSTRAINT ura_validity_range CHECK (valid_to IS NULL OR valid_from IS NULL OR valid_to >= valid_from),
  CONSTRAINT ura_scope_shape CHECK (
    (scope_type = 'GLOBAL'     AND tenant_id IS NULL     AND facility_id IS NULL AND department_id IS NULL) OR
    (scope_type = 'TENANT'     AND tenant_id IS NOT NULL AND facility_id IS NULL AND department_id IS NULL) OR
    (scope_type = 'FACILITY'   AND tenant_id IS NOT NULL AND facility_id IS NOT NULL AND department_id IS NULL) OR
    (scope_type = 'DEPARTMENT' AND tenant_id IS NOT NULL AND facility_id IS NOT NULL AND department_id IS NOT NULL)
  ),
  CONSTRAINT ura_tenant_fk FOREIGN KEY (tenant_id)
    REFERENCES public.tenants(id) ON DELETE RESTRICT,
  CONSTRAINT ura_facility_fk FOREIGN KEY (tenant_id, facility_id)
    REFERENCES public.facilities (tenant_id, id) ON DELETE RESTRICT,
  CONSTRAINT ura_department_fk FOREIGN KEY (tenant_id, facility_id, department_id)
    REFERENCES public.departments (tenant_id, facility_id, id) ON DELETE RESTRICT
);
CREATE INDEX ura_user_idx     ON public.user_role_assignments (user_id);
CREATE INDEX ura_tenant_idx   ON public.user_role_assignments (tenant_id);
CREATE INDEX ura_role_idx     ON public.user_role_assignments (role_id);
CREATE INDEX ura_facility_idx ON public.user_role_assignments (facility_id);
CREATE INDEX ura_department_idx ON public.user_role_assignments (department_id);
CREATE UNIQUE INDEX ura_unique_active_assignment
  ON public.user_role_assignments (user_id, role_id, COALESCE(tenant_id::text,'-'), COALESCE(facility_id::text,'-'), COALESCE(department_id::text,'-'))
  WHERE status = 'ACTIVE';

GRANT SELECT ON public.user_role_assignments TO authenticated;
GRANT ALL    ON public.user_role_assignments TO service_role;

CREATE TRIGGER ura_set_updated_at BEFORE UPDATE ON public.user_role_assignments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.user_role_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_role_assignments FORCE  ROW LEVEL SECURITY;

-- =========================================================================
-- Role/scope compatibility trigger
-- =========================================================================
CREATE OR REPLACE FUNCTION public.user_role_assignments_enforce_scope()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_role_scope    public.permission_scope;
  v_role_tenant   uuid;
  v_role_system   boolean;
  v_role_active   public.role_status;
BEGIN
  SELECT r.scope_type, r.tenant_id, r.is_system, r.status
    INTO v_role_scope, v_role_tenant, v_role_system, v_role_active
    FROM public.roles r WHERE r.id = NEW.role_id;
  IF v_role_scope IS NULL THEN
    RAISE EXCEPTION 'ura_role_missing';
  END IF;
  IF NEW.scope_type <> v_role_scope THEN
    RAISE EXCEPTION 'ura_scope_role_mismatch: role scope %, assignment scope %', v_role_scope, NEW.scope_type;
  END IF;
  IF v_role_system = false AND v_role_tenant IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'ura_cross_tenant_role';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER ura_enforce_scope
  BEFORE INSERT OR UPDATE ON public.user_role_assignments
  FOR EACH ROW EXECUTE FUNCTION public.user_role_assignments_enforce_scope();

-- =========================================================================
-- Authorization helpers
-- =========================================================================

-- Replace previous simple version with a profile-aware lookup
CREATE OR REPLACE FUNCTION public.current_application_user_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id
    FROM public.user_profiles p
   WHERE p.auth_user_id = auth.uid()
     AND p.status = 'ACTIVE'
   LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.assignment_is_valid(
  p_status  public.assignment_status,
  p_valid_from timestamptz,
  p_valid_to   timestamptz
) RETURNS boolean
LANGUAGE sql IMMUTABLE
SET search_path = public
AS $$
  SELECT p_status = 'ACTIVE'
     AND (p_valid_from IS NULL OR p_valid_from <= now())
     AND (p_valid_to   IS NULL OR p_valid_to   >= now());
$$;

CREATE OR REPLACE FUNCTION public.current_user_role_codes()
RETURNS SETOF text
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT DISTINCT r.code
    FROM public.user_role_assignments ura
    JOIN public.roles r ON r.id = ura.role_id AND r.status = 'ACTIVE'
    JOIN public.user_profiles p ON p.id = ura.user_id AND p.status = 'ACTIVE'
   WHERE p.auth_user_id = auth.uid()
     AND public.assignment_is_valid(ura.status, ura.valid_from, ura.valid_to)
     AND (
       ura.scope_type = 'GLOBAL'
       OR public.membership_is_valid(
            (SELECT m.status FROM public.organization_memberships m
              WHERE m.user_id = auth.uid() AND m.tenant_id = ura.tenant_id
              ORDER BY m.is_primary DESC LIMIT 1),
            (SELECT m.valid_from FROM public.organization_memberships m
              WHERE m.user_id = auth.uid() AND m.tenant_id = ura.tenant_id
              ORDER BY m.is_primary DESC LIMIT 1),
            (SELECT m.valid_to FROM public.organization_memberships m
              WHERE m.user_id = auth.uid() AND m.tenant_id = ura.tenant_id
              ORDER BY m.is_primary DESC LIMIT 1)
          )
     );
$$;

CREATE OR REPLACE FUNCTION public.current_user_permission_codes()
RETURNS SETOF text
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT DISTINCT perm.code
    FROM public.user_role_assignments ura
    JOIN public.roles r    ON r.id = ura.role_id AND r.status = 'ACTIVE'
    JOIN public.role_permissions rp ON rp.role_id = r.id
    JOIN public.permissions perm    ON perm.id = rp.permission_id AND perm.status = 'ACTIVE'
    JOIN public.user_profiles p     ON p.id = ura.user_id AND p.status = 'ACTIVE'
   WHERE p.auth_user_id = auth.uid()
     AND public.assignment_is_valid(ura.status, ura.valid_from, ura.valid_to);
$$;

CREATE OR REPLACE FUNCTION public.has_permission(p_permission_code text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.user_role_assignments ura
      JOIN public.roles r    ON r.id = ura.role_id AND r.status = 'ACTIVE'
      JOIN public.role_permissions rp ON rp.role_id = r.id
      JOIN public.permissions perm    ON perm.id = rp.permission_id AND perm.status = 'ACTIVE'
      JOIN public.user_profiles p     ON p.id = ura.user_id AND p.status = 'ACTIVE'
     WHERE p.auth_user_id = auth.uid()
       AND perm.code = p_permission_code
       AND public.assignment_is_valid(ura.status, ura.valid_from, ura.valid_to)
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission_in_tenant(
  p_permission_code text, p_tenant_id uuid
) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.user_role_assignments ura
      JOIN public.roles r    ON r.id = ura.role_id AND r.status = 'ACTIVE'
      JOIN public.role_permissions rp ON rp.role_id = r.id
      JOIN public.permissions perm    ON perm.id = rp.permission_id AND perm.status = 'ACTIVE'
      JOIN public.user_profiles p     ON p.id = ura.user_id AND p.status = 'ACTIVE'
     WHERE p.auth_user_id = auth.uid()
       AND perm.code = p_permission_code
       AND public.assignment_is_valid(ura.status, ura.valid_from, ura.valid_to)
       AND (ura.scope_type = 'GLOBAL' OR ura.tenant_id = p_tenant_id)
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission_in_facility(
  p_permission_code text, p_facility_id uuid
) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.user_role_assignments ura
      JOIN public.roles r    ON r.id = ura.role_id AND r.status = 'ACTIVE'
      JOIN public.role_permissions rp ON rp.role_id = r.id
      JOIN public.permissions perm    ON perm.id = rp.permission_id AND perm.status = 'ACTIVE'
      JOIN public.user_profiles p     ON p.id = ura.user_id AND p.status = 'ACTIVE'
      JOIN public.facilities f        ON f.id = p_facility_id
     WHERE p.auth_user_id = auth.uid()
       AND perm.code = p_permission_code
       AND public.assignment_is_valid(ura.status, ura.valid_from, ura.valid_to)
       AND (
         ura.scope_type = 'GLOBAL'
         OR (ura.scope_type = 'TENANT'   AND ura.tenant_id = f.tenant_id)
         OR (ura.scope_type = 'FACILITY' AND ura.facility_id = p_facility_id)
       )
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission_in_department(
  p_permission_code text, p_department_id uuid
) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.user_role_assignments ura
      JOIN public.roles r    ON r.id = ura.role_id AND r.status = 'ACTIVE'
      JOIN public.role_permissions rp ON rp.role_id = r.id
      JOIN public.permissions perm    ON perm.id = rp.permission_id AND perm.status = 'ACTIVE'
      JOIN public.user_profiles p     ON p.id = ura.user_id AND p.status = 'ACTIVE'
      JOIN public.departments d       ON d.id = p_department_id
     WHERE p.auth_user_id = auth.uid()
       AND perm.code = p_permission_code
       AND public.assignment_is_valid(ura.status, ura.valid_from, ura.valid_to)
       AND (
         ura.scope_type = 'GLOBAL'
         OR (ura.scope_type = 'TENANT'     AND ura.tenant_id = d.tenant_id)
         OR (ura.scope_type = 'FACILITY'   AND ura.facility_id = d.facility_id)
         OR (ura.scope_type = 'DEPARTMENT' AND ura.department_id = p_department_id)
       )
  );
$$;

CREATE OR REPLACE FUNCTION public.has_any_permission(p_permission_codes text[])
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.current_user_permission_codes() c
     WHERE c = ANY(p_permission_codes)
  );
$$;

CREATE OR REPLACE FUNCTION public.has_all_permissions(p_permission_codes text[])
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM unnest(p_permission_codes) x
     WHERE x NOT IN (SELECT c FROM public.current_user_permission_codes() c)
  );
$$;

-- Revoke PUBLIC and grant to authenticated
REVOKE ALL ON FUNCTION public.current_application_user_id()         FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_user_role_codes()             FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_user_permission_codes()       FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_permission(text)                  FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_permission_in_tenant(text,uuid)   FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_permission_in_facility(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_permission_in_department(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_any_permission(text[])            FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_all_permissions(text[])           FROM PUBLIC;
REVOKE ALL ON FUNCTION public.assignment_is_valid(public.assignment_status,timestamptz,timestamptz) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.current_application_user_id()         TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_user_role_codes()             TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_user_permission_codes()       TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_permission(text)                  TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_permission_in_tenant(text,uuid)   TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_permission_in_facility(text,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_permission_in_department(text,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_any_permission(text[])            TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_all_permissions(text[])           TO authenticated;

-- =========================================================================
-- RLS POLICIES
-- =========================================================================

-- user_profiles: self-read + admins via permission
CREATE POLICY user_profiles_select_self ON public.user_profiles
  FOR SELECT TO authenticated
  USING (auth_user_id = auth.uid());

CREATE POLICY user_profiles_select_admin ON public.user_profiles
  FOR SELECT TO authenticated
  USING (public.has_permission('identity.profile.read'));

-- permissions: authenticated read
CREATE POLICY permissions_select_authenticated ON public.permissions
  FOR SELECT TO authenticated
  USING (status = 'ACTIVE');

-- roles: system roles readable to all authenticated; tenant roles only to tenant members
CREATE POLICY roles_select_system ON public.roles
  FOR SELECT TO authenticated
  USING (is_system = true AND status = 'ACTIVE');

CREATE POLICY roles_select_tenant ON public.roles
  FOR SELECT TO authenticated
  USING (is_system = false AND tenant_id IS NOT NULL AND public.has_tenant_membership(tenant_id));

-- role_permissions: read when role is visible
CREATE POLICY role_permissions_select ON public.role_permissions
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.roles r
     WHERE r.id = role_permissions.role_id
       AND r.status = 'ACTIVE'
       AND (r.is_system = true OR public.has_tenant_membership(r.tenant_id))
  ));

-- user_role_assignments: self-read + admins via permission (scope-checked)
CREATE POLICY ura_select_self ON public.user_role_assignments
  FOR SELECT TO authenticated
  USING (user_id = public.current_application_user_id());

CREATE POLICY ura_select_admin ON public.user_role_assignments
  FOR SELECT TO authenticated
  USING (
    (scope_type = 'GLOBAL'     AND public.has_permission('identity.assignment.read'))
    OR (scope_type = 'TENANT'     AND public.has_permission_in_tenant('identity.assignment.read', tenant_id))
    OR (scope_type = 'FACILITY'   AND public.has_permission_in_facility('identity.assignment.read', facility_id))
    OR (scope_type = 'DEPARTMENT' AND public.has_permission_in_department('identity.assignment.read', department_id))
  );

-- =========================================================================
-- SEED — PERMISSION CATALOG
-- =========================================================================
INSERT INTO public.permissions (code, module, resource, action, description, risk_level) VALUES
  ('system.access.read',           'system','access','read',    'Baseline authenticated access',            'LOW'),
  ('system.settings.read',         'system','settings','read',  'Read system settings',                     'LOW'),
  ('system.settings.manage',       'system','settings','manage','Manage system settings',                   'HIGH'),

  ('organization.tenant.read',     'organization','tenant','read',        'Read tenant records',            'LOW'),
  ('organization.tenant.manage',   'organization','tenant','manage',      'Manage tenants',                 'CRITICAL'),
  ('organization.facility.read',   'organization','facility','read',      'Read facilities',                'LOW'),
  ('organization.facility.manage', 'organization','facility','manage',    'Manage facilities',              'HIGH'),
  ('organization.department.read', 'organization','department','read',    'Read departments',               'LOW'),
  ('organization.department.manage','organization','department','manage', 'Manage departments',             'HIGH'),
  ('organization.membership.read', 'organization','membership','read',    'Read organization memberships',  'LOW'),
  ('organization.membership.manage','organization','membership','manage', 'Manage memberships',             'HIGH'),

  ('identity.profile.read',        'identity','profile','read',       'Read user profiles',                 'MEDIUM'),
  ('identity.profile.manage',      'identity','profile','manage',     'Manage user profiles',               'HIGH'),
  ('identity.role.read',           'identity','role','read',          'Read roles',                         'LOW'),
  ('identity.role.manage',         'identity','role','manage',        'Manage roles',                       'CRITICAL'),
  ('identity.permission.read',     'identity','permission','read',    'Read permission catalog',            'LOW'),
  ('identity.assignment.read',     'identity','assignment','read',    'Read role assignments',              'MEDIUM'),
  ('identity.assignment.manage',   'identity','assignment','manage',  'Manage role assignments',            'CRITICAL'),

  ('training.class.read',          'training','class','read',         'Read training classes',              'LOW'),
  ('training.class.manage',        'training','class','manage',       'Manage training classes',            'MEDIUM'),
  ('training.attendance.read',     'training','attendance','read',    'Read attendance',                    'LOW'),
  ('training.attendance.manage',   'training','attendance','manage',  'Manage attendance',                  'MEDIUM'),
  ('training.result.read',         'training','result','read',        'Read training results',              'LOW'),
  ('training.result.manage',       'training','result','manage',      'Manage training results',            'MEDIUM'),
  ('training.certificate.read',    'training','certificate','read',   'Read certificates',                  'LOW'),
  ('training.certificate.issue',   'training','certificate','issue',  'Issue certificates',                 'HIGH'),

  ('referral.case.read',           'referral','case','read',          'Read referral cases',                'LOW'),
  ('referral.case.manage',         'referral','case','manage',        'Manage referral cases',              'MEDIUM'),
  ('referral.report.read',         'referral','report','read',        'Read referral reports',              'LOW');

-- =========================================================================
-- SEED — SYSTEM ROLES
-- =========================================================================
INSERT INTO public.roles (tenant_id, code, name, description, role_type, scope_type, is_system, status) VALUES
  (NULL,'SYSTEM_ADMIN',        'System Administrator','Full platform administrator',      'SYSTEM',    'GLOBAL',    true,'ACTIVE'),
  (NULL,'TENANT_ADMIN',        'Tenant Administrator','Administer a single tenant',       'TENANT',    'TENANT',    true,'ACTIVE'),
  (NULL,'FACILITY_ADMIN',      'Facility Administrator','Administer a facility',          'FACILITY',  'FACILITY',  true,'ACTIVE'),
  (NULL,'DEPARTMENT_MANAGER',  'Department Manager',   'Manage a department',             'DEPARTMENT','DEPARTMENT',true,'ACTIVE'),
  (NULL,'TRAINING_MANAGER',    'Training Manager',     'Manage training operations',      'TENANT',    'TENANT',    true,'ACTIVE'),
  (NULL,'TRAINING_COORDINATOR','Training Coordinator', 'Coordinate training activities',  'FACILITY',  'FACILITY',  true,'ACTIVE'),
  (NULL,'INSTRUCTOR',          'Instructor',           'Deliver training',                'FACILITY',  'FACILITY',  true,'ACTIVE'),
  (NULL,'LEARNER',             'Learner',              'Attend training',                 'TENANT',    'TENANT',    true,'ACTIVE'),
  (NULL,'REFERRAL_MANAGER',    'Referral Manager',     'Manage referral support',         'TENANT',    'TENANT',    true,'ACTIVE'),
  (NULL,'REPORT_VIEWER',       'Report Viewer',        'Read-only reporting access',      'TENANT',    'TENANT',    true,'ACTIVE'),
  (NULL,'AUDITOR',             'Auditor',              'Read-only audit access',          'SYSTEM',    'GLOBAL',    true,'ACTIVE');

-- =========================================================================
-- SEED — ROLE ↔ PERMISSION MAPPING
-- =========================================================================
WITH role_map(role_code, perm_code) AS (VALUES
  -- SYSTEM_ADMIN: every permission
  ('SYSTEM_ADMIN','system.access.read'),
  ('SYSTEM_ADMIN','system.settings.read'),
  ('SYSTEM_ADMIN','system.settings.manage'),
  ('SYSTEM_ADMIN','organization.tenant.read'),
  ('SYSTEM_ADMIN','organization.tenant.manage'),
  ('SYSTEM_ADMIN','organization.facility.read'),
  ('SYSTEM_ADMIN','organization.facility.manage'),
  ('SYSTEM_ADMIN','organization.department.read'),
  ('SYSTEM_ADMIN','organization.department.manage'),
  ('SYSTEM_ADMIN','organization.membership.read'),
  ('SYSTEM_ADMIN','organization.membership.manage'),
  ('SYSTEM_ADMIN','identity.profile.read'),
  ('SYSTEM_ADMIN','identity.profile.manage'),
  ('SYSTEM_ADMIN','identity.role.read'),
  ('SYSTEM_ADMIN','identity.role.manage'),
  ('SYSTEM_ADMIN','identity.permission.read'),
  ('SYSTEM_ADMIN','identity.assignment.read'),
  ('SYSTEM_ADMIN','identity.assignment.manage'),
  ('SYSTEM_ADMIN','training.class.read'),
  ('SYSTEM_ADMIN','training.class.manage'),
  ('SYSTEM_ADMIN','training.attendance.read'),
  ('SYSTEM_ADMIN','training.attendance.manage'),
  ('SYSTEM_ADMIN','training.result.read'),
  ('SYSTEM_ADMIN','training.result.manage'),
  ('SYSTEM_ADMIN','training.certificate.read'),
  ('SYSTEM_ADMIN','training.certificate.issue'),
  ('SYSTEM_ADMIN','referral.case.read'),
  ('SYSTEM_ADMIN','referral.case.manage'),
  ('SYSTEM_ADMIN','referral.report.read'),
  -- TENANT_ADMIN
  ('TENANT_ADMIN','system.access.read'),
  ('TENANT_ADMIN','organization.tenant.read'),
  ('TENANT_ADMIN','organization.facility.read'),
  ('TENANT_ADMIN','organization.facility.manage'),
  ('TENANT_ADMIN','organization.department.read'),
  ('TENANT_ADMIN','organization.department.manage'),
  ('TENANT_ADMIN','organization.membership.read'),
  ('TENANT_ADMIN','organization.membership.manage'),
  ('TENANT_ADMIN','identity.profile.read'),
  ('TENANT_ADMIN','identity.role.read'),
  ('TENANT_ADMIN','identity.permission.read'),
  ('TENANT_ADMIN','identity.assignment.read'),
  ('TENANT_ADMIN','identity.assignment.manage'),
  ('TENANT_ADMIN','training.class.read'),
  ('TENANT_ADMIN','training.class.manage'),
  ('TENANT_ADMIN','referral.case.read'),
  ('TENANT_ADMIN','referral.report.read'),
  -- FACILITY_ADMIN
  ('FACILITY_ADMIN','system.access.read'),
  ('FACILITY_ADMIN','organization.facility.read'),
  ('FACILITY_ADMIN','organization.department.read'),
  ('FACILITY_ADMIN','organization.department.manage'),
  ('FACILITY_ADMIN','organization.membership.read'),
  ('FACILITY_ADMIN','identity.profile.read'),
  ('FACILITY_ADMIN','identity.assignment.read'),
  ('FACILITY_ADMIN','training.class.read'),
  ('FACILITY_ADMIN','training.class.manage'),
  ('FACILITY_ADMIN','training.attendance.read'),
  ('FACILITY_ADMIN','training.attendance.manage'),
  ('FACILITY_ADMIN','referral.case.read'),
  -- DEPARTMENT_MANAGER
  ('DEPARTMENT_MANAGER','system.access.read'),
  ('DEPARTMENT_MANAGER','organization.department.read'),
  ('DEPARTMENT_MANAGER','organization.membership.read'),
  ('DEPARTMENT_MANAGER','training.class.read'),
  ('DEPARTMENT_MANAGER','training.attendance.read'),
  ('DEPARTMENT_MANAGER','training.attendance.manage'),
  ('DEPARTMENT_MANAGER','training.result.read'),
  -- TRAINING_MANAGER
  ('TRAINING_MANAGER','system.access.read'),
  ('TRAINING_MANAGER','organization.facility.read'),
  ('TRAINING_MANAGER','organization.department.read'),
  ('TRAINING_MANAGER','training.class.read'),
  ('TRAINING_MANAGER','training.class.manage'),
  ('TRAINING_MANAGER','training.attendance.read'),
  ('TRAINING_MANAGER','training.attendance.manage'),
  ('TRAINING_MANAGER','training.result.read'),
  ('TRAINING_MANAGER','training.result.manage'),
  ('TRAINING_MANAGER','training.certificate.read'),
  ('TRAINING_MANAGER','training.certificate.issue'),
  -- TRAINING_COORDINATOR
  ('TRAINING_COORDINATOR','system.access.read'),
  ('TRAINING_COORDINATOR','training.class.read'),
  ('TRAINING_COORDINATOR','training.class.manage'),
  ('TRAINING_COORDINATOR','training.attendance.read'),
  ('TRAINING_COORDINATOR','training.attendance.manage'),
  ('TRAINING_COORDINATOR','training.result.read'),
  -- INSTRUCTOR
  ('INSTRUCTOR','system.access.read'),
  ('INSTRUCTOR','training.class.read'),
  ('INSTRUCTOR','training.attendance.read'),
  ('INSTRUCTOR','training.attendance.manage'),
  ('INSTRUCTOR','training.result.read'),
  ('INSTRUCTOR','training.result.manage'),
  -- LEARNER
  ('LEARNER','system.access.read'),
  ('LEARNER','training.class.read'),
  ('LEARNER','training.attendance.read'),
  ('LEARNER','training.result.read'),
  ('LEARNER','training.certificate.read'),
  -- REFERRAL_MANAGER
  ('REFERRAL_MANAGER','system.access.read'),
  ('REFERRAL_MANAGER','organization.facility.read'),
  ('REFERRAL_MANAGER','referral.case.read'),
  ('REFERRAL_MANAGER','referral.case.manage'),
  ('REFERRAL_MANAGER','referral.report.read'),
  -- REPORT_VIEWER
  ('REPORT_VIEWER','system.access.read'),
  ('REPORT_VIEWER','training.class.read'),
  ('REPORT_VIEWER','training.result.read'),
  ('REPORT_VIEWER','referral.case.read'),
  ('REPORT_VIEWER','referral.report.read'),
  -- AUDITOR
  ('AUDITOR','system.access.read'),
  ('AUDITOR','identity.profile.read'),
  ('AUDITOR','identity.role.read'),
  ('AUDITOR','identity.permission.read'),
  ('AUDITOR','identity.assignment.read'),
  ('AUDITOR','organization.tenant.read'),
  ('AUDITOR','organization.facility.read'),
  ('AUDITOR','organization.department.read'),
  ('AUDITOR','organization.membership.read'),
  ('AUDITOR','training.class.read'),
  ('AUDITOR','training.result.read'),
  ('AUDITOR','training.certificate.read'),
  ('AUDITOR','referral.case.read'),
  ('AUDITOR','referral.report.read')
)
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
  FROM role_map rm
  JOIN public.roles r ON r.code = rm.role_code AND r.is_system = true
  JOIN public.permissions p ON p.code = rm.perm_code
ON CONFLICT DO NOTHING;
