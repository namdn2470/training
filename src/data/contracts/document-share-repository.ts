/**
 * Repository contract for `document_shares` and the picker lookups used by the
 * share dialog (roles / facilities / departments / users). Kept separate from
 * DocumentRepository because sharing is a distinct admin/write concern with
 * its own permission semantics and audit trail (SHARE_GRANT / SHARE_REVOKE).
 */

export type DocumentShareSubjectType = "ROLE" | "USER" | "FACILITY" | "DEPARTMENT";

export type DocumentShareRecord = {
  id: string;
  tenant_id: string;
  document_id: string;
  subject_type: DocumentShareSubjectType;
  subject_id: string;
  permission: "VIEW";
  note: string | null;
  expires_at: string | null;
  created_at: string;
};

export type InsertDocumentShareInput = {
  document_id: string;
  tenant_id: string;
  subject_type: DocumentShareSubjectType;
  subject_id: string;
  note: string | null;
  expires_at: string | null;
};

export type UpdateDocumentShareInput = {
  note?: string | null;
  expires_at?: string | null;
};

export type PickerOptionRecord = { id: string; label: string; sub: string | null };

export interface DocumentShareRepository {
  listForDocument(documentId: string): Promise<readonly DocumentShareRecord[]>;
  insert(input: InsertDocumentShareInput): Promise<void>;
  getById(shareId: string): Promise<DocumentShareRecord | null>;
  update(shareId: string, patch: UpdateDocumentShareInput): Promise<void>;
  deleteById(shareId: string): Promise<void>;

  listRoleOptions(tenantId: string): Promise<readonly PickerOptionRecord[]>;
  listFacilityOptions(tenantId: string): Promise<readonly PickerOptionRecord[]>;
  listDepartmentOptions(tenantId: string): Promise<readonly PickerOptionRecord[]>;
  listUserOptions(tenantId: string): Promise<readonly PickerOptionRecord[]>;
}
