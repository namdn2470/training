import type {
  DocumentAuditLogRecord,
  DocumentAuditRepository,
  InsertDocumentAuditInput,
} from "@/data/contracts/document-audit-repository";

export function createMockDocumentAuditRepository(): DocumentAuditRepository {
  const logs: DocumentAuditLogRecord[] = [];

  return {
    async currentActor() {
      return { id: null, email: null };
    },
    async insert(input: InsertDocumentAuditInput) {
      logs.push({
        id: crypto.randomUUID(),
        tenant_id: input.tenant_id,
        document_id: input.document_id,
        action: input.action,
        actor_id: input.actor_id,
        actor_email: input.actor_email,
        target_name: input.target_name,
        details: input.details,
        created_at: new Date().toISOString(),
      });
    },
    async listForDocument(documentId, limit = 200) {
      return logs
        .filter((l) => l.document_id === documentId)
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
        .slice(0, limit);
    },
  };
}
