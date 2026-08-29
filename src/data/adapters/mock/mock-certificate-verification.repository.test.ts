import { describe, it, expect } from "vitest";
import { createMockCertificateVerificationRepository } from "./mock-certificate-verification.repository";

describe("mock certificate verification repository", () => {
  const repo = createMockCertificateVerificationRepository();

  it("returns record for a known code", async () => {
    const r = await repo.verifyByCode("CERT-DEMO-20260719-A1B2C3D4");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value).not.toBeNull();
      expect(r.value?.studentName).toBe("An Nguyễn");
    }
  });

  it("returns null for unknown codes", async () => {
    const r = await repo.verifyByCode("NOPE");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toBeNull();
  });

  it("supports custom seed", async () => {
    const custom = createMockCertificateVerificationRepository({
      items: [
        {
          code: "X1",
          status: "REVOKED",
          issuedAt: "2026-01-01T00:00:00.000Z",
          expireAt: null,
          revokedAt: "2026-06-01T00:00:00.000Z",
          verificationHash: "h",
          studentName: "S",
          studentCode: "S1",
          classCode: "C1",
          className: "CN",
          tenantName: "T",
        },
      ],
    });
    const r = await custom.verifyByCode("X1");
    if (r.ok) expect(r.value?.status).toBe("REVOKED");
  });

  it("searches by code, student code, or partial name", async () => {
    const byCode = await repo.searchCertificates("CERT-DEMO-20260719-A1B2C3D4");
    if (byCode.ok) expect(byCode.value).toHaveLength(1);
    const byName = await repo.searchCertificates("nguyễn");
    if (byName.ok) expect(byName.value[0]?.studentName).toBe("An Nguyễn");
    const empty = await repo.searchCertificates("khong-ton-tai");
    if (empty.ok) expect(empty.value).toHaveLength(0);
    const blank = await repo.searchCertificates("   ");
    if (blank.ok) expect(blank.value).toHaveLength(0);
  });
});
