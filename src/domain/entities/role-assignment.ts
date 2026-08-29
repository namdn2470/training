import type { EntityId } from "../common/ids";
import type { PermissionScope } from "./role";

export type AssignmentStatus = "ACTIVE" | "SUSPENDED" | "EXPIRED" | "REVOKED";

export interface RoleAssignment {
  id: EntityId;
  tenantId: EntityId | null;
  userId: EntityId;
  roleId: EntityId;
  facilityId: EntityId | null;
  departmentId: EntityId | null;
  scopeType: PermissionScope;
  status: AssignmentStatus;
  validFrom: string | null;
  validTo: string | null;
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
  rowVersion: number;
}

export function isAssignmentStatus(v: unknown): v is AssignmentStatus {
  return v === "ACTIVE" || v === "SUSPENDED" || v === "EXPIRED" || v === "REVOKED";
}
