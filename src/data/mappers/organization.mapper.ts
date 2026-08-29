import {
  isDepartmentStatus,
  isDepartmentType,
  isFacilityStatus,
  isFacilityType,
  isMembershipStatus,
  isTenantStatus,
  type Department,
  type Facility,
  type OrganizationMembership,
  type Tenant,
} from "@/domain";
import type {
  DepartmentRow,
  FacilityRow,
  OrganizationMembershipRow,
  TenantRow,
} from "../adapters/supabase/organization-row";

function str(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

export function mapTenantRow(row: unknown): Tenant | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Partial<TenantRow>;
  if (
    typeof r.id !== "string" ||
    typeof r.code !== "string" ||
    typeof r.name !== "string" ||
    typeof r.default_locale !== "string" ||
    typeof r.timezone !== "string" ||
    typeof r.created_at !== "string" ||
    typeof r.updated_at !== "string"
  )
    return null;
  if (!isTenantStatus(r.status)) return null;
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    shortName: str(r.short_name),
    status: r.status,
    defaultLocale: r.default_locale,
    timezone: r.timezone,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    rowVersion: typeof r.row_version === "number" ? r.row_version : 1,
  };
}

export function mapFacilityRow(row: unknown): Facility | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Partial<FacilityRow>;
  if (
    typeof r.id !== "string" ||
    typeof r.tenant_id !== "string" ||
    typeof r.code !== "string" ||
    typeof r.name !== "string" ||
    typeof r.timezone !== "string" ||
    typeof r.created_at !== "string" ||
    typeof r.updated_at !== "string"
  )
    return null;
  if (!isFacilityType(r.facility_type)) return null;
  if (!isFacilityStatus(r.status)) return null;
  return {
    id: r.id,
    tenantId: r.tenant_id,
    code: r.code,
    name: r.name,
    shortName: str(r.short_name),
    facilityType: r.facility_type,
    status: r.status,
    provinceCode: str(r.province_code),
    timezone: r.timezone,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    rowVersion: typeof r.row_version === "number" ? r.row_version : 1,
  };
}

export function mapDepartmentRow(row: unknown): Department | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Partial<DepartmentRow>;
  if (
    typeof r.id !== "string" ||
    typeof r.tenant_id !== "string" ||
    typeof r.facility_id !== "string" ||
    typeof r.code !== "string" ||
    typeof r.name !== "string" ||
    typeof r.path !== "string" ||
    typeof r.depth !== "number" ||
    typeof r.sort_order !== "number" ||
    typeof r.created_at !== "string" ||
    typeof r.updated_at !== "string"
  )
    return null;
  if (!isDepartmentType(r.department_type)) return null;
  if (!isDepartmentStatus(r.status)) return null;
  return {
    id: r.id,
    tenantId: r.tenant_id,
    facilityId: r.facility_id,
    parentDepartmentId: str(r.parent_department_id),
    code: r.code,
    name: r.name,
    shortName: str(r.short_name),
    departmentType: r.department_type,
    status: r.status,
    path: r.path,
    depth: r.depth,
    sortOrder: r.sort_order,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    rowVersion: typeof r.row_version === "number" ? r.row_version : 1,
  };
}

export function mapMembershipRow(row: unknown): OrganizationMembership | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Partial<OrganizationMembershipRow>;
  if (
    typeof r.id !== "string" ||
    typeof r.tenant_id !== "string" ||
    typeof r.user_id !== "string" ||
    typeof r.membership_type !== "string" ||
    typeof r.created_at !== "string" ||
    typeof r.updated_at !== "string"
  )
    return null;
  if (!isMembershipStatus(r.status)) return null;
  const allowedType = [
    "STAFF",
    "MANAGER",
    "TRAINEE",
    "LECTURER",
    "REFERRAL_LEAD",
    "OBSERVER",
    "OTHER",
  ];
  if (!allowedType.includes(r.membership_type)) return null;
  return {
    id: r.id,
    tenantId: r.tenant_id,
    userId: r.user_id,
    facilityId: str(r.facility_id),
    departmentId: str(r.department_id),
    membershipType: r.membership_type as OrganizationMembership["membershipType"],
    isPrimary: Boolean(r.is_primary),
    status: r.status,
    validFrom: str(r.valid_from),
    validTo: str(r.valid_to),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    rowVersion: typeof r.row_version === "number" ? r.row_version : 1,
  };
}

export const mapTenantRows = (rows: readonly unknown[]) =>
  rows.map(mapTenantRow).filter((x): x is Tenant => x !== null);
export const mapFacilityRows = (rows: readonly unknown[]) =>
  rows.map(mapFacilityRow).filter((x): x is Facility => x !== null);
export const mapDepartmentRows = (rows: readonly unknown[]) =>
  rows.map(mapDepartmentRow).filter((x): x is Department => x !== null);
export const mapMembershipRows = (rows: readonly unknown[]) =>
  rows.map(mapMembershipRow).filter((x): x is OrganizationMembership => x !== null);
