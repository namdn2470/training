import type {
  ListDepartmentsInput,
  ListFacilitiesInput,
  ListMembershipsForUserInput,
  ListTenantsInput,
} from "@/application/dto/organization";
import type { QueryKey } from "./query-key-types";
import { canonicalize } from "./query-key-utils";

const ROOT = "organization" as const;

export const organizationQueryKeys = {
  all: [ROOT] as const satisfies QueryKey,
  tenants: (input?: ListTenantsInput): QueryKey =>
    [ROOT, "tenants", canonicalize({ status: input?.status, query: input?.query })] as const,
  tenant: (id: string): QueryKey => [ROOT, "tenant", id] as const,
  facilities: (input: ListFacilitiesInput): QueryKey =>
    [
      ROOT,
      "facilities",
      canonicalize({ tenantId: input.tenantId, status: input.status, query: input.query }),
    ] as const,
  facility: (id: string): QueryKey => [ROOT, "facility", id] as const,
  departments: (input: ListDepartmentsInput): QueryKey =>
    [
      ROOT,
      "departments",
      canonicalize({
        tenantId: input.tenantId,
        facilityId: input.facilityId,
        status: input.status,
        query: input.query,
      }),
    ] as const,
  department: (id: string): QueryKey => [ROOT, "department", id] as const,
  memberships: (input: ListMembershipsForUserInput): QueryKey =>
    [
      ROOT,
      "memberships",
      canonicalize({ userId: input.userId, tenantId: input.tenantId, status: input.status }),
    ] as const,
};
