import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getRepositories } from "@/data/repository-provider";
import { logDocumentAudit } from "./use-document-audit";
import type {
  DocumentShareRecord,
  DocumentShareSubjectType,
  PickerOptionRecord,
} from "@/data/contracts/document-share-repository";

export type { DocumentShareSubjectType };
export type DocumentShareRow = DocumentShareRecord;
export type PickerOption = PickerOptionRecord;

const qk = {
  list: (documentId: string) => ["document-shares", documentId] as const,
  roles: (tenantId: string | null) => ["share-picker", "roles", tenantId] as const,
  facilities: (tenantId: string | null) => ["share-picker", "facilities", tenantId] as const,
  departments: (tenantId: string | null) => ["share-picker", "departments", tenantId] as const,
  users: (tenantId: string | null) => ["share-picker", "users", tenantId] as const,
};

export function useDocumentShares(documentId: string | null) {
  return useQuery({
    queryKey: qk.list(documentId ?? ""),
    enabled: !!documentId,
    queryFn: async () => {
      return (await getRepositories().documentShare.listForDocument(
        documentId!,
      )) as DocumentShareRow[];
    },
  });
}

export function useAddDocumentShare(documentId: string | null, tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      subject_type: DocumentShareSubjectType;
      subject_id: string;
      note?: string;
      expires_at?: string | null;
    }) => {
      if (!documentId || !tenantId) throw new Error("missing_context");
      await getRepositories().documentShare.insert({
        document_id: documentId,
        tenant_id: tenantId,
        subject_type: input.subject_type,
        subject_id: input.subject_id,
        note: input.note ?? null,
        expires_at: input.expires_at ?? null,
      });
      await logDocumentAudit({
        tenantId,
        documentId,
        action: "SHARE_GRANT",
        details: {
          subject_type: input.subject_type,
          subject_id: input.subject_id,
          permission: "VIEW",
          note: input.note ?? null,
          expires_at: input.expires_at ?? null,
        },
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.list(documentId ?? "") }),
  });
}

export function useUpdateDocumentShare(documentId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      shareId: string;
      note?: string | null;
      expires_at?: string | null;
    }) => {
      const repo = getRepositories().documentShare;
      const existing = await repo.getById(input.shareId);
      await repo.update(input.shareId, {
        note: input.note,
        expires_at: input.expires_at,
      });
      if (existing) {
        await logDocumentAudit({
          tenantId: existing.tenant_id,
          documentId: existing.document_id,
          action: "SHARE_UPDATE",
          details: {
            subject_type: existing.subject_type,
            subject_id: existing.subject_id,
            note: input.note ?? existing.note,
            expires_at: input.expires_at ?? existing.expires_at,
          },
        });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.list(documentId ?? "") }),
  });
}

export function useDeleteDocumentShare(documentId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (shareId: string) => {
      const repo = getRepositories().documentShare;
      const existing = await repo.getById(shareId);
      await repo.deleteById(shareId);
      if (existing) {
        await logDocumentAudit({
          tenantId: existing.tenant_id,
          documentId: existing.document_id,
          action: "SHARE_REVOKE",
          details: {
            subject_type: existing.subject_type,
            subject_id: existing.subject_id,
            note: existing.note,
            expires_at: existing.expires_at,
          },
        });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.list(documentId ?? "") }),
  });
}

export function useRoleOptions(tenantId: string | null) {
  return useQuery({
    queryKey: qk.roles(tenantId),
    enabled: !!tenantId,
    queryFn: async (): Promise<PickerOption[]> =>
      (await getRepositories().documentShare.listRoleOptions(tenantId!)) as PickerOption[],
  });
}

export function useFacilityOptions(tenantId: string | null) {
  return useQuery({
    queryKey: qk.facilities(tenantId),
    enabled: !!tenantId,
    queryFn: async (): Promise<PickerOption[]> =>
      (await getRepositories().documentShare.listFacilityOptions(tenantId!)) as PickerOption[],
  });
}

export function useDepartmentOptions(tenantId: string | null) {
  return useQuery({
    queryKey: qk.departments(tenantId),
    enabled: !!tenantId,
    queryFn: async (): Promise<PickerOption[]> =>
      (await getRepositories().documentShare.listDepartmentOptions(tenantId!)) as PickerOption[],
  });
}

export function useUserOptions(tenantId: string | null) {
  return useQuery({
    queryKey: qk.users(tenantId),
    enabled: !!tenantId,
    queryFn: async (): Promise<PickerOption[]> =>
      (await getRepositories().documentShare.listUserOptions(tenantId!)) as PickerOption[],
  });
}
