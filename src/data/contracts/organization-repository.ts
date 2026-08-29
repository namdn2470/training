import type { Department, Facility, OrganizationMembership, Tenant } from "@/domain";
import type { Result } from "@/application/common";
import type {
  ListDepartmentsInput,
  ListFacilitiesInput,
  ListMembershipsForUserInput,
  ListTenantsInput,
} from "@/application/dto/organization";

/**
 * Read-only repository contract for the BE-1.1 organization foundation.
 * No framework, Supabase, or ORM types are visible.
 */
export interface OrganizationRepository {
  listTenants(input?: ListTenantsInput): Promise<Result<readonly Tenant[]>>;
  getTenantById(id: string): Promise<Result<Tenant | null>>;

  listFacilities(input: ListFacilitiesInput): Promise<Result<readonly Facility[]>>;
  getFacilityById(id: string): Promise<Result<Facility | null>>;

  listDepartments(input: ListDepartmentsInput): Promise<Result<readonly Department[]>>;
  getDepartmentById(id: string): Promise<Result<Department | null>>;

  listMembershipsForUser(
    input: ListMembershipsForUserInput,
  ): Promise<Result<readonly OrganizationMembership[]>>;
}
