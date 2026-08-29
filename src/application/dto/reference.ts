import type { ReferenceItemStatus, ReferenceSortField } from "@/domain";
import type { SortRule } from "../common/sorting";

export interface ListReferencesInput {
  page: number;
  pageSize: number;
  query?: string;
  status?: ReferenceItemStatus;
  sort?: SortRule<ReferenceSortField>;
}
