
-- Admin list functions (bypass RLS for org managers)
CREATE OR REPLACE FUNCTION public.admin_list_tenants()
RETURNS SETOF public.tenants
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT (public.has_permission('organization.tenant.read') OR public.has_permission('organization.tenant.manage')) THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT * FROM public.tenants ORDER BY name;
END $$;

CREATE OR REPLACE FUNCTION public.admin_list_facilities(p_tenant_id uuid DEFAULT NULL)
RETURNS SETOF public.facilities
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT (public.has_permission('organization.facility.read') OR public.has_permission('organization.facility.manage')) THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT * FROM public.facilities
    WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id)
    ORDER BY name;
END $$;

CREATE OR REPLACE FUNCTION public.admin_list_departments(p_tenant_id uuid DEFAULT NULL, p_facility_id uuid DEFAULT NULL)
RETURNS SETOF public.departments
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT (public.has_permission('organization.department.read') OR public.has_permission('organization.department.manage')) THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT * FROM public.departments
    WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id)
      AND (p_facility_id IS NULL OR facility_id = p_facility_id)
    ORDER BY sort_order, name;
END $$;

-- Tenants CRUD
CREATE OR REPLACE FUNCTION public.admin_upsert_tenant(
  p_id uuid,
  p_code text,
  p_name text,
  p_short_name text DEFAULT NULL,
  p_status public.tenant_status DEFAULT 'ACTIVE',
  p_default_locale text DEFAULT 'vi',
  p_timezone text DEFAULT 'Asia/Ho_Chi_Minh'
) RETURNS public.tenants
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_row public.tenants; v_uid uuid;
BEGIN
  IF NOT public.has_permission('organization.tenant.manage') THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO v_uid FROM public.user_profiles WHERE auth_user_id = auth.uid();

  IF p_id IS NULL THEN
    INSERT INTO public.tenants(code, name, short_name, status, default_locale, timezone, created_by, updated_by)
    VALUES (p_code, p_name, p_short_name, p_status, p_default_locale, p_timezone, v_uid, v_uid)
    RETURNING * INTO v_row;
  ELSE
    UPDATE public.tenants SET
      code = p_code, name = p_name, short_name = p_short_name,
      status = p_status, default_locale = p_default_locale, timezone = p_timezone,
      updated_by = v_uid, row_version = row_version + 1
    WHERE id = p_id RETURNING * INTO v_row;
    IF NOT FOUND THEN RAISE EXCEPTION 'tenant_not_found' USING ERRCODE = 'P0002'; END IF;
  END IF;
  RETURN v_row;
END $$;

