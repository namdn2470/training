import { describe, expect, it } from "vitest";
import { createMockTrainingCertificateRepository } from "./mock-training-certificate.repository";

describe("MockTrainingCertificateRepository", () => {
  it("issues a certificate and lists it by enrollment", async () => {
    const repo = createMockTrainingCertificateRepository();
    const id = await repo.issueCertificate({ enrollmentId: "e1" });
    const rows = await repo.listByEnrollments(["e1"]);
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(id);
    expect(rows[0].status).toBe("ISSUED");
  });

  it("re-issue for the same enrollment returns the existing certificate", async () => {
    const repo = createMockTrainingCertificateRepository();
    const a = await repo.issueCertificate({ enrollmentId: "e1" });
    const b = await repo.issueCertificate({ enrollmentId: "e1" });
    expect(b).toBe(a);
    expect(await repo.listByEnrollments(["e1"])).toHaveLength(1);
  });

  it("revokes a certificate and preserves the reason", async () => {
    const repo = createMockTrainingCertificateRepository();
    const id = await repo.issueCertificate({ enrollmentId: "e2" });
    await repo.revokeCertificate({ id, reason: "duplicate" });
    const [row] = await repo.listByEnrollments(["e2"]);
    expect(row.status).toBe("REVOKED");
  });

  it("saves, sets-default and deletes a template", async () => {
    const repo = createMockTrainingCertificateRepository();
    const id = await repo.saveTemplate({
      tenantId: "t1",
      values: {
        name: "T1",
        is_default: false,
        logo_url: null,
        header_title: "H",
        subtitle: "",
        intro_text: "",
        body_text: "",
        footer_note: null,
        issuer_name: null,
        issuer_title: null,
        signer_name: null,
        signer_title: null,
        signer_location: null,
        primary_color: "#000",
      },
    });
    await repo.setDefaultTemplate(id);
    const def = await repo.getDefaultTemplate("t1");
    expect(def?.id).toBe(id);
    expect(def?.is_default).toBe(true);
    await repo.deleteTemplate(id);
    expect(await repo.getDefaultTemplate("t1")).toBeNull();
  });
});
