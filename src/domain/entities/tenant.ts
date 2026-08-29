import type { EntityId } from "../common/ids";

export type TenantStatus = "ACTIVE" | "SUSPENDED" | "INACTIVE";

export interface Tenant {
  id: EntityId;
  code: string;
  name: string;
  shortName: string | null;
  status: TenantStatus;
  defaultLocale: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
  rowVersion: number;
}

export function isTenantStatus(v: unknown): v is TenantStatus {
  return v === "ACTIVE" || v === "SUSPENDED" || v === "INACTIVE";
}
