import type {
  AdminDepartmentRow,
  AdminFacilityRow,
  AdminMembershipRow,
  AdminTenantRow,
  OrganizationAdminRepository,
} from "@/data/contracts/organization-admin-repository";

export function createMockOrganizationAdminRepository(): OrganizationAdminRepository {
  return {
    async listTenants(): Promise<readonly AdminTenantRow[]> {
      return [];
    },
    async listFacilities(): Promise<readonly AdminFacilityRow[]> {
      return [];
    },
    async listDepartments(): Promise<readonly AdminDepartmentRow[]> {
      return [];
    },
    async listMemberships(): Promise<readonly AdminMembershipRow[]> {
      return [];
    },
    async upsertTenant() {
      return null;
    },
    async deleteTenant() {},
    async upsertFacility() {
      return null;
    },
    async deleteFacility() {},
    async upsertDepartment() {
      return null;
    },
    async deleteDepartment() {},
    async upsertMembership() {
      return null;
    },
    async deleteMembership() {},
  };
}
