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

interface MockCertRow {
  id: string;
  tenant_id: string;
  enrollment_id: string;
  code: string;
  status: string;
  issued_at: string;
  expire_at: string | null;
  verification_hash: string;
  revoked_at: string | null;
  revoke_reason: string | null;
  join?: {
    student_name: string;
    student_code: string;
    class_code: string;
    class_name: string;
  };
}

export interface MockTrainingCertSeed {
  certs?: MockCertRow[];
  history?: CertificateHistoryRecord[];
  templates?: CertTemplateRecord[];
}

export function createMockTrainingCertificateRepository(
  seed: MockTrainingCertSeed = {},
): TrainingCertificateRepository {
  const certs: MockCertRow[] = [...(seed.certs ?? [])];
  const history: CertificateHistoryRecord[] = [...(seed.history ?? [])];
  const templates: CertTemplateRecord[] = [...(seed.templates ?? [])];
  const now = () => new Date().toISOString();

  return {
    async listByTenant(tenantId): Promise<CertificateWithJoin[]> {
      return certs
        .filter((c) => c.tenant_id === tenantId)
        .sort((a, b) => (a.issued_at < b.issued_at ? 1 : -1))
        .map((c) => ({
          id: c.id,
          code: c.code,
          status: c.status,
          issued_at: c.issued_at,
          expire_at: c.expire_at,
          verification_hash: c.verification_hash,
          student_name: c.join?.student_name ?? "",
          student_code: c.join?.student_code ?? "",
          class_code: c.join?.class_code ?? "",
          class_name: c.join?.class_name ?? "",
        }));
    },

    async listByEnrollments(enrollmentIds): Promise<CertificateForEnrollment[]> {
      const set = new Set(enrollmentIds);
      return certs
        .filter((c) => set.has(c.enrollment_id))
        .map((c) => ({
          id: c.id,
          enrollment_id: c.enrollment_id,
          code: c.code,
          status: c.status,
        }));
    },

    async issueCertificate(input: IssueCertificateInput): Promise<string> {
      const existing = certs.find(
        (c) => c.enrollment_id === input.enrollmentId && (c.status === "ISSUED" || c.status === "ACTIVE"),
      );
      if (existing) return existing.id;
      const id = crypto.randomUUID();
      const code = `CERT-MOCK-${id.slice(0, 8).toUpperCase()}`;
      certs.push({
        id,
        tenant_id: "mock-tenant",
        enrollment_id: input.enrollmentId,
        code,
        status: "ISSUED",
        issued_at: now(),
        expire_at: input.expireAt ?? null,
        verification_hash: `hash-${id}`,
        revoked_at: null,
        revoke_reason: null,
      });
      return id;
    },

    async revokeCertificate(input: RevokeCertificateInput): Promise<void> {
      const c = certs.find((x) => x.id === input.id);
      if (!c) return;
      c.status = "REVOKED";
      c.revoked_at = now();
      c.revoke_reason = input.reason || null;
    },

    async listHistory(certificateId): Promise<CertificateHistoryRecord[]> {
      return history
        .filter((h) => h.certificate_id === certificateId)
        .sort((a, b) => (a.changed_at < b.changed_at ? 1 : -1));
    },

    async listTemplates(tenantId): Promise<CertTemplateRecord[]> {
      return templates
        .filter((t) => t.tenant_id === tenantId)
        .sort((a, b) => {
          if (a.is_default !== b.is_default) return a.is_default ? -1 : 1;
          return a.updated_at < b.updated_at ? 1 : -1;
        });
    },

    async getDefaultTemplate(tenantId): Promise<CertTemplateRecord | null> {
      return templates.find((t) => t.tenant_id === tenantId && t.is_default) ?? null;
    },

    async saveTemplate(input: SaveCertTemplateInput): Promise<string> {
      if (input.id) {
        const idx = templates.findIndex((t) => t.id === input.id);
        if (idx >= 0) {
          templates[idx] = {
            ...templates[idx],
            ...input.values,
            updated_at: now(),
          };
        }
        return input.id;
      }
      const id = crypto.randomUUID();
      templates.push({
        id,
        tenant_id: input.tenantId,
        ...input.values,
        created_at: now(),
        updated_at: now(),
      });
      return id;
    },

    async deleteTemplate(id): Promise<void> {
      const idx = templates.findIndex((t) => t.id === id);
      if (idx >= 0) templates.splice(idx, 1);
    },

    async setDefaultTemplate(id): Promise<void> {
      const idx = templates.findIndex((x) => x.id === id);
      if (idx < 0) return;
      templates[idx] = { ...templates[idx], is_default: true, updated_at: now() };
    },
  };
}
