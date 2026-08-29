import { err, ok, type Result } from "@/application/common";
import type { Department, Facility, OrganizationMembership, Tenant } from "@/domain";
import type {
  ListDepartmentsInput,
  ListFacilitiesInput,
  ListMembershipsForUserInput,
  ListTenantsInput,
} from "@/application/dto/organization";
import type { OrganizationRepository } from "@/data/contracts";
import { supabaseClient } from "@/data/client/supabase-client";
import {
  mapDepartmentRow,
  mapDepartmentRows,
  mapFacilityRow,
  mapFacilityRows,
  mapMembershipRows,
  mapTenantRow,
  mapTenantRows,
} from "@/data/mappers/organization.mapper";
import { mapSupabaseError } from "./map-supabase-error";

const TENANT_COLS =
  "id, code, name, short_name, status, default_locale, timezone, created_at, updated_at, row_version";
const FACILITY_COLS =
  "id, tenant_id, code, name, short_name, facility_type, status, province_code, timezone, created_at, updated_at, row_version";
const DEPT_COLS =
  "id, tenant_id, facility_id, parent_department_id, code, name, short_name, department_type, status, path, depth, sort_order, created_at, updated_at, row_version";
const MEMBERSHIP_COLS =
  "id, tenant_id, user_id, facility_id, department_id, membership_type, is_primary, status, valid_from, valid_to, created_at, updated_at, row_version";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const c = (): any => supabaseClient as any;

export function createSupabaseOrganizationRepository(): OrganizationRepository {
  return {
    async listTenants(input?: ListTenantsInput): Promise<Result<readonly Tenant[]>> {
      try {
        let q = c().from("tenants").select(TENANT_COLS).order("code", { ascending: true });
        if (input?.status) q = q.eq("status", input.status);
        if (input?.query) {
          const term = input.query.replace(/[%_]/g, "");
          q = q.or(`code.ilike.%${term}%,name.ilike.%${term}%`);
        }
        const { data, error } = await q;
        if (error) return err(mapSupabaseError(error));
        return ok(mapTenantRows(Array.isArray(data) ? data : []));
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async getTenantById(id) {
      try {
        const { data, error } = await c()
          .from("tenants")
          .select(TENANT_COLS)
          .eq("id", id)
          .maybeSingle();
        if (error) return err(mapSupabaseError(error));
        return ok(data ? mapTenantRow(data) : null);
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },

    async listFacilities(input: ListFacilitiesInput) {
      try {
        let q = c()
          .from("facilities")
          .select(FACILITY_COLS)
          .eq("tenant_id", input.tenantId)
          .order("code", { ascending: true });
        if (input.status) q = q.eq("status", input.status);
        if (input.query) {
          const term = input.query.replace(/[%_]/g, "");
          q = q.or(`code.ilike.%${term}%,name.ilike.%${term}%`);
        }
        const { data, error } = await q;
        if (error) return err(mapSupabaseError(error));
        return ok(mapFacilityRows(Array.isArray(data) ? data : []));
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async getFacilityById(id) {
      try {
        const { data, error } = await c()
          .from("facilities")
          .select(FACILITY_COLS)
          .eq("id", id)
          .maybeSingle();
        if (error) return err(mapSupabaseError(error));
        return ok(data ? mapFacilityRow(data) : null);
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },

    async listDepartments(input: ListDepartmentsInput) {
      try {
        let q = c()
          .from("departments")
          .select(DEPT_COLS)
          .eq("tenant_id", input.tenantId)
          .eq("facility_id", input.facilityId)
          .order("sort_order", { ascending: true })
          .order("code", { ascending: true });
        if (input.status) q = q.eq("status", input.status);
        if (input.query) {
          const term = input.query.replace(/[%_]/g, "");
          q = q.or(`code.ilike.%${term}%,name.ilike.%${term}%`);
        }
        const { data, error } = await q;
        if (error) return err(mapSupabaseError(error));
        return ok(mapDepartmentRows(Array.isArray(data) ? data : []));
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
    async getDepartmentById(id) {
      try {
        const { data, error } = await c()
          .from("departments")
          .select(DEPT_COLS)
          .eq("id", id)
          .maybeSingle();
        if (error) return err(mapSupabaseError(error));
        return ok(data ? mapDepartmentRow(data) : null);
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },

    async listMembershipsForUser(input: ListMembershipsForUserInput) {
      try {
        const userIds = new Set<string>([input.userId]);
        const { data: byAuth } = await c()
          .from("user_profiles")
          .select("id")
          .eq("auth_user_id", input.userId)
          .maybeSingle();
        if (byAuth?.id) userIds.add(byAuth.id as string);
        const { data: byProfile } = await c()
          .from("user_profiles")
          .select("auth_user_id")
          .eq("id", input.userId)
          .maybeSingle();
        if (byProfile?.auth_user_id) userIds.add(byProfile.auth_user_id as string);

        let q = c()
          .from("organization_memberships")
          .select(MEMBERSHIP_COLS)
          .in("user_id", [...userIds]);
        if (input.tenantId) q = q.eq("tenant_id", input.tenantId);
        if (input.status) q = q.eq("status", input.status);
        const { data, error } = await q;
        if (error) return err(mapSupabaseError(error));
        return ok(mapMembershipRows(Array.isArray(data) ? data : []));
      } catch (e) {
        return err(mapSupabaseError(e));
      }
    },
  };
}
