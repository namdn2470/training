/**
 * Domain-wide identifier and tenant scope types.
 * Pure TypeScript — no runtime dependencies, no framework imports.
 */

export type EntityId = string;
export type TenantId = string;
export type FacilityId = string;
export type DepartmentId = string;
export type UserId = string;

export interface TenantScope {
  tenantId: TenantId;
  facilityId?: FacilityId;
  departmentId?: DepartmentId;
}

export interface EntityTimestamps {
  createdAt: string;
  updatedAt: string;
}
