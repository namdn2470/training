import { supabaseClient } from "@/data/client/supabase-client";
import type {
  DocumentListFilters,
  DocumentRecord,
  DocumentRepository,
  DocumentVersionRecord,
  ExportDocumentsInput,
  InsertDocumentInput,
  InsertDocumentVersionInput,
  UpdateDocumentPatch,
} from "@/data/contracts/document-repository";

export function createSupabaseDocumentRepository(): DocumentRepository {
  return {
    async list(tenantId, filters): Promise<readonly DocumentRecord[]> {
      let q = supabaseClient
        .from("documents")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false });

      const search = filters.search?.trim();
      if (search) {
        const esc = search.replace(/[%,()]/g, " ");
        q = q.or(`name.ilike.%${esc}%,file_type.ilike.%${esc}%`);
      }
      if (filters.category && filters.category !== "all") {
        q = q.eq("category", filters.category);
      }
      if (filters.issuedFrom) q = q.gte("issued_date", filters.issuedFrom);
      if (filters.issuedTo) q = q.lte("issued_date", filters.issuedTo);

      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as DocumentRecord[];
    },

    async listVersions(documentId: string): Promise<readonly DocumentVersionRecord[]> {
      const { data, error } = await supabaseClient
        .from("document_versions")
        .select("*")
        .eq("document_id", documentId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as DocumentVersionRecord[];
    },

    async insert(input: InsertDocumentInput): Promise<DocumentRecord> {
      const { data, error } = await supabaseClient
        .from("documents")
        .insert(input)
        .select("*")
        .single();
      if (error) throw error;
      return data as DocumentRecord;
    },

    async update(id: string, patch: UpdateDocumentPatch): Promise<DocumentRecord> {
      const { data, error } = await supabaseClient
        .from("documents")
        .update(patch)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as DocumentRecord;
    },

    async deleteById(id: string): Promise<void> {
      const { error } = await supabaseClient.from("documents").delete().eq("id", id);
      if (error) throw error;
    },

    async insertVersion(input: InsertDocumentVersionInput): Promise<void> {
      const { error } = await supabaseClient.from("document_versions").insert(input as never);
      if (error) throw error;
    },

    async exportRows(input: ExportDocumentsInput): Promise<readonly DocumentRecord[]> {
      let q = supabaseClient
        .from("documents")
        .select("*")
        .eq("tenant_id", input.tenantId)
        .order(input.field, { ascending: false });

      if (input.from) {
        const fromIso = input.field === "issued_date" ? input.from : `${input.from}T00:00:00.000Z`;
        q = q.gte(input.field, fromIso);
      }
      if (input.to) {
        const toIso = input.field === "issued_date" ? input.to : `${input.to}T23:59:59.999Z`;
        q = q.lte(input.field, toIso);
      }

      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as DocumentRecord[];
    },
  };
}
