
-- BE-1.3 Authorization Runtime Hardening
-- Migration: be-1.3_authorization_runtime_hardening
-- Scope: security, authorization, rbac, rls
-- Risk: HIGH
-- Backward compatible: YES (additive)
-- Data migration: YES (seed role_grant_rules)
-- Requires downtime: NO
-- Author: BE-1.3
-- Related stage: BE-1.3
-- Verification: SELECT count(*) FROM public.role_grant_rules; SELECT public.authorization_model_version();
-- Rollback strategy: Forward-fix only per BE-0.4 governance.

-- =========================================================================
-- Authorization model version (bumped when semantics change)
-- =========================================================================
CREATE OR REPLACE FUNCTION public.authorization_model_version()
RETURNS integer LANGUAGE sql IMMUTABLE
SET search_path = public
AS $$ SELECT 1 $$;

REVOKE ALL ON FUNCTION public.authorization_model_version() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.authorization_model_version() TO authenticated;

-- =========================================================================
-- assignment_is_effective(ura row) — deterministic validity
-- Wraps assignment_is_valid + status semantics for readability.
-- =========================================================================
CREATE OR REPLACE FUNCTION public.assignment_is_effective(p_assignment_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.user_role_assignments ura
      JOIN public.roles r ON r.id = ura.role_id AND r.status = 'ACTIVE'
      JOIN public.user_profiles p ON p.id = ura.user_id AND p.status = 'ACTIVE'
     WHERE ura.id = p_assignment_id
       AND public.assignment_is_valid(ura.status, ura.valid_from, ura.valid_to)
  );
