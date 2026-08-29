import { supabaseClient } from "@/data/client/supabase-client";
import type {
  DocumentAuditLogRecord,
  DocumentAuditRepository,
  InsertDocumentAuditInput,
} from "@/data/contracts/document-audit-repository";

export function createSupabaseDocumentAuditRepository(): DocumentAuditRepository {
  return {
    async currentActor() {
      const { data } = await supabaseClient.auth.getUser();
      return { id: data?.user?.id ?? null, email: data?.user?.email ?? null };
    },

    async insert(input: InsertDocumentAuditInput): Promise<void> {
      await supabaseClient.from("document_audit_logs").insert({
        tenant_id: input.tenant_id,
        document_id: input.document_id,
        action: input.action,
        actor_id: input.actor_id,
        actor_email: input.actor_email,
        target_name: input.target_name,
        details: input.details as never,
      });
    },

    async listForDocument(documentId, limit = 200): Promise<readonly DocumentAuditLogRecord[]> {
      const { data, error } = await supabaseClient
        .from("document_audit_logs")
        .select("*")
        .eq("document_id", documentId)
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as DocumentAuditLogRecord[];
    },
  };
}
