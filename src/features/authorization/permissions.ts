export const PERMISSIONS = {
  DASHBOARD_VIEW: "dashboard.view",

  TRAINING_CLASSES_VIEW: "training.classes.view",
  TRAINING_CLASSES_CREATE: "training.classes.create",
  TRAINING_CLASSES_UPDATE: "training.classes.update",
  TRAINING_CLASSES_APPROVE: "training.classes.approve",
  TRAINING_CLASSES_CANCEL: "training.classes.cancel",

  ENROLLMENT_INTAKE: "training.enrollment.intake",
  ENROLLMENT_MANAGE: "training.enrollment.manage",
  STUDENTS_VIEW: "training.students.view",
  STUDENTS_CREATE: "training.students.create",
  STUDENTS_UPDATE: "training.students.update",

  INSTRUCTORS_VIEW: "training.instructors.view",
  INSTRUCTORS_MANAGE: "training.instructors.manage",

  ATTENDANCE_VIEW: "training.attendance.view",
  ATTENDANCE_UPDATE: "training.attendance.update",

  RESULTS_VIEW: "training.results.view",
  RESULTS_UPDATE: "training.results.update",
  RESULTS_CONFIRM: "training.results.confirm",
  RESULTS_LOCK: "training.results.lock",

  CERTIFICATES_VIEW: "training.certificates.view",
  CERTIFICATES_ISSUE: "training.certificates.issue",
  CERTIFICATES_REVOKE: "training.certificates.revoke",
  CERTIFICATE_HISTORY_READ: "training.certificate.history.read",

  REFERRAL_UNITS_VIEW: "referral.units.view",
  REFERRAL_UNITS_MANAGE: "referral.units.manage",

  REFERRAL_PLANS_VIEW: "referral.plans.view",
  REFERRAL_PLANS_CREATE: "referral.plans.create",
  REFERRAL_PLANS_UPDATE: "referral.plans.update",
  REFERRAL_PLANS_APPROVE: "referral.plans.approve",

  REFERRAL_ACTIVITIES_VIEW: "referral.activities.view",
  REFERRAL_ACTIVITIES_MANAGE: "referral.activities.manage",

  RECOMMENDATIONS_VIEW: "referral.recommendations.view",
  RECOMMENDATIONS_MANAGE: "referral.recommendations.manage",

  REPORTS_TRAINING_VIEW: "reports.training.view",
  REPORTS_REFERRAL_VIEW: "reports.referral.view",
  REPORTS_EXPORT: "reports.export",

  DOCUMENTS_VIEW: "documents.view",
  DOCUMENTS_UPLOAD: "documents.upload",
  DOCUMENTS_DELETE: "documents.delete",

  MASTER_DATA_VIEW: "master-data.view",
  MASTER_DATA_MANAGE: "master-data.manage",

  USERS_VIEW: "administration.users.view",
  USERS_MANAGE: "administration.users.manage",

  ROLES_VIEW: "administration.roles.view",
  ROLES_MANAGE: "administration.roles.manage",

  AUDIT_LOGS_VIEW: "administration.audit-logs.view",

  ORG_TENANT_READ: "organization.tenant.read",
  ORG_MEMBERSHIP_MANAGE: "organization.membership.manage",

  IDP_VIEW: "idp.view",
  IDP_MANAGE: "idp.manage",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSION_CODES = Object.values(PERMISSIONS) as PermissionCode[];

export function isPermissionCode(value: unknown): value is PermissionCode {
  return typeof value === "string" && (ALL_PERMISSION_CODES as string[]).includes(value);
}