$$;
REVOKE ALL ON FUNCTION public.assignment_is_effective(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.assignment_is_effective(uuid) TO authenticated;

-- =========================================================================
-- role_grant_rules — deterministic grant ceilings
-- =========================================================================
CREATE TABLE public.role_grant_rules (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grantor_role_code   text NOT NULL,
  grantable_role_code text NOT NULL,
  max_scope_type      public.permission_scope NOT NULL,
  tenant_bounded      boolean NOT NULL DEFAULT true,
  created_at          timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT role_grant_rules_uniq UNIQUE (grantor_role_code, grantable_role_code, max_scope_type),
  CONSTRAINT role_grant_rules_no_wildcard CHECK (
    grantor_role_code <> '*' AND grantable_role_code <> '*'
  )
);
CREATE INDEX role_grant_rules_grantor_idx ON public.role_grant_rules (grantor_role_code);

GRANT SELECT ON public.role_grant_rules TO authenticated;
GRANT ALL    ON public.role_grant_rules TO service_role;

ALTER TABLE public.role_grant_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_grant_rules FORCE  ROW LEVEL SECURITY;

CREATE POLICY role_grant_rules_select_authenticated ON public.role_grant_rules
  FOR SELECT TO authenticated USING (true);

-- Seed grant ceilings — least privilege, no wildcards.
-- SYSTEM_ADMIN may grant every system role at GLOBAL; also tenant-scoped where role permits.
INSERT INTO public.role_grant_rules (grantor_role_code, grantable_role_code, max_scope_type, tenant_bounded) VALUES
  ('SYSTEM_ADMIN','SYSTEM_ADMIN','GLOBAL',false),
  ('SYSTEM_ADMIN','TENANT_ADMIN','TENANT',false),
  ('SYSTEM_ADMIN','FACILITY_ADMIN','FACILITY',false),
  ('SYSTEM_ADMIN','DEPARTMENT_MANAGER','DEPARTMENT',false),
  ('SYSTEM_ADMIN','TRAINING_MANAGER','TENANT',false),
  ('SYSTEM_ADMIN','TRAINING_COORDINATOR','FACILITY',false),
  ('SYSTEM_ADMIN','INSTRUCTOR','FACILITY',false),
  ('SYSTEM_ADMIN','LEARNER','DEPARTMENT',false),
  ('SYSTEM_ADMIN','REFERRAL_MANAGER','TENANT',false),
  ('SYSTEM_ADMIN','REPORT_VIEWER','TENANT',false),
  ('SYSTEM_ADMIN','AUDITOR','GLOBAL',false),
  -- TENANT_ADMIN: scoped strictly inside its tenant, cannot grant SYSTEM_ADMIN
  ('TENANT_ADMIN','TENANT_ADMIN','TENANT',true),
  ('TENANT_ADMIN','FACILITY_ADMIN','FACILITY',true),
  ('TENANT_ADMIN','DEPARTMENT_MANAGER','DEPARTMENT',true),
  ('TENANT_ADMIN','TRAINING_MANAGER','TENANT',true),
  ('TENANT_ADMIN','TRAINING_COORDINATOR','FACILITY',true),
  ('TENANT_ADMIN','INSTRUCTOR','FACILITY',true),
  ('TENANT_ADMIN','LEARNER','DEPARTMENT',true),
  ('TENANT_ADMIN','REFERRAL_MANAGER','TENANT',true),
  ('TENANT_ADMIN','REPORT_VIEWER','TENANT',true),
  -- FACILITY_ADMIN: cannot grant tenant-level, only facility/department scope
  ('FACILITY_ADMIN','TRAINING_COORDINATOR','FACILITY',true),
  ('FACILITY_ADMIN','INSTRUCTOR','FACILITY',true),
  ('FACILITY_ADMIN','DEPARTMENT_MANAGER','DEPARTMENT',true),
  ('FACILITY_ADMIN','LEARNER','DEPARTMENT',true),
  -- DEPARTMENT_MANAGER: only LEARNER within its department
  ('DEPARTMENT_MANAGER','LEARNER','DEPARTMENT',true);

-- =========================================================================
-- can_grant_role(...) — deterministic anti-escalation check.
-- Returns true iff caller has at least one ACTIVE role assignment whose
-- role_code is a grantor for p_grantable_role_code at a scope covering the
-- target scope.
-- =========================================================================
CREATE OR REPLACE FUNCTION public.can_grant_role(
  p_grantable_role_code text,
  p_target_scope        public.permission_scope,
  p_target_tenant_id    uuid,
  p_target_facility_id  uuid,
  p_target_department_id uuid
) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  WITH caller_assignments AS (
    SELECT r.code AS role_code, ura.scope_type, ura.tenant_id, ura.facility_id, ura.department_id
      FROM public.user_role_assignments ura
      JOIN public.roles r ON r.id = ura.role_id AND r.status = 'ACTIVE'
      JOIN public.user_profiles p ON p.id = ura.user_id AND p.status = 'ACTIVE'
     WHERE p.auth_user_id = auth.uid()
       AND public.assignment_is_valid(ura.status, ura.valid_from, ura.valid_to)
  )
  SELECT EXISTS (
    SELECT 1
      FROM caller_assignments ca
      JOIN public.role_grant_rules rgr
        ON rgr.grantor_role_code = ca.role_code
       AND rgr.grantable_role_code = p_grantable_role_code
     WHERE
       -- caller scope must contain target scope
       (
         ca.scope_type = 'GLOBAL'
         OR (ca.scope_type = 'TENANT'
             AND p_target_scope IN ('TENANT','FACILITY','DEPARTMENT')
             AND ca.tenant_id = p_target_tenant_id)
         OR (ca.scope_type = 'FACILITY'
             AND p_target_scope IN ('FACILITY','DEPARTMENT')
             AND ca.tenant_id = p_target_tenant_id
             AND ca.facility_id = p_target_facility_id)
         OR (ca.scope_type = 'DEPARTMENT'
             AND p_target_scope = 'DEPARTMENT'
             AND ca.tenant_id = p_target_tenant_id
             AND ca.facility_id = p_target_facility_id
             AND ca.department_id = p_target_department_id)
       )
       -- target scope must be within rule's max_scope_type
       AND (
         (rgr.max_scope_type = 'GLOBAL')
         OR (rgr.max_scope_type = 'TENANT'     AND p_target_scope IN ('TENANT','FACILITY','DEPARTMENT'))
         OR (rgr.max_scope_type = 'FACILITY'   AND p_target_scope IN ('FACILITY','DEPARTMENT'))
         OR (rgr.max_scope_type = 'DEPARTMENT' AND p_target_scope = 'DEPARTMENT')
       )
  );
$$;
REVOKE ALL ON FUNCTION public.can_grant_role(text,public.permission_scope,uuid,uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_grant_role(text,public.permission_scope,uuid,uuid,uuid) TO authenticated;

-- =========================================================================
-- grant_user_role_assignment — trusted mutation RPC
-- Enforces: no self-grant, target profile/membership valid, role active,
-- can_grant_role passes, deterministic dedupe of active assignments.
-- =========================================================================
CREATE OR REPLACE FUNCTION public.grant_user_role_assignment(
  p_target_user_id   uuid,
  p_role_code        text,
  p_scope_type       public.permission_scope,
  p_tenant_id        uuid,
  p_facility_id      uuid,
  p_department_id    uuid,
  p_valid_from       timestamptz DEFAULT NULL,
  p_valid_to         timestamptz DEFAULT NULL,
  p_grant_reason     text        DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_profile   uuid;
  v_role_id          uuid;
  v_role_scope       public.permission_scope;
  v_target_status    public.user_profile_status;
  v_existing_id      uuid;
  v_new_id           uuid;
BEGIN
  v_caller_profile := public.current_application_user_id();
  IF v_caller_profile IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '28000';
  END IF;

  IF v_caller_profile = p_target_user_id THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: self_grant_forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT status INTO v_target_status FROM public.user_profiles WHERE id = p_target_user_id;
  IF v_target_status IS NULL THEN
    RAISE EXCEPTION 'NOT_FOUND: target_profile' USING ERRCODE = 'P0002';
  END IF;
  IF v_target_status <> 'ACTIVE' THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: target_profile_inactive' USING ERRCODE = '22000';
  END IF;

  SELECT r.id, r.scope_type INTO v_role_id, v_role_scope
    FROM public.roles r
   WHERE r.code = p_role_code AND r.status = 'ACTIVE'
     AND (r.is_system = true OR r.tenant_id = p_tenant_id)
   LIMIT 1;
  IF v_role_id IS NULL THEN
    RAISE EXCEPTION 'NOT_FOUND: role' USING ERRCODE = 'P0002';
  END IF;
  IF v_role_scope <> p_scope_type THEN
    RAISE EXCEPTION 'VALIDATION_ERROR: scope_role_mismatch' USING ERRCODE = '22000';
  END IF;

  -- Target must have organization membership when scope is not GLOBAL
  IF p_scope_type <> 'GLOBAL' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.organization_memberships m
        JOIN public.user_profiles p ON p.auth_user_id = m.user_id
       WHERE p.id = p_target_user_id
         AND m.tenant_id = p_tenant_id
         AND public.membership_is_valid(m.status, m.valid_from, m.valid_to)
    ) THEN
      RAISE EXCEPTION 'VALIDATION_ERROR: target_membership_invalid' USING ERRCODE = '22000';
    END IF;
  END IF;

  IF NOT public.can_grant_role(p_role_code, p_scope_type, p_tenant_id, p_facility_id, p_department_id) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: grant_ceiling' USING ERRCODE = '42501';
  END IF;

  -- Deterministic dedupe of existing ACTIVE assignment
  SELECT id INTO v_existing_id
    FROM public.user_role_assignments
   WHERE user_id = p_target_user_id
     AND role_id = v_role_id
     AND scope_type = p_scope_type
     AND tenant_id     IS NOT DISTINCT FROM p_tenant_id
     AND facility_id   IS NOT DISTINCT FROM p_facility_id
     AND department_id IS NOT DISTINCT FROM p_department_id
     AND status = 'ACTIVE'
   LIMIT 1;
  IF v_existing_id IS NOT NULL THEN
    RETURN v_existing_id;
  END IF;

  INSERT INTO public.user_role_assignments (
    user_id, role_id, tenant_id, facility_id, department_id, scope_type,
    status, valid_from, valid_to, granted_by, grant_reason, created_by, updated_by
  ) VALUES (
    p_target_user_id, v_role_id, p_tenant_id, p_facility_id, p_department_id, p_scope_type,
    'ACTIVE', p_valid_from, p_valid_to, v_caller_profile, p_grant_reason, v_caller_profile, v_caller_profile
  )
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;
REVOKE ALL ON FUNCTION public.grant_user_role_assignment(uuid,text,public.permission_scope,uuid,uuid,uuid,timestamptz,timestamptz,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.grant_user_role_assignment(uuid,text,public.permission_scope,uuid,uuid,uuid,timestamptz,timestamptz,text) TO authenticated;

-- =========================================================================
-- revoke_user_role_assignment — optimistic concurrency via row_version
-- =========================================================================
CREATE OR REPLACE FUNCTION public.revoke_user_role_assignment(
  p_assignment_id     uuid,
  p_expected_version  bigint
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_profile uuid;
  v_ura            public.user_role_assignments%ROWTYPE;
  v_role_code      text;
BEGIN
  v_caller_profile := public.current_application_user_id();
  IF v_caller_profile IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '28000';
  END IF;

  SELECT * INTO v_ura FROM public.user_role_assignments WHERE id = p_assignment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: assignment' USING ERRCODE = 'P0002';
  END IF;
  IF v_ura.row_version <> p_expected_version THEN
    RAISE EXCEPTION 'STALE_VERSION' USING ERRCODE = '40001';
  END IF;
  IF v_ura.user_id = v_caller_profile THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: self_revoke_forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT code INTO v_role_code FROM public.roles WHERE id = v_ura.role_id;
  IF NOT public.can_grant_role(v_role_code, v_ura.scope_type, v_ura.tenant_id, v_ura.facility_id, v_ura.department_id) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: grant_ceiling' USING ERRCODE = '42501';
  END IF;

  IF v_ura.status = 'REVOKED' THEN
    RETURN; -- idempotent
  END IF;

  UPDATE public.user_role_assignments
     SET status = 'REVOKED',
         valid_to = LEAST(COALESCE(valid_to, now()), now()),
         updated_by = v_caller_profile,
         row_version = row_version + 1
   WHERE id = p_assignment_id;
END;
$$;
REVOKE ALL ON FUNCTION public.revoke_user_role_assignment(uuid,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.revoke_user_role_assignment(uuid,bigint) TO authenticated;

-- =========================================================================
-- suspend_user_role_assignment / resume_user_role_assignment
-- =========================================================================
CREATE OR REPLACE FUNCTION public.suspend_user_role_assignment(
  p_assignment_id    uuid,
  p_expected_version bigint
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_profile uuid;
  v_ura            public.user_role_assignments%ROWTYPE;
  v_role_code      text;
BEGIN
  v_caller_profile := public.current_application_user_id();
  IF v_caller_profile IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '28000';
  END IF;
  SELECT * INTO v_ura FROM public.user_role_assignments WHERE id = p_assignment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: assignment' USING ERRCODE = 'P0002';
  END IF;
  IF v_ura.row_version <> p_expected_version THEN
    RAISE EXCEPTION 'STALE_VERSION' USING ERRCODE = '40001';
  END IF;
  IF v_ura.user_id = v_caller_profile THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: self_suspend_forbidden' USING ERRCODE = '42501';
  END IF;
  SELECT code INTO v_role_code FROM public.roles WHERE id = v_ura.role_id;
  IF NOT public.can_grant_role(v_role_code, v_ura.scope_type, v_ura.tenant_id, v_ura.facility_id, v_ura.department_id) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: grant_ceiling' USING ERRCODE = '42501';
  END IF;
  IF v_ura.status IN ('REVOKED','EXPIRED') THEN
    RAISE EXCEPTION 'CONFLICT: terminal_state' USING ERRCODE = '55000';
  END IF;
  IF v_ura.status = 'SUSPENDED' THEN
    RETURN;
  END IF;
  UPDATE public.user_role_assignments
     SET status = 'SUSPENDED',
         updated_by = v_caller_profile,
         row_version = row_version + 1
   WHERE id = p_assignment_id;
END;
$$;
REVOKE ALL ON FUNCTION public.suspend_user_role_assignment(uuid,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.suspend_user_role_assignment(uuid,bigint) TO authenticated;

CREATE OR REPLACE FUNCTION public.resume_user_role_assignment(
  p_assignment_id    uuid,
  p_expected_version bigint
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_profile uuid;
  v_ura            public.user_role_assignments%ROWTYPE;
  v_role_code      text;
BEGIN
  v_caller_profile := public.current_application_user_id();
  IF v_caller_profile IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '28000';
  END IF;
  SELECT * INTO v_ura FROM public.user_role_assignments WHERE id = p_assignment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'NOT_FOUND: assignment' USING ERRCODE = 'P0002';
  END IF;
  IF v_ura.row_version <> p_expected_version THEN
    RAISE EXCEPTION 'STALE_VERSION' USING ERRCODE = '40001';
  END IF;
  IF v_ura.user_id = v_caller_profile THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: self_resume_forbidden' USING ERRCODE = '42501';
  END IF;
  SELECT code INTO v_role_code FROM public.roles WHERE id = v_ura.role_id;
  IF NOT public.can_grant_role(v_role_code, v_ura.scope_type, v_ura.tenant_id, v_ura.facility_id, v_ura.department_id) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: grant_ceiling' USING ERRCODE = '42501';
  END IF;
  IF v_ura.status IN ('REVOKED','EXPIRED') THEN
    RAISE EXCEPTION 'CONFLICT: terminal_state' USING ERRCODE = '55000';
  END IF;
  IF v_ura.status = 'ACTIVE' THEN
    RETURN;
  END IF;
  UPDATE public.user_role_assignments
     SET status = 'ACTIVE',
         updated_by = v_caller_profile,
         row_version = row_version + 1
   WHERE id = p_assignment_id;
END;
$$;
REVOKE ALL ON FUNCTION public.resume_user_role_assignment(uuid,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resume_user_role_assignment(uuid,bigint) TO authenticated;

-- =========================================================================
-- get_current_access_context() — sanitized read model
-- =========================================================================
CREATE OR REPLACE FUNCTION public.get_current_access_context()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile  public.user_profiles%ROWTYPE;
  v_roles    jsonb;
  v_perms    jsonb;
  v_scopes   jsonb;
BEGIN
  SELECT * INTO v_profile FROM public.user_profiles
    WHERE auth_user_id = auth.uid() AND status = 'ACTIVE' LIMIT 1;

  IF v_profile.id IS NULL THEN
    RETURN jsonb_build_object(
      'user', NULL,
      'roleCodes', '[]'::jsonb,
      'permissionCodes', '[]'::jsonb,
      'scopes', '[]'::jsonb,
      'generatedAt', to_jsonb(now()),
      'authorizationModelVersion', public.authorization_model_version()
    );
  END IF;

  SELECT COALESCE(jsonb_agg(DISTINCT r.code ORDER BY r.code), '[]'::jsonb)
    INTO v_roles
    FROM public.user_role_assignments ura
    JOIN public.roles r ON r.id = ura.role_id AND r.status = 'ACTIVE'
   WHERE ura.user_id = v_profile.id
     AND public.assignment_is_valid(ura.status, ura.valid_from, ura.valid_to);

  SELECT COALESCE(jsonb_agg(DISTINCT perm.code ORDER BY perm.code), '[]'::jsonb)
    INTO v_perms
    FROM public.user_role_assignments ura
    JOIN public.roles r    ON r.id = ura.role_id AND r.status = 'ACTIVE'
    JOIN public.role_permissions rp ON rp.role_id = r.id
    JOIN public.permissions perm    ON perm.id = rp.permission_id AND perm.status = 'ACTIVE'
   WHERE ura.user_id = v_profile.id
     AND public.assignment_is_valid(ura.status, ura.valid_from, ura.valid_to);

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'scopeType',    ura.scope_type,
      'tenantId',     ura.tenant_id,
      'facilityId',   ura.facility_id,
      'departmentId', ura.department_id
    ) ORDER BY jsonb_build_object(
      'scopeType', ura.scope_type::text,
      'tenantId',  COALESCE(ura.tenant_id::text,''),
      'facilityId',COALESCE(ura.facility_id::text,''),
      'departmentId',COALESCE(ura.department_id::text,'')
    )), '[]'::jsonb)
    INTO v_scopes
    FROM public.user_role_assignments ura
   WHERE ura.user_id = v_profile.id
     AND public.assignment_is_valid(ura.status, ura.valid_from, ura.valid_to);

  RETURN jsonb_build_object(
    'user', jsonb_build_object(
      'id',           v_profile.id,
      'authUserId',   v_profile.auth_user_id,
      'displayName',  v_profile.display_name,
      'status',       v_profile.status
    ),
    'roleCodes',       v_roles,
    'permissionCodes', v_perms,
    'scopes',          v_scopes,
    'generatedAt',     to_jsonb(now()),
    'authorizationModelVersion', public.authorization_model_version()
  );
END;
$$;
REVOKE ALL ON FUNCTION public.get_current_access_context() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_current_access_context() TO authenticated;

-- =========================================================================
-- Defensive: revoke residual PUBLIC on identity tables' policies-only reads.
-- (Tables were created with authenticated grants; ensure no anon leakage.)
-- =========================================================================
REVOKE ALL ON public.user_profiles           FROM PUBLIC;
REVOKE ALL ON public.roles                   FROM PUBLIC;
REVOKE ALL ON public.permissions             FROM PUBLIC;
REVOKE ALL ON public.role_permissions        FROM PUBLIC;
REVOKE ALL ON public.user_role_assignments   FROM PUBLIC;
REVOKE ALL ON public.role_grant_rules        FROM PUBLIC;
