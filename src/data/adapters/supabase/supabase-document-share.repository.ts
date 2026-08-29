import { supabaseClient } from "@/data/client/supabase-client";
import type {
  DocumentShareRecord,
  DocumentShareRepository,
  InsertDocumentShareInput,
  PickerOptionRecord,
} from "@/data/contracts/document-share-repository";

export function createSupabaseDocumentShareRepository(): DocumentShareRepository {
  return {
    async listForDocument(documentId): Promise<readonly DocumentShareRecord[]> {
      const { data, error } = await supabaseClient
        .from("document_shares")
        .select("*")
        .eq("document_id", documentId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as DocumentShareRecord[];
    },

    async insert(input: InsertDocumentShareInput): Promise<void> {
      const { error } = await supabaseClient.from("document_shares").insert({
        document_id: input.document_id,
        tenant_id: input.tenant_id,
        subject_type: input.subject_type,
        subject_id: input.subject_id,
        permission: "VIEW",
        note: input.note,
        expires_at: input.expires_at,
      });
      if (error) throw error;
    },

    async getById(shareId): Promise<DocumentShareRecord | null> {
      const { data } = await supabaseClient
        .from("document_shares")
        .select("*")
        .eq("id", shareId)
        .maybeSingle();
      return (data as DocumentShareRecord | null) ?? null;
    },

    async update(shareId, patch): Promise<void> {
      const row: Record<string, unknown> = {};
      if (patch.note !== undefined) row.note = patch.note;
      if (patch.expires_at !== undefined) row.expires_at = patch.expires_at;
      if (Object.keys(row).length === 0) return;
      const { error } = await supabaseClient
        .from("document_shares")
        .update(row as never)
        .eq("id", shareId);
      if (error) throw error;
    },

    async deleteById(shareId): Promise<void> {
      const { error } = await supabaseClient.from("document_shares").delete().eq("id", shareId);
      if (error) throw error;
    },

    async listRoleOptions(tenantId): Promise<readonly PickerOptionRecord[]> {
      const { data, error } = await supabaseClient
        .from("roles")
        .select("id, name, code, tenant_id, status")
        .in("status", ["ACTIVE"])
        .or(`tenant_id.eq.${tenantId},tenant_id.is.null`);
      if (error) throw error;
      return (data ?? []).map((r) => ({ id: r.id, label: r.name, sub: r.code }));
    },

    async listFacilityOptions(tenantId): Promise<readonly PickerOptionRecord[]> {
      const { data, error } = await supabaseClient
        .from("facilities")
        .select("id, name, code")
        .eq("tenant_id", tenantId)
        .order("name");
      if (error) throw error;
      return (data ?? []).map((r) => ({ id: r.id, label: r.name, sub: r.code }));
    },

    async listDepartmentOptions(tenantId): Promise<readonly PickerOptionRecord[]> {
      const { data, error } = await supabaseClient
        .from("departments")
        .select("id, name, code")
        .eq("tenant_id", tenantId)
        .order("name");
      if (error) throw error;
      return (data ?? []).map((r) => ({ id: r.id, label: r.name, sub: r.code }));
    },

    async listUserOptions(tenantId): Promise<readonly PickerOptionRecord[]> {
      const { data: mem, error } = await supabaseClient
        .from("organization_memberships")
        .select("user_id")
        .eq("tenant_id", tenantId)
        .eq("status", "ACTIVE");
      if (error) throw error;
      const ids = Array.from(new Set((mem ?? []).map((m) => m.user_id)));
      if (!ids.length) return [];
      const { data: profiles, error: pErr } = await supabaseClient
        .from("user_profiles")
        .select("auth_user_id, display_name, email_normalized")
        .in("auth_user_id", ids);
      if (pErr) throw pErr;
      return (profiles ?? []).map((p) => ({
        id: p.auth_user_id,
        label: p.display_name,
        sub: p.email_normalized,
      }));
    },
  };
}
