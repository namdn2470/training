import type { EntityId } from "../common/ids";

export type MembershipStatus = "ACTIVE" | "SUSPENDED" | "EXPIRED" | "REVOKED";
export type MembershipType =
  "STAFF" | "MANAGER" | "TRAINEE" | "LECTURER" | "REFERRAL_LEAD" | "OBSERVER" | "OTHER";

export interface OrganizationMembership {
  id: EntityId;
  tenantId: EntityId;
  userId: EntityId;
  facilityId: EntityId | null;
  departmentId: EntityId | null;
  membershipType: MembershipType;
  isPrimary: boolean;
  status: MembershipStatus;
  validFrom: string | null;
  validTo: string | null;
  createdAt: string;
  updatedAt: string;
  rowVersion: number;
}

export function isMembershipStatus(v: unknown): v is MembershipStatus {
  return v === "ACTIVE" || v === "SUSPENDED" || v === "EXPIRED" || v === "REVOKED";
}

export function isMembershipValid(m: {
  status: MembershipStatus;
  validFrom: string | null;
  validTo: string | null;
  now?: Date;
}): boolean {
  if (m.status !== "ACTIVE") return false;
  const now = m.now ?? new Date();
  if (m.validFrom && new Date(m.validFrom).getTime() > now.getTime()) return false;
  if (m.validTo && new Date(m.validTo).getTime() < now.getTime()) return false;
  return true;
}
