import { useQuery } from "@tanstack/react-query";
import type { ListReferencesInput } from "@/application/dto/reference";
import { canonicalizeListInput } from "@/application/services/reference.service";
import { referenceQueryKeys } from "@/data/query-keys";
import { getReferenceService } from "./reference-service-singleton";

/**
 * React-Query hook for the reference list. Component code depends on this hook
 * only — never on Supabase, mock data, or the repository provider directly.
 */
export function useReferenceList(input: Partial<ListReferencesInput> = {}) {
  const canonical = canonicalizeListInput(input);
  return useQuery({
    queryKey: referenceQueryKeys.list(canonical),
    queryFn: async () => {
      const service = getReferenceService();
      const result = await service.list(canonical);
      if (!result.ok) throw result.error;
      return result.value;
    },
    staleTime: 30_000,
  });
}
