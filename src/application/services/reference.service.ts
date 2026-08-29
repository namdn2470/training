import type { EntityId, ReferenceItem } from "@/domain";
import { REFERENCE_SORT_FIELDS, type ReferenceSortField } from "@/domain";
import { isReferenceItemStatus } from "@/domain";
import {
  normalizePageRequest,
  normalizeSearchQuery,
  normalizeSort,
  type PageResult,
  type Result,
  type SortRule,
} from "@/application/common";
import type { ListReferencesInput } from "@/application/dto/reference";
import type { ReferenceRepository } from "@/data/contracts";

export interface ReferenceService {
  list(input: Partial<ListReferencesInput>): Promise<Result<PageResult<ReferenceItem>>>;
  getById(id: EntityId): Promise<Result<ReferenceItem | null>>;
}

export function createReferenceService(repository: ReferenceRepository): ReferenceService {
  return {
    async list(input) {
      const canonical = canonicalizeListInput(input);
      return repository.list(canonical);
    },
    async getById(id) {
      return repository.getById(id);
    },
  };
}

export function canonicalizeListInput(
  input: Partial<ListReferencesInput> | undefined,
): ListReferencesInput {
  const { page, pageSize } = normalizePageRequest(input);
  const query = normalizeSearchQuery(input?.query);
  const status = isReferenceItemStatus(input?.status) ? input!.status : undefined;
  const sort: SortRule<ReferenceSortField> | undefined = normalizeSort<ReferenceSortField>(
    input?.sort as Partial<SortRule<ReferenceSortField>> | undefined,
    REFERENCE_SORT_FIELDS,
  );
  return { page, pageSize, query, status, sort };
}
