export type SortDirection = "asc" | "desc";

export interface SortRule<TField extends string> {
  field: TField;
  direction: SortDirection;
}

export function isSortDirection(v: unknown): v is SortDirection {
  return v === "asc" || v === "desc";
}

/**
 * Validate a sort rule against a caller-provided allowlist of fields.
 * Returns undefined when input is missing/invalid (repository picks its default).
 */
export function normalizeSort<TField extends string>(
  input: Partial<SortRule<TField>> | undefined,
  allowed: ReadonlyArray<TField>,
): SortRule<TField> | undefined {
  if (!input || typeof input.field !== "string") return undefined;
  if (!(allowed as readonly string[]).includes(input.field)) return undefined;
  const direction: SortDirection = isSortDirection(input.direction) ? input.direction : "asc";
  return { field: input.field as TField, direction };
}

/** Normalize a free-text search query. Blank → undefined. Trims + collapses whitespace. */
export function normalizeSearchQuery(input: string | undefined | null): string | undefined {
  if (typeof input !== "string") return undefined;
  const trimmed = input.trim().replace(/\s+/g, " ");
  return trimmed.length === 0 ? undefined : trimmed;
}
