import { isReferenceItemStatus, type ReferenceItem } from "@/domain";
import type { ReferenceRow } from "../adapters/supabase/reference-row";

/**
 * Row → domain mapper. Rejects rows with missing required fields or invalid enums
 * by returning null. Ignores unknown fields; never leaks raw snake_case upstream.
 */
export function mapReferenceRow(row: unknown): ReferenceItem | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Partial<ReferenceRow>;

  if (typeof r.id !== "string" || r.id.length === 0) return null;
  if (typeof r.code !== "string" || r.code.length === 0) return null;
  if (typeof r.name !== "string" || r.name.length === 0) return null;
  if (typeof r.created_at !== "string") return null;
  if (typeof r.updated_at !== "string") return null;

  const status = r.status;
  if (!isReferenceItemStatus(status)) return null;

  return {
    id: r.id,
    code: r.code,
    name: r.name,
    status,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function mapReferenceRows(rows: readonly unknown[]): ReferenceItem[] {
  const out: ReferenceItem[] = [];
  for (const row of rows) {
    const mapped = mapReferenceRow(row);
    if (mapped) out.push(mapped);
  }
  return out;
}
