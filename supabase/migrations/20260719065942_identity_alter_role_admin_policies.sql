-- Migration: 20260719065942_identity_alter_role_admin_policies
-- Purpose: Admin write policies on roles/role_permissions plus custom-role management RPCs (create/update/delete/set-permissions).
-- Scope: identity
-- Risk: LOW
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-1.2
-- Related stage: BE-1.2
-- Verification: SELECT 1 FROM pg_policies WHERE tablename='roles' AND policyname='roles_admin_write'; SELECT proname FROM pg_proc WHERE proname IN ('role_create','role_update','role_delete','role_set_permissions');
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md


-- Write policies on roles
DROP POLICY IF EXISTS roles_admin_write ON public.roles;
CREATE POLICY roles_admin_write ON public.roles
  FOR ALL
  USING (
    CASE
      WHEN is_system THEN public.has_permission('identity.role.manage')
      WHEN tenant_id IS NULL THEN public.has_permission('identity.role.manage')
      ELSE public.has_permission_in_tenant('identity.role.manage', tenant_id)
    END
  )
  WITH CHECK (
    CASE
      WHEN is_system THEN public.has_permission('identity.role.manage')
      WHEN tenant_id IS NULL THEN public.has_permission('identity.role.manage')
      ELSE public.has_permission_in_tenant('identity.role.manage', tenant_id)
    END
  );

-- Write policies on role_permissions (mirror parent role scope)
DROP POLICY IF EXISTS role_permissions_admin_write ON public.role_permissions;
CREATE POLICY role_permissions_admin_write ON public.role_permissions
  FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.roles r
    WHERE r.id = role_permissions.role_id
      AND CASE
        WHEN r.is_system THEN public.has_permission('identity.role.manage')
        WHEN r.tenant_id IS NULL THEN public.has_permission('identity.role.manage')
        ELSE public.has_permission_in_tenant('identity.role.manage', r.tenant_id)
      END
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.roles r
    WHERE r.id = role_permissions.role_id
      AND CASE
        WHEN r.is_system THEN public.has_permission('identity.role.manage')
        WHEN r.tenant_id IS NULL THEN public.has_permission('identity.role.manage')
        ELSE public.has_permission_in_tenant('identity.role.manage', r.tenant_id)
      END
  ));

