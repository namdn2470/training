import type { EntityId } from "../common/ids";

export type PermissionRisk = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type PermissionStatus = "ACTIVE" | "INACTIVE";

export interface Permission {
  id: EntityId;
  code: string;
  module: string;
  resource: string;
  action: string;
  description: string | null;
  riskLevel: PermissionRisk;
  isSystem: boolean;
  status: PermissionStatus;
  createdAt: string;
  updatedAt: string;
}

export function isPermissionRisk(v: unknown): v is PermissionRisk {
  return v === "LOW" || v === "MEDIUM" || v === "HIGH" || v === "CRITICAL";
}
export function isPermissionStatus(v: unknown): v is PermissionStatus {
  return v === "ACTIVE" || v === "INACTIVE";
}
