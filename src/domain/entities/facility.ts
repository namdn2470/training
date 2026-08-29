import type { EntityId } from "../common/ids";

export type FacilityStatus = "ACTIVE" | "INACTIVE";
export type FacilityType =
  "HOSPITAL" | "CLINIC" | "TRAINING_CENTER" | "ADMINISTRATIVE_UNIT" | "OTHER";

export interface Facility {
  id: EntityId;
  tenantId: EntityId;
  code: string;
  name: string;
  shortName: string | null;
  facilityType: FacilityType;
  status: FacilityStatus;
  provinceCode: string | null;
  timezone: string;
  createdAt: string;
  updatedAt: string;
  rowVersion: number;
}

export function isFacilityStatus(v: unknown): v is FacilityStatus {
  return v === "ACTIVE" || v === "INACTIVE";
}

export function isFacilityType(v: unknown): v is FacilityType {
  return (
    v === "HOSPITAL" ||
    v === "CLINIC" ||
    v === "TRAINING_CENTER" ||
    v === "ADMINISTRATIVE_UNIT" ||
    v === "OTHER"
  );
}
