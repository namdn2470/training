import type { Database } from "@/integrations/supabase/types";
import { supabaseClient } from "@/data/client/supabase-client";
import type {
  RoleAdminCreateInput,
  RoleAdminPermissionRecord,
  RoleAdminRepository,
  RoleAdminRoleAssignmentCountRecord,
  RoleAdminRolePermissionRecord,
  RoleAdminRolePermissionMatrixRow,
  RoleAdminRoleRecord,
  RoleAdminSetPermissionsInput,
  RoleAdminTenantRecord,
  RoleAdminUpdateInput,
} from "@/data/contracts/role-admin-repository";

/**
 * Supabase-backed adapter for role/permission admin operations.
 *
 * IMPORTANT: RPC parameter names/order/types are locked 1:1 to the SQL
 * signatures in supabase/migrations/20260719065942_identity_alter_role_admin_policies.sql.
 * Do not rename. Raw errors are re-thrown so permission_denied /
 * role_code_exists / system_role_immutable / role_in_use surface intact.
 */
export function createSupabaseRoleAdminRepository(): RoleAdminRepository {
  return {
    async listRoles(): Promise<RoleAdminRoleRecord[]> {
      const { data, error } = await supabaseClient
        .from("roles")
        .select("id, code, name, description, role_type, scope_type, is_system, status, tenant_id")
        .order("code");
      if (error) throw error;
      return (data ?? []) as RoleAdminRoleRecord[];
    },

    async listPermissions(): Promise<RoleAdminPermissionRecord[]> {
      const { data, error } = await supabaseClient
        .from("permissions")
        .select("id, code, module, resource, action, risk_level, description")
        .order("code");
      if (error) throw error;
      return (data ?? []) as RoleAdminPermissionRecord[];
    },

    async listRolePermissions(): Promise<RoleAdminRolePermissionRecord[]> {
      const { data, error } = await supabaseClient
        .from("role_permissions")
        .select("role_id, permission_id");
      if (error) throw error;
      return (data ?? []) as RoleAdminRolePermissionRecord[];
    },

    async listRolePermissionMatrix(): Promise<RoleAdminRolePermissionMatrixRow[]> {
      const { data, error } = await supabaseClient
        .from("role_permissions")
        .select("role_id, roles(code, name), permissions(code)");
      if (error) throw error;
      return (data ?? []) as unknown as RoleAdminRolePermissionMatrixRow[];
    },

    async listTenants(): Promise<RoleAdminTenantRecord[]> {
      const { data, error } = await supabaseClient
        .from("tenants")
        .select("id, name, code")
        .order("name");
      if (error) throw error;
      return (data ?? []) as RoleAdminTenantRecord[];
    },

    async listActiveAssignments(): Promise<RoleAdminRoleAssignmentCountRecord[]> {
      const { data, error } = await supabaseClient
        .from("user_role_assignments")
        .select("role_id")
        .is("revoked_at", null);
      if (error) throw error;
      return (data ?? []) as RoleAdminRoleAssignmentCountRecord[];
    },

    async createRole(input: RoleAdminCreateInput): Promise<{ id: string | null }> {
      const { data, error } = await supabaseClient.rpc("role_create", {
        p_tenant_id: input.tenantId,
        p_code: input.code,
        p_name: input.name,
        p_description: input.description ?? "",
        p_role_type: input.roleType as Database["public"]["Enums"]["role_type"],
        p_scope_type: input.scopeType as Database["public"]["Enums"]["permission_scope"],
      } as never);
      if (error) throw error;
      return { id: (data as { id?: string } | null)?.id ?? null };
    },

    async updateRole(input: RoleAdminUpdateInput): Promise<{ id: string | null }> {
      const { data, error } = await supabaseClient.rpc("role_update", {
        p_id: input.id,
        p_name: input.name,
        p_description: input.description ?? "",
        p_status: input.status as Database["public"]["Enums"]["role_status"],
      } as never);
      if (error) throw error;
      return { id: (data as { id?: string } | null)?.id ?? input.id };
    },

    async deleteRole(id: string): Promise<void> {
      const { error } = await supabaseClient.rpc("role_delete", { p_id: id } as never);
      if (error) throw error;
    },

    async setRolePermissions(input: RoleAdminSetPermissionsInput): Promise<number> {
      const { data, error } = await supabaseClient.rpc("role_set_permissions", {
        p_role_id: input.roleId,
        p_permission_ids: input.permissionIds as string[],
      } as never);
      if (error) throw error;
      return Number(data ?? 0);
    },
  };
}
