import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRepositories } from "@/data/repository-provider";
import type {
  ReferenceItemRecord,
  ReferenceItemsPageQuery,
  ReferenceItemsPageResult,
  UpsertReferenceItemValues,
} from "@/data/contracts/reference-catalog-repository";

export type ReferenceCatalogItem = ReferenceItemRecord;
export type ReferenceItemSortKey = NonNullable<ReferenceItemsPageQuery["sortKey"]>;
export type ReferenceItemsPageParams = ReferenceItemsPageQuery;
export type ReferenceItemsPage = ReferenceItemsPageResult;
export type UpsertReferenceItemInput = UpsertReferenceItemValues;

export const referenceItemsKey = (groupKey?: string) =>
  groupKey ? ["reference_items", groupKey] : ["reference_items"];

export function useReferenceItems(groupKey?: string) {
  return useQuery({
    queryKey: referenceItemsKey(groupKey),
    queryFn: () => getRepositories().referenceCatalog.listItems(groupKey),
    staleTime: 30_000,
  });
}

export function useReferenceItemsPage(params: ReferenceItemsPageParams) {
  const {
    groupKey,
    search = "",
    sortKey = "sort_order",
    sortDir = "asc",
    page = 1,
    pageSize = 20,
    status = "ALL",
  } = params;
  const searchTrim = search.trim();

  return useQuery({
    queryKey: [
      "reference_items",
      groupKey,
      "page",
      { searchTrim, sortKey, sortDir, page, pageSize, status },
    ],
    queryFn: () =>
      getRepositories().referenceCatalog.listItemsPage({
        groupKey,
        search: searchTrim,
        sortKey,
        sortDir,
        page,
        pageSize,
        status,
      }),
    staleTime: 15_000,
    placeholderData: (prev) => prev,
  });
}

export function useUpsertReferenceItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertReferenceItemInput) =>
      getRepositories().referenceCatalog.upsertItem(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reference_items"] }),
  });
}

export function useDeleteReferenceItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => getRepositories().referenceCatalog.deleteItem(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["reference_items"] }),
  });
}