-- Helper: check caller can manage a role
CREATE OR REPLACE FUNCTION public._can_manage_role(p_is_system boolean, p_tenant_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT CASE
    WHEN p_is_system OR p_tenant_id IS NULL THEN public.has_permission('identity.role.manage')
    ELSE public.has_permission_in_tenant('identity.role.manage', p_tenant_id)
  END;
$$;

-- Create role
CREATE OR REPLACE FUNCTION public.role_create(
  p_tenant_id uuid,
  p_code text,
  p_name text,
  p_description text,
  p_role_type role_type,
  p_scope_type permission_scope
) RETURNS public.roles
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_row public.roles;
BEGIN
  IF p_tenant_id IS NULL THEN
    RAISE EXCEPTION 'tenant_required' USING ERRCODE = '22004', MESSAGE = 'Vai trò tuỳ chỉnh phải thuộc một tenant';
  END IF;
  IF NOT public._can_manage_role(false, p_tenant_id) THEN
    RAISE EXCEPTION 'permission_denied' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (SELECT 1 FROM public.roles WHERE tenant_id = p_tenant_id AND code = p_code) THEN
    RAISE EXCEPTION 'role_code_exists' USING ERRCODE = '23505', MESSAGE = 'Mã vai trò đã tồn tại trong tenant';
  END IF;

  INSERT INTO public.roles (tenant_id, code, name, description, role_type, scope_type, is_system, status, created_by, updated_by)
  VALUES (p_tenant_id, p_code, p_name, NULLIF(p_description,''), p_role_type, p_scope_type, false, 'ACTIVE', auth.uid(), auth.uid())
  RETURNING * INTO v_row;
  RETURN v_row;
END; $$;

-- Update role
CREATE OR REPLACE FUNCTION public.role_update(
  p_id uuid,
  p_name text,
  p_description text,
  p_status role_status
) RETURNS public.roles
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_row public.roles;
BEGIN
  SELECT * INTO v_row FROM public.roles WHERE id = p_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'role_not_found' USING ERRCODE = '42704'; END IF;
  IF v_row.is_system THEN
    RAISE EXCEPTION 'system_role_immutable' USING ERRCODE = '42501', MESSAGE = 'Không được sửa vai trò hệ thống';
  END IF;
  IF NOT public._can_manage_role(v_row.is_system, v_row.tenant_id) THEN
    RAISE EXCEPTION 'permission_denied' USING ERRCODE = '42501';
  END IF;

  UPDATE public.roles
    SET name = COALESCE(NULLIF(p_name,''), name),
        description = NULLIF(p_description,''),
        status = COALESCE(p_status, status),
        updated_at = now(),
        updated_by = auth.uid(),
        row_version = row_version + 1
    WHERE id = p_id
    RETURNING * INTO v_row;
  RETURN v_row;
END; $$;

-- Delete role
CREATE OR REPLACE FUNCTION public.role_delete(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_row public.roles; v_assigned int;
BEGIN
  SELECT * INTO v_row FROM public.roles WHERE id = p_id;
  IF NOT FOUND THEN RETURN; END IF;
  IF v_row.is_system THEN
    RAISE EXCEPTION 'system_role_immutable' USING ERRCODE = '42501', MESSAGE = 'Không được xoá vai trò hệ thống';
  END IF;
  IF NOT public._can_manage_role(v_row.is_system, v_row.tenant_id) THEN
    RAISE EXCEPTION 'permission_denied' USING ERRCODE = '42501';
  END IF;
  SELECT count(*) INTO v_assigned FROM public.user_role_assignments WHERE role_id = p_id AND (revoked_at IS NULL);
  IF v_assigned > 0 THEN
    RAISE EXCEPTION 'role_in_use' USING ERRCODE = '23503', MESSAGE = format('Vai trò đang được gán cho %s người dùng', v_assigned);
  END IF;
  DELETE FROM public.role_permissions WHERE role_id = p_id;
  DELETE FROM public.roles WHERE id = p_id;
END; $$;

-- Set role permissions (replace full set)
CREATE OR REPLACE FUNCTION public.role_set_permissions(
  p_role_id uuid,
  p_permission_ids uuid[]
) RETURNS int
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_row public.roles; v_count int;
BEGIN
  SELECT * INTO v_row FROM public.roles WHERE id = p_role_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'role_not_found' USING ERRCODE = '42704'; END IF;
  IF v_row.is_system THEN
    RAISE EXCEPTION 'system_role_immutable' USING ERRCODE = '42501', MESSAGE = 'Không được sửa quyền của vai trò hệ thống';
  END IF;
  IF NOT public._can_manage_role(v_row.is_system, v_row.tenant_id) THEN
    RAISE EXCEPTION 'permission_denied' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.role_permissions
    WHERE role_id = p_role_id
      AND permission_id <> ALL (COALESCE(p_permission_ids, ARRAY[]::uuid[]));

  INSERT INTO public.role_permissions (role_id, permission_id, created_by)
  SELECT p_role_id, pid, auth.uid()
  FROM unnest(COALESCE(p_permission_ids, ARRAY[]::uuid[])) pid
  ON CONFLICT (role_id, permission_id) DO NOTHING;

  SELECT count(*) INTO v_count FROM public.role_permissions WHERE role_id = p_role_id;

  UPDATE public.roles SET updated_at = now(), updated_by = auth.uid(), row_version = row_version + 1 WHERE id = p_role_id;
  RETURN v_count;
END; $$;

GRANT EXECUTE ON FUNCTION public.role_create(uuid, text, text, text, role_type, permission_scope) TO authenticated;
GRANT EXECUTE ON FUNCTION public.role_update(uuid, text, text, role_status) TO authenticated;
GRANT EXECUTE ON FUNCTION public.role_delete(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.role_set_permissions(uuid, uuid[]) TO authenticated;
