import type {
  DocumentRecord,
  DocumentRepository,
  DocumentVersionRecord,
} from "@/data/contracts/document-repository";

/**
 * In-memory mock. Sufficient for unit tests; does NOT model RLS or storage.
 */
export function createMockDocumentRepository(): DocumentRepository {
  const docs = new Map<string, DocumentRecord>();
  const versions: DocumentVersionRecord[] = [];

  return {
    async list(tenantId) {
      return Array.from(docs.values())
        .filter((d) => d.tenant_id === tenantId)
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    },
    async listVersions(documentId) {
      return versions
        .filter((v) => v.document_id === documentId)
        .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    },
    async insert(input) {
      const now = new Date().toISOString();
      const row: DocumentRecord = {
        id: crypto.randomUUID(),
        storage_path: null,
        created_at: now,
        updated_at: now,
        ...input,
      };
      docs.set(row.id, row);
      return row;
    },
    async update(id, patch) {
      const cur = docs.get(id);
      if (!cur) throw new Error("not_found");
      const next: DocumentRecord = { ...cur, ...patch, updated_at: new Date().toISOString() };
      docs.set(id, next);
      return next;
    },
    async deleteById(id) {
      docs.delete(id);
    },
    async insertVersion(input) {
      versions.push({
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        ...input,
      });
    },
    async exportRows(input) {
      return Array.from(docs.values()).filter((d) => d.tenant_id === input.tenantId);
    },
  };
}
