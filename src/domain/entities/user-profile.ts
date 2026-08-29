import type { EntityId } from "../common/ids";

export type UserProfileStatus = "ACTIVE" | "SUSPENDED" | "INACTIVE";

export interface UserProfile {
  id: EntityId;
  authUserId: EntityId;
  employeeCode: string | null;
  displayName: string;
  fullName: string | null;
  emailNormalized: string | null;
  phone: string | null;
  jobTitle: string | null;
  professionalTitle: string | null;
  defaultLocale: string;
  timezone: string;
  status: UserProfileStatus;
  createdAt: string;
  updatedAt: string;
  rowVersion: number;
}

export function isUserProfileStatus(v: unknown): v is UserProfileStatus {
  return v === "ACTIVE" || v === "SUSPENDED" || v === "INACTIVE";
}
