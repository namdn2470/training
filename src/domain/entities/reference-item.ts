import type { EntityId } from "../common/ids";

export type ReferenceItemStatus = "ACTIVE" | "INACTIVE";

/** Canonical shape of a reference-catalog item as used by application/UI layers. */
export interface ReferenceItem {
  id: EntityId;
  code: string;
  name: string;
  status: ReferenceItemStatus;
  createdAt: string;
  updatedAt: string;
}

export const REFERENCE_SORT_FIELDS = ["code", "name", "createdAt", "updatedAt"] as const;
export type ReferenceSortField = (typeof REFERENCE_SORT_FIELDS)[number];

export function isReferenceItemStatus(v: unknown): v is ReferenceItemStatus {
  return v === "ACTIVE" || v === "INACTIVE";
}

export function isReferenceSortField(v: unknown): v is ReferenceSortField {
  return typeof v === "string" && (REFERENCE_SORT_FIELDS as readonly string[]).includes(v);
}
