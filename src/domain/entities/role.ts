import type { EntityId } from "../common/ids";

export type RoleType = "SYSTEM" | "TENANT" | "FACILITY" | "DEPARTMENT";
export type RoleStatus = "ACTIVE" | "INACTIVE";
export type PermissionScope = "GLOBAL" | "TENANT" | "FACILITY" | "DEPARTMENT";

export interface Role {
  id: EntityId;
  tenantId: EntityId | null;
  code: string;
  name: string;
  description: string | null;
  roleType: RoleType;
  scopeType: PermissionScope;
  isSystem: boolean;
  status: RoleStatus;
  createdAt: string;
  updatedAt: string;
  rowVersion: number;
}

export function isRoleType(v: unknown): v is RoleType {
  return v === "SYSTEM" || v === "TENANT" || v === "FACILITY" || v === "DEPARTMENT";
}
export function isRoleStatus(v: unknown): v is RoleStatus {
  return v === "ACTIVE" || v === "INACTIVE";
}
export function isPermissionScope(v: unknown): v is PermissionScope {
  return v === "GLOBAL" || v === "TENANT" || v === "FACILITY" || v === "DEPARTMENT";
}
