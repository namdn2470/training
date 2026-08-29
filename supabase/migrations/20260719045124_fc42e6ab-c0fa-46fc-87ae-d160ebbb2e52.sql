
-- Admin RPCs to manage user profiles: update fields, change status
CREATE OR REPLACE FUNCTION public.admin_update_user_profile(
  p_profile_id uuid,
  p_display_name text,
  p_full_name text,
  p_job_title text,
  p_phone text,
  p_expected_version bigint
) RETURNS public.user_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.user_profiles;
BEGIN
  IF NOT public.has_permission('identity.profile.manage') THEN
    RAISE EXCEPTION 'insufficient_permission' USING ERRCODE = '42501';
  END IF;

  UPDATE public.user_profiles
  SET display_name = COALESCE(NULLIF(trim(p_display_name), ''), display_name),
      full_name = p_full_name,
      job_title = p_job_title,
      phone = p_phone,
      updated_at = now(),
      updated_by = auth.uid(),
      row_version = row_version + 1
  WHERE id = p_profile_id
    AND row_version = p_expected_version
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'profile_not_found_or_version_mismatch' USING ERRCODE = '40001';
  END IF;

  RETURN v_row;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_user_profile_status(
  p_profile_id uuid,
  p_status public.user_profile_status,
  p_expected_version bigint
) RETURNS public.user_profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.user_profiles;
BEGIN
  IF NOT public.has_permission('identity.profile.manage') THEN
    RAISE EXCEPTION 'insufficient_permission' USING ERRCODE = '42501';
  END IF;

  UPDATE public.user_profiles
  SET status = p_status,
      updated_at = now(),
      updated_by = auth.uid(),
      row_version = row_version + 1
  WHERE id = p_profile_id
    AND row_version = p_expected_version
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'profile_not_found_or_version_mismatch' USING ERRCODE = '40001';
  END IF;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_user_profile(uuid, text, text, text, text, bigint) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_set_user_profile_status(uuid, public.user_profile_status, bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_user_profile(uuid, text, text, text, text, bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_user_profile_status(uuid, public.user_profile_status, bigint) TO authenticated;
