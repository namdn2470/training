export const ROLE_CODES = {
  SYSTEM_ADMIN: "SYSTEM_ADMIN",
  HOSPITAL_DIRECTOR: "HOSPITAL_DIRECTOR",
  TRAINING_MANAGER: "TRAINING_MANAGER",
  REFERRAL_MANAGER: "REFERRAL_MANAGER",
  DEPARTMENT_HEAD: "DEPARTMENT_HEAD",
  CLASS_COORDINATOR: "CLASS_COORDINATOR",
  LOWER_LEVEL_UNIT_USER: "LOWER_LEVEL_UNIT_USER",
} as const;

export type RoleCode = (typeof ROLE_CODES)[keyof typeof ROLE_CODES];

export const ALL_ROLE_CODES = Object.values(ROLE_CODES) as RoleCode[];

export function isRoleCode(value: unknown): value is RoleCode {
  return typeof value === "string" && (ALL_ROLE_CODES as string[]).includes(value);
}
