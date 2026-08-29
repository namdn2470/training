import { supabaseClient } from "@/data/client/supabase-client";
import type {
  CertificateForEnrollment,
  CertificateHistoryRecord,
  CertificateWithJoin,
  CertTemplateRecord,
  IssueCertificateInput,
  RevokeCertificateInput,
  SaveCertTemplateInput,
  TrainingCertificateRepository,
} from "@/data/contracts/training-certificate-repository";

const TEMPLATE_COLS =
  "id,tenant_id,name,is_default,logo_url,header_title,subtitle,intro_text,body_text,footer_note,issuer_name,issuer_title,signer_name,signer_title,signer_location,primary_color,created_at,updated_at";

export function createSupabaseTrainingCertificateRepository(): TrainingCertificateRepository {
  return {
    async listByTenant(tenantId): Promise<CertificateWithJoin[]> {
      const { data, error } = await supabaseClient
        .from("training_certificates")
        .select(
          `
          id, code, status, issued_at, expire_at, verification_hash,
          training_enrollments!inner (
            training_students!inner ( code, full_name ),
            training_classes!inner ( code, name )
          )
        `,
        )
        .eq("tenant_id", tenantId)
        .order("issued_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r: Record<string, unknown>) => {
        const e = r.training_enrollments as {
          training_students: { code: string; full_name: string };
          training_classes: { code: string; name: string };
        };
        return {
          id: r.id as string,
          code: r.code as string,
          status: r.status as string,
          issued_at: r.issued_at as string,
          expire_at: r.expire_at as string | null,
          verification_hash: r.verification_hash as string,
          student_name: e.training_students.full_name,
          student_code: e.training_students.code,
          class_code: e.training_classes.code,
          class_name: e.training_classes.name,
        };
      });
    },

    async listByEnrollments(enrollmentIds): Promise<CertificateForEnrollment[]> {
      if (enrollmentIds.length === 0) return [];
      const { data, error } = await supabaseClient
        .from("training_certificates")
        .select("id, enrollment_id, code, status")
        .in("enrollment_id", enrollmentIds as string[]);
      if (error) throw error;
      return (data ?? []) as unknown as CertificateForEnrollment[];
    },

    async issueCertificate(input: IssueCertificateInput): Promise<string> {
      const { data, error } = await supabaseClient.rpc("training_issue_certificate", {
        p_enrollment_id: input.enrollmentId,
        p_expire_at: input.expireAt || undefined,
      });
      if (error) throw error;
      return data as string;
    },

    async revokeCertificate(input: RevokeCertificateInput): Promise<void> {
      const { error } = await supabaseClient
        .from("training_certificates")
        .update({
          status: "REVOKED",
          revoked_at: new Date().toISOString(),
          revoke_reason: input.reason || null,
        } as never)
        .eq("id", input.id);
      if (error) throw error;
    },

    async listHistory(certificateId): Promise<CertificateHistoryRecord[]> {
      const { data, error } = await supabaseClient
        .from("training_certificate_history")
        .select(
          "id, certificate_id, event_type, from_status, to_status, reason, changed_by, changed_at, snapshot",
        )
        .eq("certificate_id", certificateId)
        .order("changed_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r) => ({
        id: r.id as string,
        certificate_id: r.certificate_id as string,
        event_type: r.event_type as string,
        from_status: (r.from_status as string | null) ?? null,
        to_status: (r.to_status as string | null) ?? null,
        reason: (r.reason as string | null) ?? null,
        changed_by: (r.changed_by as string | null) ?? null,
        changed_at: r.changed_at as string,
        snapshot: (r.snapshot as Record<string, unknown> | null) ?? {},
      }));
    },

    async listTemplates(tenantId): Promise<CertTemplateRecord[]> {
      const { data, error } = await supabaseClient
        .from("training_certificate_templates")
        .select(TEMPLATE_COLS)
        .eq("tenant_id", tenantId)
        .order("is_default", { ascending: false })
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as CertTemplateRecord[];
    },

    async getDefaultTemplate(tenantId): Promise<CertTemplateRecord | null> {
      const { data, error } = await supabaseClient
        .from("training_certificate_templates")
        .select(TEMPLATE_COLS)
        .eq("tenant_id", tenantId)
        .eq("is_default", true)
        .maybeSingle();
      if (error) throw error;
      return (data as CertTemplateRecord | null) ?? null;
    },

    async saveTemplate(input: SaveCertTemplateInput): Promise<string> {
      if (input.id) {
        const { error } = await supabaseClient
          .from("training_certificate_templates")
          .update(input.values as never)
          .eq("id", input.id);
        if (error) throw error;
        return input.id;
      }
      const { data, error } = await supabaseClient
        .from("training_certificate_templates")
        .insert({ tenant_id: input.tenantId, ...input.values } as never)
        .select("id")
        .single();
      if (error) throw error;
      return (data as { id: string }).id;
    },

    async deleteTemplate(id): Promise<void> {
      const { error } = await supabaseClient
        .from("training_certificate_templates")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },

    async setDefaultTemplate(id): Promise<void> {
      const { error } = await supabaseClient
        .from("training_certificate_templates")
        .update({ is_default: true } as never)
        .eq("id", id);
      if (error) throw error;
    },
  };
}
