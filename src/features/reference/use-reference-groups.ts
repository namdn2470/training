import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRepositories } from "@/data/repository-provider";
import type {
  ReferenceGroupRecord,
  UpsertReferenceGroupValues,
} from "@/data/contracts/reference-catalog-repository";

export type ReferenceGroup = ReferenceGroupRecord;
export type UpsertReferenceGroupInput = UpsertReferenceGroupValues;

export const referenceGroupsKey = ["reference_groups"] as const;

export function useReferenceGroups(opts?: { onlyActive?: boolean }) {
  return useQuery({
    queryKey: [...referenceGroupsKey, opts?.onlyActive ?? false],
    queryFn: () => getRepositories().referenceCatalog.listGroups(opts),
    staleTime: 30_000,
  });
}

export function useUpsertReferenceGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpsertReferenceGroupInput) =>
      getRepositories().referenceCatalog.upsertGroup(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: referenceGroupsKey }),
  });
}

export function useDeleteReferenceGroup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => getRepositories().referenceCatalog.deleteGroup(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: referenceGroupsKey });
      qc.invalidateQueries({ queryKey: ["reference_items"] });
    },
  });
}
