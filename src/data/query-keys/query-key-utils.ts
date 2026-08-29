import type { QueryKeyRecord, QueryKeySegment } from "./query-key-types";

/**
 * Canonicalize a query-key record: sorted keys, undefined dropped, blank strings
 * dropped, nested records canonicalized recursively. Produces deterministic keys
 * so that logically-equal filter objects produce identical cache keys.
 */
export function canonicalize(record: QueryKeyRecord | undefined): QueryKeyRecord {
  if (!record) return {};
  const out: Record<string, QueryKeySegment> = {};
  for (const key of Object.keys(record).sort()) {
    const value = record[key];
    if (value === undefined) continue;
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed.length === 0) continue;
      out[key] = trimmed;
      continue;
    }
    if (value === null || typeof value === "number" || typeof value === "boolean") {
      out[key] = value;
      continue;
    }
    if (typeof value === "object") {
      const nested = canonicalize(value);
      if (Object.keys(nested).length > 0) out[key] = nested;
    }
  }
  return out;
}
