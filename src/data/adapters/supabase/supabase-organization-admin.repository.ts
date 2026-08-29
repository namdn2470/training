import { supabaseClient } from "@/data/client/supabase-client";
import type {
  AdminDepartmentRow,
  AdminFacilityRow,
  AdminMembershipFilters,
  AdminMembershipRow,
  AdminTenantRow,
  AdminUpsertDepartmentInput,
  AdminUpsertFacilityInput,
  AdminUpsertMembershipInput,
  AdminUpsertTenantInput,
  OrganizationAdminRepository,
} from "@/data/contracts/organization-admin-repository";

// Untyped RPC helper — admin_* RPCs are outside the generated types union.
const rpc = (fn: string, args?: Record<string, unknown>) =>
  (
    supabaseClient.rpc as unknown as (
      fn: string,
      args?: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>
  )(fn, args);

export function createSupabaseOrganizationAdminRepository(): OrganizationAdminRepository {
  return {
    async listTenants(): Promise<readonly AdminTenantRow[]> {
      const { data, error } = await rpc("admin_list_tenants");
      if (error) throw error;
      return (data ?? []) as AdminTenantRow[];
    },

    async listFacilities(tenantId: string | null): Promise<readonly AdminFacilityRow[]> {
      const { data, error } = await rpc("admin_list_facilities", { p_tenant_id: tenantId });
      if (error) throw error;
      return (data ?? []) as AdminFacilityRow[];
    },

    async listDepartments(
      tenantId: string | null,
      facilityId: string | null,
    ): Promise<readonly AdminDepartmentRow[]> {
      const { data, error } = await rpc("admin_list_departments", {
        p_tenant_id: tenantId,
        p_facility_id: facilityId,
      });
      if (error) throw error;
      return (data ?? []) as AdminDepartmentRow[];
    },

    async listMemberships(filters: AdminMembershipFilters): Promise<readonly AdminMembershipRow[]> {
      const { data, error } = await rpc("admin_list_memberships", {
        p_tenant_id: filters.tenantId ?? null,
        p_user_id: filters.userId ?? null,
      });
      if (error) throw error;
      return (data ?? []) as AdminMembershipRow[];
    },

    async upsertTenant(input: AdminUpsertTenantInput): Promise<unknown> {
      const { data, error } = await rpc("admin_upsert_tenant", {
        p_id: input.id ?? null,
        p_code: input.code,
        p_name: input.name,
        p_short_name: input.short_name ?? null,
        p_status: input.status ?? "ACTIVE",
        p_default_locale: input.default_locale ?? "vi",
        p_timezone: input.timezone ?? "Asia/Ho_Chi_Minh",
      });
      if (error) throw error;
      return data;
    },

    async deleteTenant(id: string): Promise<void> {
      const { error } = await rpc("admin_delete_tenant", { p_id: id });
      if (error) throw error;
    },

    async upsertFacility(input: AdminUpsertFacilityInput): Promise<unknown> {
      const { data, error } = await rpc("admin_upsert_facility", {
        p_id: input.id ?? null,
        p_tenant_id: input.tenant_id,
        p_code: input.code,
        p_name: input.name,
        p_short_name: input.short_name ?? null,
        p_facility_type: input.facility_type ?? "HOSPITAL",
        p_status: input.status ?? "ACTIVE",
        p_province_code: input.province_code ?? null,
        p_phone: input.phone ?? null,
        p_email: input.email ?? null,
        p_timezone: input.timezone ?? "Asia/Ho_Chi_Minh",
      });
      if (error) throw error;
      return data;
    },

    async deleteFacility(id: string): Promise<void> {
      const { error } = await rpc("admin_delete_facility", { p_id: id });
      if (error) throw error;
    },

    async upsertDepartment(input: AdminUpsertDepartmentInput): Promise<unknown> {
      const { data, error } = await rpc("admin_upsert_department", {
        p_id: input.id ?? null,
        p_tenant_id: input.tenant_id,
        p_facility_id: input.facility_id,
        p_code: input.code,
        p_name: input.name,
        p_short_name: input.short_name ?? null,
        p_department_type: input.department_type ?? "CLINICAL",
        p_status: input.status ?? "ACTIVE",
        p_parent_department_id: input.parent_department_id ?? null,
        p_sort_order: input.sort_order ?? 0,
      });
      if (error) throw error;
      return data;
    },

    async deleteDepartment(id: string): Promise<void> {
      const { error } = await rpc("admin_delete_department", { p_id: id });
      if (error) throw error;
    },

    async upsertMembership(input: AdminUpsertMembershipInput): Promise<unknown> {
      const { data, error } = await rpc("admin_upsert_membership", {
        p_id: input.id ?? null,
        p_tenant_id: input.tenant_id,
        p_user_id: input.user_id,
        p_facility_id: input.facility_id ?? null,
        p_department_id: input.department_id ?? null,
        p_membership_type: input.membership_type ?? "STAFF",
        p_is_primary: input.is_primary ?? false,
        p_status: input.status ?? "ACTIVE",
        p_valid_from: input.valid_from ?? null,
        p_valid_to: input.valid_to ?? null,
      });
      if (error) throw error;
      return data;
    },

    async deleteMembership(id: string): Promise<void> {
      const { error } = await rpc("admin_delete_membership", { p_id: id });
      if (error) throw error;
    },
  };
}
