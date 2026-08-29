import {
  isAssignmentStatus,
  isPermissionRisk,
  isPermissionScope,
  isPermissionStatus,
  isRoleStatus,
  isRoleType,
  isUserProfileStatus,
  type Permission,
  type Role,
  type RoleAssignment,
  type UserProfile,
} from "@/domain";
import type {
  PermissionRow,
  RoleAssignmentRow,
  RoleRow,
  UserProfileRow,
} from "../adapters/supabase/identity-row";

function s(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

export function mapUserProfileRow(row: unknown): UserProfile | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Partial<UserProfileRow>;
  if (
    typeof r.id !== "string" ||
    typeof r.auth_user_id !== "string" ||
    typeof r.display_name !== "string" ||
    typeof r.default_locale !== "string" ||
    typeof r.timezone !== "string" ||
    typeof r.created_at !== "string" ||
    typeof r.updated_at !== "string"
  )
    return null;
  if (!isUserProfileStatus(r.status)) return null;
  return {
    id: r.id,
    authUserId: r.auth_user_id,
    employeeCode: s(r.employee_code),
    displayName: r.display_name,
    fullName: s(r.full_name),
    emailNormalized: s(r.email_normalized),
    phone: s(r.phone),
    jobTitle: s(r.job_title),
    professionalTitle: s(r.professional_title),
    defaultLocale: r.default_locale,
    timezone: r.timezone,
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    rowVersion: typeof r.row_version === "number" ? r.row_version : 1,
  };
}

export function mapRoleRow(row: unknown): Role | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Partial<RoleRow>;
  if (
    typeof r.id !== "string" ||
    typeof r.code !== "string" ||
    typeof r.name !== "string" ||
    typeof r.created_at !== "string" ||
    typeof r.updated_at !== "string" ||
    typeof r.is_system !== "boolean"
  )
    return null;
  if (!isRoleType(r.role_type)) return null;
  if (!isPermissionScope(r.scope_type)) return null;
  if (!isRoleStatus(r.status)) return null;
  return {
    id: r.id,
    tenantId: typeof r.tenant_id === "string" ? r.tenant_id : null,
    code: r.code,
    name: r.name,
    description: s(r.description),
    roleType: r.role_type,
    scopeType: r.scope_type,
    isSystem: r.is_system,
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    rowVersion: typeof r.row_version === "number" ? r.row_version : 1,
  };
}

export function mapPermissionRow(row: unknown): Permission | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Partial<PermissionRow>;
  if (
    typeof r.id !== "string" ||
    typeof r.code !== "string" ||
    typeof r.module !== "string" ||
    typeof r.resource !== "string" ||
    typeof r.action !== "string" ||
    typeof r.is_system !== "boolean" ||
    typeof r.created_at !== "string" ||
    typeof r.updated_at !== "string"
  )
    return null;
  if (!isPermissionRisk(r.risk_level)) return null;
  if (!isPermissionStatus(r.status)) return null;
  return {
    id: r.id,
    code: r.code,
    module: r.module,
    resource: r.resource,
    action: r.action,
    description: s(r.description),
    riskLevel: r.risk_level,
    isSystem: r.is_system,
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function mapRoleAssignmentRow(row: unknown): RoleAssignment | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Partial<RoleAssignmentRow>;
  if (
    typeof r.id !== "string" ||
    typeof r.user_id !== "string" ||
    typeof r.role_id !== "string" ||
    typeof r.is_primary !== "boolean" ||
    typeof r.created_at !== "string" ||
    typeof r.updated_at !== "string"
  )
    return null;
  if (!isPermissionScope(r.scope_type)) return null;
  if (!isAssignmentStatus(r.status)) return null;
  return {
    id: r.id,
    tenantId: typeof r.tenant_id === "string" ? r.tenant_id : null,
    userId: r.user_id,
    roleId: r.role_id,
    facilityId: typeof r.facility_id === "string" ? r.facility_id : null,
    departmentId: typeof r.department_id === "string" ? r.department_id : null,
    scopeType: r.scope_type,
    status: r.status,
    validFrom: typeof r.valid_from === "string" ? r.valid_from : null,
    validTo: typeof r.valid_to === "string" ? r.valid_to : null,
    isPrimary: r.is_primary,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    rowVersion: typeof r.row_version === "number" ? r.row_version : 1,
  };
}
