import { useQuery } from "@tanstack/react-query";
import { getRepositories } from "@/data/repository-provider";
import type {
  DocumentAuditAction,
  DocumentAuditLogRecord,
} from "@/data/contracts/document-audit-repository";

export type { DocumentAuditAction };
export type DocumentAuditLogRow = DocumentAuditLogRecord;

export type LogAuditInput = {
  tenantId: string;
  documentId: string | null;
  action: DocumentAuditAction;
  targetName?: string | null;
  details?: Record<string, unknown>;
  actorEmail?: string | null;
};

export async function logDocumentAudit(input: LogAuditInput): Promise<void> {
  try {
    const repo = getRepositories().documentAudit;
    const actor = await repo.currentActor();
    await repo.insert({
      tenant_id: input.tenantId,
      document_id: input.documentId,
      action: input.action,
      actor_id: actor.id,
      actor_email: input.actorEmail ?? actor.email ?? null,
      target_name: input.targetName ?? null,
      details: input.details ?? {},
    });
  } catch {
    // Never break the main mutation because audit logging failed
  }
}

export function useDocumentAuditLogs(documentId: string | null) {
  return useQuery({
    queryKey: ["document-audit-logs", documentId] as const,
    enabled: !!documentId,
    queryFn: async () =>
      (await getRepositories().documentAudit.listForDocument(documentId!)) as DocumentAuditLogRow[],
  });
}
