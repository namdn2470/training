/**
 * Repository contract for `documents` and `document_versions` tables (metadata CRUD).
 * Object-storage side (upload/list/remove/signed URL) lives in a separate ObjectStorage
 * contract per ADR-008 — this repository intentionally does NOT touch storage.
 */

export type DocumentRecord = {
  id: string;
  tenant_id: string;
  name: string;
  category: string;
  file_type: string;
  size_bytes: number;
  storage_path: string | null;
  current_version: string;
  issued_date: string | null;
  created_at: string;
  updated_at: string;
};

export type DocumentVersionAction = "created" | "updated" | "versioned" | "restored";

export type DocumentVersionRecord = {
  id: string;
  document_id: string;
  version: string;
  action: DocumentVersionAction;
  note: string | null;
  storage_path: string | null;
  size_bytes: number;
  file_type: string;
  actor_email: string | null;
  snapshot: Record<string, unknown>;
  created_at: string;
};

export type DocumentListFilters = {
  search?: string | null;
  category?: string | null;
  issuedFrom?: string | null;
  issuedTo?: string | null;
};

export type InsertDocumentInput = {
  tenant_id: string;
  name: string;
  category: string;
  file_type: string;
  size_bytes: number;
  current_version: string;
  issued_date: string | null;
};

export type UpdateDocumentPatch = {
  name?: string;
  category?: string;
  issued_date?: string | null;
  current_version?: string;
  storage_path?: string | null;
  size_bytes?: number;
  file_type?: string;
};

export type InsertDocumentVersionInput = {
  tenant_id: string;
  document_id: string;
  version: string;
  action: DocumentVersionAction;
  note: string | null;
  storage_path: string | null;
  size_bytes: number;
  file_type: string;
  actor_email: string | null;
  snapshot: Record<string, unknown>;
};

export type ExportDocumentsInput = {
  tenantId: string;
  field: "created_at" | "updated_at" | "issued_date";
  from: string | null;
  to: string | null;
};

export interface DocumentRepository {
  list(tenantId: string, filters: DocumentListFilters): Promise<readonly DocumentRecord[]>;
  listVersions(documentId: string): Promise<readonly DocumentVersionRecord[]>;
  insert(input: InsertDocumentInput): Promise<DocumentRecord>;
  update(id: string, patch: UpdateDocumentPatch): Promise<DocumentRecord>;
  deleteById(id: string): Promise<void>;
  insertVersion(input: InsertDocumentVersionInput): Promise<void>;
  exportRows(input: ExportDocumentsInput): Promise<readonly DocumentRecord[]>;
}
