import type { EntityId, ReferenceItem } from "@/domain";
import type { PageResult, Result } from "@/application/common";
import type { ListReferencesInput } from "@/application/dto/reference";

/**
 * Repository contract for the Reference vertical slice.
 * Contains no Supabase / PostgREST / framework types.
 */
export interface ReferenceRepository {
  list(input: ListReferencesInput): Promise<Result<PageResult<ReferenceItem>>>;
  getById(id: EntityId): Promise<Result<ReferenceItem | null>>;
}
