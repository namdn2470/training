import type {
  Department,
  DepartmentTreeNode,
  Facility,
  OrganizationMembership,
  Tenant,
} from "@/domain";
import { buildDepartmentTree, isMembershipValid } from "@/domain";
import type { Result } from "@/application/common";
import { err, makeError, ok } from "@/application/common";
import type {
  ListDepartmentsInput,
  ListFacilitiesInput,
  ListMembershipsForUserInput,
  ListTenantsInput,
} from "@/application/dto/organization";
import type { OrganizationRepository } from "@/data/contracts";

export interface OrganizationContext {
  userId: string;
  tenants: readonly Tenant[];
  primaryTenantId: string | null;
  facilities: readonly Facility[];
  memberships: readonly OrganizationMembership[];
}

export interface OrganizationService {
  listTenants(input?: ListTenantsInput): Promise<Result<readonly Tenant[]>>;
  listFacilities(input: ListFacilitiesInput): Promise<Result<readonly Facility[]>>;
  listDepartments(input: ListDepartmentsInput): Promise<Result<readonly Department[]>>;
  buildDepartmentTree(items: readonly Department[]): DepartmentTreeNode[];
  loadOrganizationContext(userId: string): Promise<Result<OrganizationContext>>;
}

export function createOrganizationService(repo: OrganizationRepository): OrganizationService {
  return {
    listTenants: (input) => repo.listTenants(input),
    listFacilities: (input) => repo.listFacilities(input),
    listDepartments: (input) => repo.listDepartments(input),
    buildDepartmentTree,
    async loadOrganizationContext(userId: string) {
      if (!userId) return err(makeError("VALIDATION_ERROR"));

      const membershipsRes = await repo.listMembershipsForUser({ userId, status: "ACTIVE" });
      if (!membershipsRes.ok) return membershipsRes;

      const activeMemberships = membershipsRes.value.filter((m) =>
        isMembershipValid({ status: m.status, validFrom: m.validFrom, validTo: m.validTo }),
      );

      const tenantIds = Array.from(new Set(activeMemberships.map((m) => m.tenantId)));
      const facilityIds = Array.from(
        new Set(activeMemberships.map((m) => m.facilityId).filter((v): v is string => !!v)),
      );

      const tenantsRes = await repo.listTenants();
      if (!tenantsRes.ok) return tenantsRes;
      const tenants = tenantsRes.value.filter((t) => tenantIds.includes(t.id));

      const facilitiesAcc: Facility[] = [];
      for (const tenantId of tenantIds) {
        const r = await repo.listFacilities({ tenantId });
        if (!r.ok) return r;
        for (const f of r.value)
          if (facilityIds.length === 0 || facilityIds.includes(f.id)) facilitiesAcc.push(f);
      }

      const primary = activeMemberships.find((m) => m.isPrimary) ?? activeMemberships[0] ?? null;
      return ok({
        userId,
        tenants,
        primaryTenantId: primary?.tenantId ?? null,
        facilities: facilitiesAcc,
        memberships: activeMemberships,
      });
    },
  };
}
