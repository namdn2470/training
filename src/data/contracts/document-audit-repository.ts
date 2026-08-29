/**
 * Repository contract for `document_audit_logs` — module-specific audit log for
 * document actions (CREATE/UPDATE/DELETE/VERSION_x/SHARE_x). Distinct from the
 * system-wide `audit_events` table exposed by AuditAdminRepository (#2c).
 */

export type DocumentAuditAction =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "VERSION_CREATE"
  | "VERSION_RESTORE"
  | "SHARE_GRANT"
  | "SHARE_REVOKE"
  | "SHARE_UPDATE";

export type DocumentAuditLogRecord = {
  id: string;
  tenant_id: string;
  document_id: string | null;
  action: DocumentAuditAction;
  actor_id: string | null;
  actor_email: string | null;
  target_name: string | null;
  details: Record<string, unknown>;
  created_at: string;
};

export type InsertDocumentAuditInput = {
  tenant_id: string;
  document_id: string | null;
  action: DocumentAuditAction;
  actor_id: string | null;
  actor_email: string | null;
  target_name: string | null;
  details: Record<string, unknown>;
};

export interface DocumentAuditRepository {
  currentActor(): Promise<{ id: string | null; email: string | null }>;
  insert(input: InsertDocumentAuditInput): Promise<void>;
  listForDocument(documentId: string, limit?: number): Promise<readonly DocumentAuditLogRecord[]>;
}