CREATE OR REPLACE FUNCTION public.admin_delete_tenant(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.has_permission('organization.tenant.manage') THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.tenants WHERE id = p_id;
END $$;

-- Facilities CRUD
CREATE OR REPLACE FUNCTION public.admin_upsert_facility(
  p_id uuid,
  p_tenant_id uuid,
  p_code text,
  p_name text,
  p_short_name text DEFAULT NULL,
  p_facility_type public.facility_type DEFAULT 'HOSPITAL',
  p_status public.facility_status DEFAULT 'ACTIVE',
  p_province_code text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_email text DEFAULT NULL,
  p_timezone text DEFAULT 'Asia/Ho_Chi_Minh'
) RETURNS public.facilities
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_row public.facilities; v_uid uuid;
BEGIN
  IF NOT public.has_permission('organization.facility.manage') THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO v_uid FROM public.user_profiles WHERE auth_user_id = auth.uid();

  IF p_id IS NULL THEN
    INSERT INTO public.facilities(tenant_id, code, name, short_name, facility_type, status, province_code, phone, email, timezone, created_by, updated_by)
    VALUES (p_tenant_id, p_code, p_name, p_short_name, p_facility_type, p_status, p_province_code, p_phone, p_email, p_timezone, v_uid, v_uid)
    RETURNING * INTO v_row;
  ELSE
    UPDATE public.facilities SET
      code = p_code, name = p_name, short_name = p_short_name,
      facility_type = p_facility_type, status = p_status,
      province_code = p_province_code, phone = p_phone, email = p_email, timezone = p_timezone,
      updated_by = v_uid, row_version = row_version + 1
    WHERE id = p_id RETURNING * INTO v_row;
    IF NOT FOUND THEN RAISE EXCEPTION 'facility_not_found' USING ERRCODE = 'P0002'; END IF;
  END IF;
  RETURN v_row;
END $$;

CREATE OR REPLACE FUNCTION public.admin_delete_facility(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.has_permission('organization.facility.manage') THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.facilities WHERE id = p_id;
END $$;

-- Departments CRUD
CREATE OR REPLACE FUNCTION public.admin_upsert_department(
  p_id uuid,
  p_tenant_id uuid,
  p_facility_id uuid,
  p_code text,
  p_name text,
  p_short_name text DEFAULT NULL,
  p_department_type public.department_type DEFAULT 'CLINICAL',
  p_status public.department_status DEFAULT 'ACTIVE',
  p_parent_department_id uuid DEFAULT NULL,
  p_sort_order integer DEFAULT 0
) RETURNS public.departments
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_row public.departments; v_uid uuid;
BEGIN
  IF NOT public.has_permission('organization.department.manage') THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO v_uid FROM public.user_profiles WHERE auth_user_id = auth.uid();

  IF p_id IS NULL THEN
    INSERT INTO public.departments(tenant_id, facility_id, code, name, short_name, department_type, status, parent_department_id, sort_order, created_by, updated_by)
    VALUES (p_tenant_id, p_facility_id, p_code, p_name, p_short_name, p_department_type, p_status, p_parent_department_id, p_sort_order, v_uid, v_uid)
    RETURNING * INTO v_row;
  ELSE
    UPDATE public.departments SET
      code = p_code, name = p_name, short_name = p_short_name,
      department_type = p_department_type, status = p_status,
      parent_department_id = p_parent_department_id, sort_order = p_sort_order,
      updated_by = v_uid, row_version = row_version + 1
    WHERE id = p_id RETURNING * INTO v_row;
    IF NOT FOUND THEN RAISE EXCEPTION 'department_not_found' USING ERRCODE = 'P0002'; END IF;
  END IF;
  RETURN v_row;
END $$;

CREATE OR REPLACE FUNCTION public.admin_delete_department(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.has_permission('organization.department.manage') THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.departments WHERE id = p_id;
END $$;

-- Memberships CRUD
CREATE OR REPLACE FUNCTION public.admin_list_memberships(
  p_tenant_id uuid DEFAULT NULL,
  p_user_id uuid DEFAULT NULL
)
RETURNS SETOF public.organization_memberships
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT (public.has_permission('organization.membership.read') OR public.has_permission('organization.membership.manage')) THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT * FROM public.organization_memberships
    WHERE (p_tenant_id IS NULL OR tenant_id = p_tenant_id)
      AND (p_user_id IS NULL OR user_id = p_user_id)
    ORDER BY created_at DESC;
END $$;

CREATE OR REPLACE FUNCTION public.admin_upsert_membership(
  p_id uuid,
  p_tenant_id uuid,
  p_user_id uuid,
  p_facility_id uuid DEFAULT NULL,
  p_department_id uuid DEFAULT NULL,
  p_membership_type public.membership_type DEFAULT 'STAFF',
  p_is_primary boolean DEFAULT false,
  p_status public.membership_status DEFAULT 'ACTIVE',
  p_valid_from timestamptz DEFAULT NULL,
  p_valid_to timestamptz DEFAULT NULL
) RETURNS public.organization_memberships
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_row public.organization_memberships; v_uid uuid;
BEGIN
  IF NOT public.has_permission('organization.membership.manage') THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO v_uid FROM public.user_profiles WHERE auth_user_id = auth.uid();

  IF p_is_primary THEN
    UPDATE public.organization_memberships SET is_primary = false, updated_by = v_uid, row_version = row_version + 1
      WHERE tenant_id = p_tenant_id AND user_id = p_user_id AND is_primary = true AND (p_id IS NULL OR id <> p_id);
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.organization_memberships(tenant_id, user_id, facility_id, department_id, membership_type, is_primary, status, valid_from, valid_to, created_by, updated_by)
    VALUES (p_tenant_id, p_user_id, p_facility_id, p_department_id, p_membership_type, p_is_primary, p_status, p_valid_from, p_valid_to, v_uid, v_uid)
    RETURNING * INTO v_row;
  ELSE
    UPDATE public.organization_memberships SET
      tenant_id = p_tenant_id, user_id = p_user_id, facility_id = p_facility_id, department_id = p_department_id,
      membership_type = p_membership_type, is_primary = p_is_primary, status = p_status,
      valid_from = p_valid_from, valid_to = p_valid_to,
      updated_by = v_uid, row_version = row_version + 1
    WHERE id = p_id RETURNING * INTO v_row;
    IF NOT FOUND THEN RAISE EXCEPTION 'membership_not_found' USING ERRCODE = 'P0002'; END IF;
  END IF;
  RETURN v_row;
END $$;

CREATE OR REPLACE FUNCTION public.admin_delete_membership(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.has_permission('organization.membership.manage') THEN
    RAISE EXCEPTION 'insufficient_privilege' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.organization_memberships WHERE id = p_id;
END $$;

REVOKE ALL ON FUNCTION public.admin_list_tenants() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_facilities(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_departments(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_list_memberships(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_upsert_tenant(uuid, text, text, text, public.tenant_status, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_delete_tenant(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_upsert_facility(uuid, uuid, text, text, text, public.facility_type, public.facility_status, text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_delete_facility(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_upsert_department(uuid, uuid, uuid, text, text, text, public.department_type, public.department_status, uuid, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_delete_department(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_upsert_membership(uuid, uuid, uuid, uuid, uuid, public.membership_type, boolean, public.membership_status, timestamptz, timestamptz) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_delete_membership(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.admin_list_tenants() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_facilities(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_departments(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_memberships(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_tenant(uuid, text, text, text, public.tenant_status, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_tenant(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_facility(uuid, uuid, text, text, text, public.facility_type, public.facility_status, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_facility(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_department(uuid, uuid, uuid, text, text, text, public.department_type, public.department_status, uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_department(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_membership(uuid, uuid, uuid, uuid, uuid, public.membership_type, boolean, public.membership_status, timestamptz, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_membership(uuid) TO authenticated;
