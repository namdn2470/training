import { ROLE_CODES, type RoleCode } from "@/features/authorization";

export interface MockUserRecord {
  email: string;
  displayName: string;
  roleCodes: RoleCode[];
}

export const MOCK_USERS: ReadonlyArray<MockUserRecord> = Object.freeze([
  {
    email: "admin@mobifone.vn",
    displayName: "Quản trị hệ thống",
    roleCodes: [ROLE_CODES.SYSTEM_ADMIN],
  },
  {
    email: "admin@hospital.local",
    displayName: "Quản trị hệ thống",
    roleCodes: [ROLE_CODES.SYSTEM_ADMIN],
  },
  {
    email: "director@hospital.local",
    displayName: "Giám đốc bệnh viện",
    roleCodes: [ROLE_CODES.HOSPITAL_DIRECTOR],
  },
  {
    email: "training@hospital.local",
    displayName: "Trưởng phòng Đào tạo",
    roleCodes: [ROLE_CODES.TRAINING_MANAGER],
  },
  {
    email: "referral@hospital.local",
    displayName: "Trưởng phòng Chỉ đạo tuyến",
    roleCodes: [ROLE_CODES.REFERRAL_MANAGER],
  },
  {
    email: "department@hospital.local",
    displayName: "Trưởng khoa",
    roleCodes: [ROLE_CODES.DEPARTMENT_HEAD],
  },
  {
    email: "coordinator@hospital.local",
    displayName: "Điều phối viên lớp",
    roleCodes: [ROLE_CODES.CLASS_COORDINATOR],
  },
  {
    email: "lower@hospital.local",
    displayName: "Cán bộ tuyến dưới",
    roleCodes: [ROLE_CODES.LOWER_LEVEL_UNIT_USER],
  },
]);

export function findMockUserByEmail(email: string | null | undefined): MockUserRecord | null {
  if (!email) return null;
  const needle = email.toLowerCase();
  return MOCK_USERS.find((u) => u.email.toLowerCase() === needle) ?? null;
}
