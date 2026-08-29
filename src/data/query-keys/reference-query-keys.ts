import type { ListReferencesInput } from "@/application/dto/reference";
import type { QueryKey } from "./query-key-types";
import { canonicalize } from "./query-key-utils";

const ROOT = "reference" as const;

export const referenceQueryKeys = {
  all: [ROOT] as const satisfies QueryKey,
  lists: () => [ROOT, "list"] as const satisfies QueryKey,
  list: (input: ListReferencesInput): QueryKey =>
    [
      ROOT,
      "list",
      canonicalize({
        page: input.page,
        pageSize: input.pageSize,
        query: input.query,
        status: input.status,
        sortField: input.sort?.field,
        sortDirection: input.sort?.direction,
      }),
    ] as const,
  details: () => [ROOT, "detail"] as const satisfies QueryKey,
  detail: (id: string): QueryKey => [ROOT, "detail", id] as const,
};
