/**
 * BE-1.2 permission registry — mirrors the DB seed catalog in
 * supabase/migrations/20260718083230_*.sql (`INSERT INTO public.permissions`).
 *
 * Rules:
 * - Unknown permission codes fail closed (see `isBackendPermissionCode`).
 * - No wildcards; no route paths.
 * - Do not add codes here without a matching migration + seed.
 */
export const BACKEND_PERMISSIONS = {
  SYSTEM_ACCESS_READ: "system.access.read",
  SYSTEM_SETTINGS_READ: "system.settings.read",
  SYSTEM_SETTINGS_MANAGE: "system.settings.manage",

  ORG_TENANT_READ: "organization.tenant.read",
  ORG_TENANT_MANAGE: "organization.tenant.manage",
  ORG_FACILITY_READ: "organization.facility.read",
  ORG_FACILITY_MANAGE: "organization.facility.manage",
  ORG_DEPARTMENT_READ: "organization.department.read",
  ORG_DEPARTMENT_MANAGE: "organization.department.manage",
  ORG_MEMBERSHIP_READ: "organization.membership.read",
  ORG_MEMBERSHIP_MANAGE: "organization.membership.manage",

  IDENTITY_PROFILE_READ: "identity.profile.read",
  IDENTITY_PROFILE_MANAGE: "identity.profile.manage",
  IDENTITY_ROLE_READ: "identity.role.read",
  IDENTITY_ROLE_MANAGE: "identity.role.manage",
  IDENTITY_PERMISSION_READ: "identity.permission.read",
  IDENTITY_ASSIGNMENT_READ: "identity.assignment.read",
  IDENTITY_ASSIGNMENT_MANAGE: "identity.assignment.manage",

  TRAINING_CLASS_READ: "training.class.read",
  TRAINING_CLASS_MANAGE: "training.class.manage",
  TRAINING_STUDENT_READ: "training.student.read",
  TRAINING_STUDENT_MANAGE: "training.student.manage",
  TRAINING_LECTURER_READ: "training.lecturer.read",
  TRAINING_LECTURER_MANAGE: "training.lecturer.manage",
  TRAINING_ENROLLMENT_READ: "training.enrollment.read",
  TRAINING_ENROLLMENT_INTAKE: "training.enrollment.intake",
  TRAINING_ENROLLMENT_MANAGE: "training.enrollment.manage",
  TRAINING_ATTENDANCE_READ: "training.attendance.read",
  TRAINING_ATTENDANCE_MANAGE: "training.attendance.manage",
  TRAINING_RESULT_READ: "training.result.read",
  TRAINING_RESULT_MANAGE: "training.result.manage",
  TRAINING_CERTIFICATE_READ: "training.certificate.read",
  TRAINING_CERTIFICATE_ISSUE: "training.certificate.issue",

  REFERRAL_CASE_READ: "referral.case.read",
  REFERRAL_CASE_MANAGE: "referral.case.manage",
  REFERRAL_REPORT_READ: "referral.report.read",
  REFERRAL_UNIT_READ: "referral.unit.read",
  REFERRAL_UNIT_MANAGE: "referral.unit.manage",
  REFERRAL_PLAN_READ: "referral.plan.read",
  REFERRAL_PLAN_MANAGE: "referral.plan.manage",
  REFERRAL_ACTIVITY_READ: "referral.activity.read",
  REFERRAL_ACTIVITY_MANAGE: "referral.activity.manage",
  REFERRAL_RECOMMENDATION_READ: "referral.recommendation.read",
  REFERRAL_RECOMMENDATION_MANAGE: "referral.recommendation.manage",
} as const;

export type BackendPermissionCode = (typeof BACKEND_PERMISSIONS)[keyof typeof BACKEND_PERMISSIONS];

export const ALL_BACKEND_PERMISSION_CODES = Object.freeze(
  Object.values(BACKEND_PERMISSIONS),
) as readonly BackendPermissionCode[];

const BACKEND_SET: ReadonlySet<string> = new Set<string>(ALL_BACKEND_PERMISSION_CODES);

export function isBackendPermissionCode(v: unknown): v is BackendPermissionCode {
  return typeof v === "string" && BACKEND_SET.has(v);
}

/**
 * Backend system role codes — mirror `roles` seed rows where `is_system = true`.
 */
export const BACKEND_SYSTEM_ROLES = {
  SYSTEM_ADMIN: "SYSTEM_ADMIN",
  TENANT_ADMIN: "TENANT_ADMIN",
  FACILITY_ADMIN: "FACILITY_ADMIN",
  DEPARTMENT_MANAGER: "DEPARTMENT_MANAGER",
  TRAINING_MANAGER: "TRAINING_MANAGER",
  TRAINING_COORDINATOR: "TRAINING_COORDINATOR",
  INSTRUCTOR: "INSTRUCTOR",
  LEARNER: "LEARNER",
  REFERRAL_MANAGER: "REFERRAL_MANAGER",
  REPORT_VIEWER: "REPORT_VIEWER",
  AUDITOR: "AUDITOR",
} as const;

export type BackendSystemRoleCode =
  (typeof BACKEND_SYSTEM_ROLES)[keyof typeof BACKEND_SYSTEM_ROLES];

export const ALL_BACKEND_SYSTEM_ROLE_CODES = Object.freeze(
  Object.values(BACKEND_SYSTEM_ROLES),
) as readonly BackendSystemRoleCode[];

const ROLE_SET: ReadonlySet<string> = new Set<string>(ALL_BACKEND_SYSTEM_ROLE_CODES);

export function isBackendSystemRoleCode(v: unknown): v is BackendSystemRoleCode {
  return typeof v === "string" && ROLE_SET.has(v);
}
