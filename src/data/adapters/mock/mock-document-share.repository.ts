import type {
  DocumentShareRecord,
  DocumentShareRepository,
  InsertDocumentShareInput,
} from "@/data/contracts/document-share-repository";

export function createMockDocumentShareRepository(): DocumentShareRepository {
  const shares = new Map<string, DocumentShareRecord>();

  return {
    async listForDocument(documentId) {
      return Array.from(shares.values())
        .filter((s) => s.document_id === documentId)
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    },
    async insert(input: InsertDocumentShareInput) {
      const row: DocumentShareRecord = {
        id: crypto.randomUUID(),
        tenant_id: input.tenant_id,
        document_id: input.document_id,
        subject_type: input.subject_type,
        subject_id: input.subject_id,
        permission: "VIEW",
        note: input.note,
        expires_at: input.expires_at,
        created_at: new Date().toISOString(),
      };
      shares.set(row.id, row);
    },
    async getById(shareId) {
      return shares.get(shareId) ?? null;
    },
    async update(shareId, patch) {
      const existing = shares.get(shareId);
      if (!existing) return;
      shares.set(shareId, {
        ...existing,
        ...(patch.note !== undefined ? { note: patch.note } : {}),
        ...(patch.expires_at !== undefined ? { expires_at: patch.expires_at } : {}),
      });
    },
    async deleteById(shareId) {
      shares.delete(shareId);
    },
    async listRoleOptions() {
      return [];
    },
    async listFacilityOptions() {
      return [];
    },
    async listDepartmentOptions() {
      return [];
    },
    async listUserOptions() {
      return [];
    },
  };
}
