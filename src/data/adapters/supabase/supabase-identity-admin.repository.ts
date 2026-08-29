import type { Database } from "@/integrations/supabase/types";
import { supabaseClient } from "@/data/client/supabase-client";
import type {
  AdminRoleAssignmentRecord,
  AdminRoleRecord,
  AdminSetUserProfileStatusInput,
  AdminUpdateUserProfileInput,
  AdminUserProfileRecord,
  GrantUserRoleAssignmentInput,
  IdentityAdminRepository,
  RevokeUserRoleAssignmentInput,
  UserProfileStatusInput,
} from "@/data/contracts/identity-admin-repository";

/**
 * Supabase-backed adapter for privileged identity/admin operations.
 *
 * IMPORTANT: RPC parameter names / order / types are locked to the SQL
 * function signatures in supabase/migrations/*.sql. Do not rename them.
 *
 * On error, the raw Supabase error is thrown as-is so that permission-denied
 * / RLS / concurrency messages surface to the admin UI intact.
 */
export function createSupabaseIdentityAdminRepository(): IdentityAdminRepository {
  return {
    async listUserProfiles(): Promise<AdminUserProfileRecord[]> {
      const { data, error } = await supabaseClient
        .from("user_profiles")
        .select(
          "id, auth_user_id, employee_code, display_name, full_name, email_normalized, phone, job_title, status, row_version, created_at, updated_at",
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id,
        auth_user_id: row.auth_user_id,
        employee_code: row.employee_code,
        display_name: row.display_name,
        full_name: row.full_name,
        email_normalized: row.email_normalized,
        phone: row.phone,
        job_title: row.job_title,
        status: row.status as UserProfileStatusInput,
        row_version: Number(row.row_version),
        created_at: row.created_at,
        updated_at: row.updated_at,
      }));
    },

    async listProfilesByAuthUserIds(authUserIds) {
      if (authUserIds.length === 0) return [];
      const { data, error } = await supabaseClient
        .from("user_profiles")
        .select("auth_user_id, display_name, full_name, email_normalized")
        .in("auth_user_id", authUserIds as string[]);
      if (error) throw error;
      return (data ?? []).map((r) => ({
        auth_user_id: r.auth_user_id as string,
        display_name: r.display_name as string,
        full_name: (r.full_name as string | null) ?? null,
        email_normalized: (r.email_normalized as string | null) ?? null,
      }));
    },

    async listAssignmentsForUsers(authUserIds): Promise<AdminRoleAssignmentRecord[]> {
      if (authUserIds.length === 0) return [];
      const { data, error } = await supabaseClient
        .from("user_role_assignments")
        .select("id, user_id, role_id, scope_type, status, roles(code, name)")
        .in("user_id", authUserIds as string[]);
      if (error) throw error;
      type Row = {
        id: string;
        user_id: string;
        role_id: string;
        scope_type: string;
        status: string;
        roles: { code: string; name: string } | null;
      };
      return ((data ?? []) as unknown as Row[]).map((r) => ({
        id: r.id,
        user_id: r.user_id,
        role_id: r.role_id,
        scope_type: r.scope_type,
        status: r.status,
        role_code: r.roles?.code ?? "",
        role_name: r.roles?.name ?? r.roles?.code ?? "",
      }));
    },

    async listActiveRoles(): Promise<AdminRoleRecord[]> {
      const { data, error } = await supabaseClient
        .from("roles")
        .select("id, code, name, description, role_type, scope_type, status")
        .eq("status", "ACTIVE")
        .order("code");
      if (error) throw error;
      return (data ?? []) as AdminRoleRecord[];
    },

    async getAssignmentRowVersion(assignmentId: string): Promise<number> {
      const { data, error } = await supabaseClient
        .from("user_role_assignments")
        .select("row_version")
        .eq("id", assignmentId)
        .single();
      if (error) throw error;
      return Number(data.row_version);
    },

    async updateUserProfile(input: AdminUpdateUserProfileInput): Promise<unknown> {
      const { data, error } = await supabaseClient.rpc("admin_update_user_profile", {
        p_profile_id: input.profileId,
        p_display_name: input.displayName,
        p_full_name: input.fullName,
        p_job_title: input.jobTitle,
        p_phone: input.phone,
        p_expected_version: input.expectedVersion,
      } as never);
      if (error) throw error;
      return data;
    },

    async setUserProfileStatus(input: AdminSetUserProfileStatusInput): Promise<unknown> {
      const { data, error } = await supabaseClient.rpc("admin_set_user_profile_status", {
        p_profile_id: input.profileId,
        p_status: input.status as Database["public"]["Enums"]["user_profile_status"],
        p_expected_version: input.expectedVersion,
      } as never);
      if (error) throw error;
      return data;
    },

    async grantRoleAssignment(input: GrantUserRoleAssignmentInput): Promise<unknown> {
      const { data, error } = await supabaseClient.rpc("grant_user_role_assignment", {
        p_target_user_id: input.targetUserId,
        p_role_code: input.roleCode,
        p_scope_type: input.scopeType as Database["public"]["Enums"]["permission_scope"],
        p_tenant_id: input.tenantId,
        p_facility_id: input.facilityId,
        p_department_id: input.departmentId,
        p_grant_reason: input.grantReason,
      } as never);
      if (error) throw error;
      return data;
    },

    async revokeRoleAssignment(input: RevokeUserRoleAssignmentInput): Promise<void> {
      const { error } = await supabaseClient.rpc("revoke_user_role_assignment", {
        p_assignment_id: input.assignmentId,
        p_expected_version: input.expectedVersion,
      } as never);
      if (error) throw error;
    },
  };
}
