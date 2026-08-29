import { ok, type Result } from "@/application/common";
import type { Department, Facility, OrganizationMembership, Tenant } from "@/domain";
import type {
  ListDepartmentsInput,
  ListFacilitiesInput,
  ListMembershipsForUserInput,
  ListTenantsInput,
} from "@/application/dto/organization";
import type { OrganizationRepository } from "@/data/contracts";

const NOW = "2026-08-01T00:00:00.000Z";

const TENANTS: readonly Tenant[] = Object.freeze([
  {
    id: "t-prov-01",
    code: "PROV_01",
    name: "Bệnh viện Đa khoa tỉnh 01",
    shortName: "BV Tỉnh 01",
    status: "ACTIVE",
    defaultLocale: "vi",
    timezone: "Asia/Ho_Chi_Minh",
    createdAt: NOW,
    updatedAt: NOW,
    rowVersion: 1,
  },
]);

const FACILITIES: readonly Facility[] = Object.freeze([
  {
    id: "f-main",
    tenantId: "t-prov-01",
    code: "MAIN",
    name: "Cơ sở chính",
    shortName: "CS Chính",
    facilityType: "HOSPITAL",
    status: "ACTIVE",
    provinceCode: null,
    timezone: "Asia/Ho_Chi_Minh",
    createdAt: NOW,
    updatedAt: NOW,
    rowVersion: 1,
  },
]);

const DEPARTMENTS: readonly Department[] = Object.freeze([
  {
    id: "d-training",
    tenantId: "t-prov-01",
    facilityId: "f-main",
    parentDepartmentId: null,
    code: "TRAINING",
    name: "Phòng Đào tạo",
    shortName: null,
    departmentType: "TRAINING",
    status: "ACTIVE",
    path: "d-training",
    depth: 0,
    sortOrder: 0,
    createdAt: NOW,
    updatedAt: NOW,
    rowVersion: 1,
  },
  {
    id: "d-referral",
    tenantId: "t-prov-01",
    facilityId: "f-main",
    parentDepartmentId: null,
    code: "REFERRAL",
    name: "Phòng Chỉ đạo tuyến",
    shortName: null,
    departmentType: "REFERRAL_SUPPORT",
    status: "ACTIVE",
    path: "d-referral",
    depth: 0,
    sortOrder: 1,
    createdAt: NOW,
    updatedAt: NOW,
    rowVersion: 1,
  },
]);

const MEMBERSHIPS: readonly OrganizationMembership[] = Object.freeze([]);

export function createMockOrganizationRepository(): OrganizationRepository {
  function matchQuery(hay: string, needle?: string) {
    if (!needle) return true;
    return hay.toLowerCase().includes(needle.toLowerCase());
  }

  return {
    async listTenants(input?: ListTenantsInput): Promise<Result<readonly Tenant[]>> {
      let items = [...TENANTS];
      if (input?.status) items = items.filter((t) => t.status === input.status);
      if (input?.query) items = items.filter((t) => matchQuery(`${t.code} ${t.name}`, input.query));
      return ok(items);
    },
    async getTenantById(id) {
      return ok(TENANTS.find((t) => t.id === id) ?? null);
    },
    async listFacilities(input: ListFacilitiesInput) {
      let items = FACILITIES.filter((f) => f.tenantId === input.tenantId);
      if (input.status) items = items.filter((f) => f.status === input.status);
      if (input.query) items = items.filter((f) => matchQuery(`${f.code} ${f.name}`, input.query));
      return ok(items);
    },
    async getFacilityById(id) {
      return ok(FACILITIES.find((f) => f.id === id) ?? null);
    },
    async listDepartments(input: ListDepartmentsInput) {
      let items = DEPARTMENTS.filter(
        (d) => d.tenantId === input.tenantId && d.facilityId === input.facilityId,
      );
      if (input.status) items = items.filter((d) => d.status === input.status);
      if (input.query) items = items.filter((d) => matchQuery(`${d.code} ${d.name}`, input.query));
      return ok(items);
    },
    async getDepartmentById(id) {
      return ok(DEPARTMENTS.find((d) => d.id === id) ?? null);
    },
    async listMembershipsForUser(input: ListMembershipsForUserInput) {
      let items = MEMBERSHIPS.filter((m) => m.userId === input.userId);
      if (input.tenantId) items = items.filter((m) => m.tenantId === input.tenantId);
      if (input.status) items = items.filter((m) => m.status === input.status);
      return ok(items);
    },
  };
}
