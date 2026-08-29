import type { DepartmentStatus, FacilityStatus, MembershipStatus, TenantStatus } from "@/domain";

export interface ListTenantsInput {
  status?: TenantStatus;
  query?: string;
}
export interface ListFacilitiesInput {
  tenantId: string;
  status?: FacilityStatus;
  query?: string;
}
export interface ListDepartmentsInput {
  tenantId: string;
  facilityId: string;
  status?: DepartmentStatus;
  query?: string;
}
export interface ListMembershipsForUserInput {
  userId: string;
  tenantId?: string;
  status?: MembershipStatus;
}
