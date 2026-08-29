import { err, ok, type Result } from "@/application/common";
import {
  EMPTY_ACCESS_CONTEXT,
  type CurrentAccessContext,
  type RoleAssignment,
  type UserProfile,
} from "@/domain";
import type { HasPermissionInput } from "@/application/dto/identity-access";
import type { IdentityAccessRepository } from "@/data/contracts";
import { supabaseClient } from "@/data/client/supabase-client";
import { mapRoleAssignmentRow, mapUserProfileRow } from "@/data/mappers/identity.mapper";
import { mapSupabaseError } from "./map-supabase-error";
import { isPermissionScope } from "@/domain/entities/role";

const PROFILE_COLS =
  "id, auth_user_id, employee_code, display_name, full_name, email_normalized, phone, job_title, professional_title, default_locale, timezone, status, created_at, updated_at, row_version";
const ASSIGNMENT_COLS =
  "id, tenant_id, user_id, role_id, facility_id, department_id, scope_type, status, valid_from, valid_to, is_primary, created_at, updated_at, row_version";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const c = (): any => supabaseClient as any;

async function getAuthUserId(): Promise<string | null> {
  try {
    const { data } = await c().auth.getUser();
    return (data?.user?.id as string | undefined) ?? null;
  } catch {
    return null;
  }
}

export function createSupabaseIdentityAccessRepository(): IdentityAccessRepository {
  return {
    async getCurrentProfile(): Promise<Result<UserProfile | null>> {
      try {
        const authId = await getAuthUserId();
        if (!authId) return ok(null);
        const { data, error } = await c()
          .from("user_profiles")
          .select(PROFILE_COLS)
          .eq("auth_user_id", authId)
          .maybeSingle();
        if (error) return err(mapSupabaseError(error));
        return ok(data ? mapUserProfileRow(data) : null);
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },

    async getCurrentAccessContext(): Promise<Result<CurrentAccessContext>> {
      try {
        const authId = await getAuthUserId();
        if (!authId) return ok(EMPTY_ACCESS_CONTEXT);

        // Profile
        const { data: profileRow, error: profileErr } = await c()
          .from("user_profiles")
          .select(PROFILE_COLS)
          .eq("auth_user_id", authId)
          .maybeSingle();
        if (profileErr) return err(mapSupabaseError(profileErr));
        const profile = profileRow ? mapUserProfileRow(profileRow) : null;
        if (!profile || profile.status !== "ACTIVE") return ok(EMPTY_ACCESS_CONTEXT);

        // Role assignments (RLS returns only own rows)
        const { data: assignmentRows, error: assignErr } = await c()
          .from("user_role_assignments")
          .select(ASSIGNMENT_COLS)
          .eq("user_id", profile.id);
        if (assignErr) return err(mapSupabaseError(assignErr));
        const assignments = (Array.isArray(assignmentRows) ? assignmentRows : [])
          .map(mapRoleAssignmentRow)
          .filter((a): a is RoleAssignment => a !== null);

        // Roles + permissions via helper functions (SECURITY DEFINER, RLS-safe).
        const [{ data: roleRows, error: roleErr }, { data: permRows, error: permErr }] =
          await Promise.all([
            c().rpc("current_user_role_codes"),
            c().rpc("current_user_permission_codes"),
          ]);
        if (roleErr) return err(mapSupabaseError(roleErr));
        if (permErr) return err(mapSupabaseError(permErr));

        const roleCodes = Array.isArray(roleRows)
          ? roleRows.filter((x: unknown): x is string => typeof x === "string")
          : [];
        const permissionCodes = Array.isArray(permRows)
          ? permRows.filter((x: unknown): x is string => typeof x === "string")
          : [];

        const scopes = assignments
          .filter((a) => a.status === "ACTIVE" && isPermissionScope(a.scopeType))
          .map((a) => ({
            scopeType: a.scopeType,
            tenantId: a.tenantId,
            facilityId: a.facilityId,
            departmentId: a.departmentId,
          }));

        return ok({
          user: {
            id: profile.id,
            authUserId: profile.authUserId,
            displayName: profile.displayName,
            status: profile.status,
          },
          roleCodes,
          permissionCodes,
          scopes,
        });
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },

    async hasPermission(input: HasPermissionInput): Promise<Result<boolean>> {
      try {
        const s = input.scope;
        let fn = "has_permission";
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let params: any = { p_permission_code: input.permissionCode };
        if (s?.scopeType === "TENANT" && s.tenantId) {
          fn = "has_permission_in_tenant";
          params = { p_permission_code: input.permissionCode, p_tenant_id: s.tenantId };
        } else if (s?.scopeType === "FACILITY" && s.facilityId) {
          fn = "has_permission_in_facility";
          params = { p_permission_code: input.permissionCode, p_facility_id: s.facilityId };
        } else if (s?.scopeType === "DEPARTMENT" && s.departmentId) {
          fn = "has_permission_in_department";
          params = { p_permission_code: input.permissionCode, p_department_id: s.departmentId };
        }
        const { data, error } = await c().rpc(fn, params);
        if (error) return err(mapSupabaseError(error));
        return ok(data === true);
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },

    async listMyRoleAssignments(): Promise<Result<readonly RoleAssignment[]>> {
      try {
        const authId = await getAuthUserId();
        if (!authId) return ok([]);
        const { data: profileRow, error: profileErr } = await c()
          .from("user_profiles")
          .select("id")
          .eq("auth_user_id", authId)
          .maybeSingle();
        if (profileErr) return err(mapSupabaseError(profileErr));
        if (!profileRow?.id) return ok([]);
        const { data, error } = await c()
          .from("user_role_assignments")
          .select(ASSIGNMENT_COLS)
          .eq("user_id", profileRow.id);
        if (error) return err(mapSupabaseError(error));
        const rows = Array.isArray(data) ? data : [];
        return ok(rows.map(mapRoleAssignmentRow).filter((a): a is RoleAssignment => a !== null));
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
  };
}
